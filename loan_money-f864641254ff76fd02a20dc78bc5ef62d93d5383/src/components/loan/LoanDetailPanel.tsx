'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  X, FileText, Wallet, Building, Loader2 
} from 'lucide-react';
import { formatCurrency } from '@/utils/helpers';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

// Import modular components
import {
  LoanDetails,
  EMISchedule,
  EMIPaymentForm,
  OverviewSection,
  CustomerSection,
  DocumentsSection,
  EMISection,
  HistorySection,
  EMIPaymentDialog,
  EMIDateChangeDialog
} from './sections';

interface LoanDetailPanelProps {
  loanId: string | null;
  open?: boolean;
  onClose?: () => void;
  onEMIPaid?: () => void;
  userRole?: string;
  userId?: string;
  onPaymentSuccess?: () => void;
}

export default function LoanDetailPanel({ loanId, open, onClose, onEMIPaid, userRole, userId, onPaymentSuccess }: LoanDetailPanelProps) {
  const { user } = useAuth();
  const currentUserRole = userRole || user?.role || '';
  const currentUserId = userId || user?.id || '';
  const [loading, setLoading] = useState(false);
  const [loanDetails, setLoanDetails] = useState<LoanDetails | null>(null);
  const [emiSchedules, setEmiSchedules] = useState<EMISchedule[]>([]);
  const [activeTab, setActiveTab] = useState('overview');
  
  // EMI Payment State
  const [showEMIPaymentDialog, setShowEMIPaymentDialog] = useState(false);
  const [selectedEMI, setSelectedEMI] = useState<EMISchedule | null>(null);
  const [emiPaymentForm, setEmiPaymentForm] = useState<EMIPaymentForm>({
    amount: 0,
    paymentMode: 'CASH',
    paymentRef: '',
    creditType: 'PERSONAL',
    remarks: '',
    proofFile: null,
    paymentType: 'FULL',
    remainingAmount: 0,
    remainingPaymentDate: '',
    newDueDate: ''
  });
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [payingEMI, setPayingEMI] = useState(false);

  // EMI Date Change State
  const [showDateChangeDialog, setShowDateChangeDialog] = useState(false);
  const [dateChangeEMI, setDateChangeEMI] = useState<EMISchedule | null>(null);
  const [newEMIDate, setNewEMIDate] = useState('');
  const [dateChangeReason, setDateChangeReason] = useState('');
  const [changingDate, setChangingDate] = useState(false);

  // Credit info
  const [personalCredit, setPersonalCredit] = useState(0);
  const [companyCredit, setCompanyCredit] = useState(0);

  // Helper function for clipboard copy
  const handleCopy = async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      toast({ title: 'Copied', description: 'Copied to clipboard' });
    } catch {
      toast({ title: 'Error', description: 'Failed to copy', variant: 'destructive' });
    }
  };

  useEffect(() => {
    if (loanId) {
      fetchLoanDetails();
      fetchEMISchedules();
      fetchCreditInfo();
    }
  }, [loanId]);

  const fetchLoanDetails = async () => {
    if (!loanId) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/loan/details?loanId=${loanId}`);
      const data = await response.json();
      if (data.success && data.loan) {
        setLoanDetails(data.loan);
        if (data.loan.emiSchedules) {
          setEmiSchedules(data.loan.emiSchedules.map((s: any) => ({
            id: s.id,
            emiNumber: s.installmentNumber,
            dueDate: s.dueDate,
            emiAmount: s.totalAmount,
            principalAmount: s.principalAmount,
            interestAmount: s.interestAmount,
            outstandingPrincipal: s.outstandingPrincipal,
            status: s.paymentStatus,
            paidAmount: s.paidAmount,
            paidDate: s.paidDate,
            paymentMode: s.paymentMode,
            paymentRef: s.paymentReference,
            proofUrl: s.proofUrl,
            lateFee: s.penaltyAmount
          })));
        }
      }
    } catch (error) {
      console.error('Error fetching loan details:', error);
      toast({ title: 'Error', description: 'Failed to fetch loan details', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchEMISchedules = async () => {
    if (!loanId) return;
    try {
      const response = await fetch(`/api/emi?loanId=${loanId}`);
      const data = await response.json();
      if (data.success) {
        setEmiSchedules(data.schedules || []);
      }
    } catch (error) {
      console.error('Error fetching EMI schedules:', error);
    }
  };

  const fetchCreditInfo = async () => {
    if (!currentUserId) return;
    try {
      const response = await fetch(`/api/credit?userId=${currentUserId}`);
      const data = await response.json();
      if (data.success) {
        setPersonalCredit(data.user?.personalCredit || 0);
        setCompanyCredit(data.user?.companyCredit || 0);
      }
    } catch (error) {
      console.error('Error fetching credit info:', error);
    }
  };

  const openEMIPaymentDialog = (emi: EMISchedule) => {
    setSelectedEMI(emi);
    setEmiPaymentForm({
      amount: emi.emiAmount + (emi.lateFee || 0),
      paymentMode: 'CASH',
      paymentRef: '',
      creditType: 'COMPANY',
      remarks: '',
      proofFile: null,
      paymentType: 'FULL',
      remainingAmount: 0,
      remainingPaymentDate: '',
      newDueDate: ''
    });
    setProofPreview(null);
    setShowEMIPaymentDialog(true);
  };

  const openDateChangeDialog = (emi: EMISchedule) => {
    setDateChangeEMI(emi);
    setNewEMIDate(emi.dueDate ? new Date(emi.dueDate).toISOString().split('T')[0] : '');
    setDateChangeReason('');
    setShowDateChangeDialog(true);
  };

  const handleEMIDateChange = async () => {
    if (!dateChangeEMI || !newEMIDate) {
      toast({ title: 'Error', description: 'Please select a new date', variant: 'destructive' });
      return;
    }

    setChangingDate(true);
    try {
      const response = await fetch('/api/emi/change-date', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emiId: dateChangeEMI.id,
          newDueDate: newEMIDate,
          reason: dateChangeReason,
          userId: user?.id
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast({ title: 'Success', description: 'EMI due date updated successfully' });
        setShowDateChangeDialog(false);
        fetchEMISchedules();
      } else {
        throw new Error(data.error || 'Failed to update date');
      }
    } catch (error) {
      console.error('Error changing EMI date:', error);
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'Failed to update EMI date', variant: 'destructive' });
    } finally {
      setChangingDate(false);
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: 'File Too Large', description: 'Maximum file size is 10MB', variant: 'destructive' });
        return;
      }
      setEmiPaymentForm({ ...emiPaymentForm, proofFile: file });
      
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setProofPreview(e.target?.result as string);
        reader.readAsDataURL(file);
      } else {
        setProofPreview(null);
      }
    }
  };

  const handleEMIPayment = async () => {
    if (!selectedEMI || !loanDetails) return;
    
    const actualCreditType = emiPaymentForm.paymentMode === 'CASH' ? 'COMPANY' : 'PERSONAL';
    const requiresProof = actualCreditType === 'PERSONAL';
    
    if (requiresProof && !emiPaymentForm.proofFile) {
      toast({ 
        title: 'Proof Required', 
        description: 'Personal credit transactions require payment proof. Please upload a proof document.', 
        variant: 'destructive' 
      });
      return;
    }

    if (emiPaymentForm.paymentType === 'PARTIAL') {
      if (!emiPaymentForm.remainingPaymentDate) {
        toast({ title: 'Date Required', description: 'Please select when the remaining amount will be paid', variant: 'destructive' });
        return;
      }
      if (emiPaymentForm.remainingAmount <= 0) {
        toast({ title: 'Invalid Amount', description: 'Remaining amount must be greater than 0', variant: 'destructive' });
        return;
      }
    }

    setPayingEMI(true);
    try {
      let proofUrl = '';
      
      if (requiresProof && emiPaymentForm.proofFile) {
        const proofFormData = new FormData();
        proofFormData.append('file', emiPaymentForm.proofFile);
        proofFormData.append('documentType', 'emi_proof');
        proofFormData.append('loanId', loanDetails.id);
        proofFormData.append('uploadedBy', user?.id || '');

        const uploadResponse = await fetch('/api/upload/document', {
          method: 'POST',
          body: proofFormData
        });
        const uploadData = await uploadResponse.json();
        
        if (!uploadResponse.ok) {
          throw new Error(uploadData.error || 'Failed to upload proof');
        }
        proofUrl = uploadData.url;
      }

      const response = await fetch('/api/emi', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emiId: selectedEMI.id,
          loanId: loanDetails.id,
          paidAmount: emiPaymentForm.amount,
          paymentMode: emiPaymentForm.paymentMode,
          paymentRef: emiPaymentForm.paymentRef,
          creditType: emiPaymentForm.creditType,
          remarks: emiPaymentForm.remarks,
          proofUrl: proofUrl,
          userId: user?.id,
          paymentType: emiPaymentForm.paymentType,
          remainingAmount: emiPaymentForm.remainingAmount,
          remainingPaymentDate: emiPaymentForm.remainingPaymentDate,
          interestAmount: emiPaymentForm.paymentType === 'INTEREST_ONLY' ? selectedEMI.interestAmount : 0
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        let description = `₹${formatCurrency(emiPaymentForm.amount)} collected for EMI #${selectedEMI.emiNumber}. Your ${actualCreditType.toLowerCase()} credit increased.`;
        
        if (emiPaymentForm.paymentType === 'PARTIAL') {
          description += ` Remaining ₹${formatCurrency(emiPaymentForm.remainingAmount)} due on ${formatCurrency(new Date(emiPaymentForm.remainingPaymentDate).getTime())}.`;
        } else if (emiPaymentForm.paymentType === 'INTEREST_ONLY') {
          description += ' EMI shifted to next month.';
        }
        
        toast({ 
          title: 'EMI Collected Successfully', 
          description 
        });
        setShowEMIPaymentDialog(false);
        fetchEMISchedules();
        fetchCreditInfo();
        if (onEMIPaid) onEMIPaid();
        if (onPaymentSuccess) onPaymentSuccess();
      } else {
        throw new Error(data.error || 'Failed to process payment');
      }
    } catch (error) {
      console.error('Error processing EMI payment:', error);
      toast({ 
        title: 'Payment Failed', 
        description: error instanceof Error ? error.message : 'Failed to process EMI payment', 
        variant: 'destructive' 
      });
    } finally {
      setPayingEMI(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { className: string; label: string }> = {
      PENDING: { className: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
      PAID: { className: 'bg-green-100 text-green-700', label: 'Paid' },
      OVERDUE: { className: 'bg-red-100 text-red-700', label: 'Overdue' },
      PARTIALLY_PAID: { className: 'bg-orange-100 text-orange-700', label: 'Partial' },
      ACTIVE: { className: 'bg-green-100 text-green-700', label: 'Active' },
      DISBURSED: { className: 'bg-blue-100 text-blue-700', label: 'Disbursed' },
    };
    const c = config[status] || { className: 'bg-gray-100 text-gray-700', label: status };
    return <Badge className={c.className}>{c.label}</Badge>;
  };

  const shouldRender = open && loanId && loanId !== '';

  return (
    <>
    {/* Backdrop Overlay */}
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          key="loan-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-40"
          onClick={onClose}
        />
      )}
    </AnimatePresence>
    
    {/* Main Panel */}
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          key={`loan-panel-${loanId || 'empty'}`}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed right-0 top-0 h-full w-full md:w-[600px] lg:w-[700px] bg-white shadow-2xl z-50 flex flex-col"
        >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Loan Details</h2>
              <p className="text-sm text-white/80">{loanDetails?.applicationNo || 'Loading...'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {loanDetails && getStatusBadge(loanDetails.status)}
            <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/20">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Credit Info Bar */}
        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-amber-50 to-orange-50 border-b">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">Personal: ₹{formatCurrency(personalCredit)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Company: ₹{formatCurrency(companyCredit)}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-emerald-600" />
              <p className="text-gray-500">Loading loan details...</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto flex flex-col">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
              <TabsList className="grid grid-cols-6 mx-4 mt-2 flex-shrink-0 bg-gray-100 p-1 rounded-lg">
                <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-white">Overview</TabsTrigger>
                <TabsTrigger value="customer" className="text-xs data-[state=active]:bg-white">Customer</TabsTrigger>
                <TabsTrigger value="documents" className="text-xs data-[state=active]:bg-white">Documents</TabsTrigger>
                <TabsTrigger value="emi" className="text-xs data-[state=active]:bg-white">EMI</TabsTrigger>
                <TabsTrigger value="form" className="text-xs data-[state=active]:bg-white">Form</TabsTrigger>
                <TabsTrigger value="history" className="text-xs data-[state=active]:bg-white">History</TabsTrigger>
              </TabsList>

              {/* Scrollable Content Container */}
              <div className="flex-1 overflow-y-auto mt-2">
                {/* Overview Tab */}
                <TabsContent value="overview" className="p-4 space-y-4 m-0" forceMount hidden={activeTab !== 'overview'}>
                  <OverviewSection loanDetails={loanDetails} />
                </TabsContent>

                {/* Customer Tab */}
                <TabsContent value="customer" className="flex-1 overflow-y-auto p-4 space-y-4 m-0">
                  <CustomerSection loanDetails={loanDetails} onCopy={handleCopy} />
                </TabsContent>

                {/* Documents Tab */}
                <TabsContent value="documents" className="flex-1 overflow-y-auto p-4 m-0">
                  <DocumentsSection loanDetails={loanDetails} />
                </TabsContent>

                {/* EMI Tab */}
                <TabsContent value="emi" className="p-4 m-0">
                  <EMISection 
                    emiSchedules={emiSchedules}
                    currentUserRole={currentUserRole}
                    currentUserId={currentUserId}
                    loanApplicationId={loanDetails?.id || ''}
                    companyId={loanDetails?.company?.id}
                    onPayEMI={openEMIPaymentDialog}
                    onChangeDate={openDateChangeDialog}
                  />
                </TabsContent>

                {/* Form Tab - Placeholder */}
                <TabsContent value="form" className="p-4 m-0">
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                    <p>Form details coming soon...</p>
                  </div>
                </TabsContent>

                {/* History Tab */}
                <TabsContent value="history" className="p-4 m-0">
                  <HistorySection loanDetails={loanDetails} />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        )}
      </motion.div>
      )}
    </AnimatePresence>

    {/* EMI Payment Dialog */}
    <EMIPaymentDialog
      open={showEMIPaymentDialog}
      onOpenChange={setShowEMIPaymentDialog}
      selectedEMI={selectedEMI}
      emiPaymentForm={emiPaymentForm}
      setEmiPaymentForm={setEmiPaymentForm}
      personalCredit={personalCredit}
      companyCredit={companyCredit}
      currentUserRole={currentUserRole}
      proofPreview={proofPreview}
      payingEMI={payingEMI}
      onProofUpload={handleProofUpload}
      onPay={handleEMIPayment}
    />

    {/* EMI Date Change Dialog */}
    <EMIDateChangeDialog
      open={showDateChangeDialog}
      onOpenChange={setShowDateChangeDialog}
      dateChangeEMI={dateChangeEMI}
      newEMIDate={newEMIDate}
      setNewEMIDate={setNewEMIDate}
      dateChangeReason={dateChangeReason}
      setDateChangeReason={setDateChangeReason}
      changingDate={changingDate}
      onChangeDate={handleEMIDateChange}
    />
  </>
  );
}
