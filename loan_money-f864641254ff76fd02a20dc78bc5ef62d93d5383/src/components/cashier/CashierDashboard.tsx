'use client';

import { useState, useEffect } from 'react';
import DashboardLayout, { ROLE_MENU_ITEMS } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Banknote, FileText, CheckCircle, XCircle, Clock, Users, Eye, TrendingUp, DollarSign, 
  CreditCard, Building2, ArrowRight, AlertCircle, Receipt, Send, Activity, Loader2,
  User, Mail, Phone, MapPin, Briefcase, FileCheck, Wallet, Landmark, AlertTriangle,
  ChevronDown, ChevronUp, Calendar, Percent, Hash, Image, FileImage, ExternalLink,
  Car, Gem, Home, IdCard, Users2, IndianRupee, ArrowLeft, RefreshCw
} from 'lucide-react';
import { formatCurrency, formatDate, generateTransactionId, generateReceiptNumber } from '@/utils/helpers';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import PaymentRequestsSection from '@/components/payment/PaymentRequestsSection';
import SecondaryPaymentPageSection from '@/components/shared/SecondaryPaymentPageSection';
import ProfileSection from '@/components/shared/ProfileSection';

interface Loan {
  id: string; applicationNo: string; status: string; requestedAmount: number; loanType: string;
  createdAt: string; riskScore: number; fraudFlag: boolean; purpose: string;
  customer: { id: string; name: string; email: string; phone: string; };
  sessionForm?: any; loanForm?: any; company?: { id: string; name: string; code: string; };
  companyId?: string;
  requestedTenure?: number; requestedInterestRate?: number;
  disbursedAmount?: number; disbursedAt?: string; disbursementMode?: string; disbursementRef?: string;
  firstName?: string; lastName?: string; middleName?: string;
  phone?: string; address?: string; city?: string; state?: string; pincode?: string;
  panNumber?: string; aadhaarNumber?: string; dateOfBirth?: string;
  employmentType?: string; employerName?: string; monthlyIncome?: number;
  bankAccountNumber?: string; bankIfsc?: string; bankName?: string;
  bankBranch?: string; accountHolderName?: string;
  // Documents
  panCardDoc?: string; aadhaarFrontDoc?: string; aadhaarBackDoc?: string;
  incomeProofDoc?: string; addressProofDoc?: string; photoDoc?: string;
  bankStatementDoc?: string; salarySlipDoc?: string; electionCardDoc?: string;
  housePhotoDoc?: string; otherDocs?: string;
  // References
  reference1Name?: string; reference1Phone?: string; reference1Relation?: string; reference1Address?: string;
  reference2Name?: string; reference2Phone?: string; reference2Relation?: string; reference2Address?: string;
  // Additional fields
  fatherName?: string; motherName?: string; gender?: string; maritalStatus?: string;
  employerAddress?: string; designation?: string; yearsInEmployment?: number;
  annualIncome?: number; otherIncome?: number; incomeSource?: string;
  // Loan type specific
  goldLoanDetail?: any;
  vehicleLoanDetail?: any;
}

interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  currentBalance: number;
  ifscCode?: string;
  branchName?: string;
  isDefault: boolean;
  companyId?: string;
  company?: {
    id: string;
    name: string;
    code: string;
  };
}

export default function CashierDashboard() {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showDisbursementDialog, setShowDisbursementDialog] = useState(false);
  const [showLoanDetailPanel, setShowLoanDetailPanel] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [saving, setSaving] = useState(false);
  const [activeLoans, setActiveLoans] = useState<Loan[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  
  // Mirror loan state - tracks if this is a mirror loan disbursement
  const [mirrorLoanInfo, setMirrorLoanInfo] = useState<{
    isMirrorLoan: boolean;
    mirrorCompanyId?: string;
    mirrorCompanyName?: string;
    originalCompanyName?: string;
    originalCompanyId?: string;
  } | null>(null);
  
  // Disbursement form state
  const [disbursementForm, setDisbursementForm] = useState({
    disbursedAmount: 0,
    disbursementMode: 'BANK_TRANSFER',
    disbursementRef: '',
    remarks: '',
    selectedBankAccountId: '',
    agreementSigned: false
  });
  
  // Expanded loan details in disbursement dialog
  const [expandedSections, setExpandedSections] = useState({
    customer: true,
    loan: true,
    bank: true,
    employment: false,
    references: false
  });

  // Daily limits
  const dailyLimit = (user as any)?.dailyLimit || 500000;
  const todayDisbursed = 0;
  const remainingLimit = dailyLimit - todayDisbursed;

  useEffect(() => {
    fetchLoans();
    fetchActiveLoans();
    fetchBankAccounts();
  }, [user]);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/loan/list?role=CASHIER');
      const data = await response.json();
      setLoans(data.loans || []);
    } catch (error) {
      console.error('Error fetching loans:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveLoans = async () => {
    try {
      const response = await fetch('/api/loan/all-active');
      const data = await response.json();
      setActiveLoans(data.loans || []);
    } catch (error) {
      console.error('Error fetching active loans:', error);
    }
  };

  const fetchBankAccounts = async (companyId?: string) => {
    try {
      // Fetch bank accounts for specific company or all if no company specified
      const url = companyId 
        ? `/api/accounting/bank-accounts?companyId=${companyId}`
        : '/api/accounting/bank-accounts';
      const response = await fetch(url);
      const data = await response.json();
      if (data.bankAccounts) {
        setBankAccounts(data.bankAccounts || []);
        // Set default bank account for the company
        const defaultAccount = data.bankAccounts?.find((a: BankAccount) => a.isDefault);
        if (defaultAccount) {
          setDisbursementForm(prev => ({ ...prev, selectedBankAccountId: defaultAccount.id }));
        }
      }
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
    }
  };

  const openDisbursementDialog = async (loan: Loan) => {
    // Reset mirror loan info
    setMirrorLoanInfo(null);
    
    // Fetch full loan details
    try {
      const response = await fetch(`/api/loan/details?loanId=${loan.id}`);
      const data = await response.json();
      if (data.success && data.loan) {
        setSelectedLoan({ ...loan, ...data.loan });
        
        // Use ensure-mapping to check/create mirror mapping
        const mirrorMappingResponse = await fetch(`/api/mirror-loan?action=ensure-mapping&loanId=${loan.id}`);
        const mirrorData = await mirrorMappingResponse.json();
        
        let disbursementCompanyId = data.loan.companyId || data.loan.company?.id;
        let disbursementCompanyName = data.loan.company?.name;
        
        // If mirror mapping exists, use the MIRROR COMPANY (Company 1) for disbursement
        // The mirror company is where the money comes from for disbursement
        if (mirrorData.success && mirrorData.mapping) {
          const mirrorMapping = mirrorData.mapping;
          
          // IMPORTANT: Disbursement happens from MIRROR COMPANY (Company 1)
          // NOT from the original company (Company 3)
          disbursementCompanyId = mirrorMapping.mirrorCompanyId || disbursementCompanyId;
          disbursementCompanyName = mirrorMapping.mirrorCompany?.name || disbursementCompanyName;
          
          // Set mirror loan info for UI display
          setMirrorLoanInfo({
            isMirrorLoan: true,
            mirrorCompanyId: mirrorMapping.mirrorCompanyId,
            mirrorCompanyName: mirrorMapping.mirrorCompany?.name,
            originalCompanyName: data.loan.company?.name,
            originalCompanyId: data.loan.companyId
          });
          
          console.log('[Mirror Loan] Disbursement will happen from Mirror Company (Company 1):', mirrorMapping.mirrorCompany?.name);
          console.log('[Mirror Loan] Original Company (Company 3):', data.loan.company?.name);
          console.log('[Mirror Loan] Mapping existed:', mirrorData.existed);
        }
        
        // Fetch bank accounts for disbursement company
        if (disbursementCompanyId) {
          await fetchBankAccounts(disbursementCompanyId);
        } else {
          await fetchBankAccounts();
        }
      } else {
        setSelectedLoan(loan);
        await fetchBankAccounts();
      }
    } catch {
      setSelectedLoan(loan);
      await fetchBankAccounts();
    }
    
    setDisbursementForm({
      disbursedAmount: loan.sessionForm?.approvedAmount || loan.requestedAmount,
      disbursementMode: 'BANK_TRANSFER',
      disbursementRef: generateTransactionId(),
      remarks: '',
      selectedBankAccountId: bankAccounts.find(a => a.isDefault)?.id || '',
      agreementSigned: false
    });
    setExpandedSections({
      customer: true,
      loan: true,
      bank: true,
      employment: false,
      references: false
    });
    setShowDisbursementDialog(true);
  };

  const handleDisburse = async () => {
    if (!selectedLoan) return;
    if (!disbursementForm.disbursedAmount || !disbursementForm.disbursementRef) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    if (!disbursementForm.agreementSigned) {
      toast({ title: 'Error', description: 'Please confirm that the loan agreement has been signed', variant: 'destructive' });
      return;
    }
    if (!disbursementForm.selectedBankAccountId) {
      toast({ title: 'Error', description: 'Please select a bank account for disbursement', variant: 'destructive' });
      return;
    }
    if (disbursementForm.disbursedAmount > remainingLimit) {
      toast({ title: 'Error', description: 'Amount exceeds daily limit', variant: 'destructive' });
      return;
    }
    
    // Check bank balance
    const selectedBank = bankAccounts.find(a => a.id === disbursementForm.selectedBankAccountId);
    if (selectedBank && selectedBank.currentBalance < disbursementForm.disbursedAmount) {
      toast({ 
        title: 'Insufficient Bank Balance', 
        description: `Bank account has only ${formatCurrency(selectedBank.currentBalance)}. Please add funds or select another account.`, 
        variant: 'destructive' 
      });
      return;
    }
    
    setSaving(true);
    try {
      const response = await fetch('/api/workflow/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanId: selectedLoan.id,
          action: 'disburse',
          role: 'CASHIER',
          userId: user?.id,
          disbursementData: {
            amount: disbursementForm.disbursedAmount,
            mode: disbursementForm.disbursementMode,
            reference: disbursementForm.disbursementRef,
            bankAccountId: disbursementForm.selectedBankAccountId
          },
          remarks: disbursementForm.remarks,
          agreementSigned: disbursementForm.agreementSigned
        })
      });
      
      if (response.ok) {
        // Generate EMI schedule
        await fetch('/api/emi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loanId: selectedLoan.id })
        });

        toast({ 
          title: 'Disbursement Successful', 
          description: `${formatCurrency(disbursementForm.disbursedAmount)} disbursed to ${selectedLoan.customer?.name}` 
        });
        setShowDisbursementDialog(false);
        fetchLoans();
        fetchBankAccounts();
      } else {
        const data = await response.json();
        toast({ title: 'Error', description: data.error || 'Failed to disburse', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to process disbursement', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  // Send Back handler for Cashier
  const handleSendBack = async () => {
    if (!selectedLoan) return;
    setSaving(true);
    try {
      const response = await fetch('/api/workflow/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanId: selectedLoan.id,
          action: 'send_back',
          role: 'CASHIER',
          userId: user?.id,
          remarks: disbursementForm.remarks || 'Sending back to previous stage'
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast({ 
          title: 'Loan Sent Back', 
          description: `Loan ${selectedLoan.applicationNo} has been sent back to previous stage.` 
        });
        setShowDisbursementDialog(false);
        fetchLoans();
      } else {
        const data = await response.json();
        toast({ title: 'Error', description: data.error || 'Failed to send back', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to send back', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { className: string; label: string }> = {
      FINAL_APPROVED: { className: 'bg-green-100 text-green-700', label: 'Ready for Disbursement' },
      DISBURSED: { className: 'bg-blue-100 text-blue-700', label: 'Disbursed' },
      ACTIVE: { className: 'bg-green-100 text-green-700', label: 'Active' },
      SESSION_CREATED: { className: 'bg-amber-100 text-amber-700', label: 'Sanction Created' },
      CUSTOMER_SESSION_APPROVED: { className: 'bg-teal-100 text-teal-700', label: 'Customer Approved' },
    };
    const c = config[status] || { className: 'bg-gray-100 text-gray-700', label: status };
    return <Badge className={c.className}>{c.label}</Badge>;
  };

  // Filter loans
  const readyForDisbursement = loans.filter(l => l.status === 'FINAL_APPROVED');
  const disbursedToday = loans.filter(l => l.status === 'ACTIVE' && l.disbursedAt && new Date(l.disbursedAt).toDateString() === new Date().toDateString());
  const allDisbursed = loans.filter(l => ['ACTIVE', 'DISBURSED'].includes(l.status));

  const totalDisbursedToday = disbursedToday.reduce((sum, l) => sum + (l.disbursedAmount || l.sessionForm?.approvedAmount || 0), 0);
  const totalDisbursedAll = allDisbursed.reduce((sum, l) => sum + (l.disbursedAmount || l.sessionForm?.approvedAmount || 0), 0);

  const stats = [
    { label: 'Ready for Disbursement', value: readyForDisbursement.length, icon: CreditCard, color: 'text-green-600', bg: 'bg-green-50', onClick: () => setActiveTab('pending') },
    { label: 'Today\'s Disbursement', value: formatCurrency(totalDisbursedToday), icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Daily Limit', value: formatCurrency(remainingLimit), icon: Banknote, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Total Disbursed', value: formatCurrency(totalDisbursedAll), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', onClick: () => setActiveTab('history') }
  ];

  const menuItems = ROLE_MENU_ITEMS.CASHIER.map(item => ({
    ...item,
    count: item.id === 'pending' ? readyForDisbursement.length : 
           item.id === 'history' ? allDisbursed.length : 
           item.id === 'audit' ? allDisbursed.length :
           item.id === 'activeLoans' ? activeLoans.length : undefined
  }));

  const renderLoanCard = (loan: Loan, index: number, actions?: React.ReactNode) => (
    <motion.div key={loan.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}
      className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-all bg-white">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12 bg-gradient-to-br from-orange-400 to-red-500">
            <AvatarFallback className="bg-transparent text-white font-semibold">
              {loan.customer?.name?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-gray-900">{loan.applicationNo}</h4>
              {getStatusBadge(loan.status)}
            </div>
            <p className="text-sm text-gray-500">{loan.customer?.name} • {loan.customer?.email}</p>
            <p className="text-xs text-gray-400">{formatDate(loan.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-bold text-lg text-gray-900">{formatCurrency(loan.sessionForm?.approvedAmount || loan.requestedAmount)}</p>
            {loan.sessionForm && (
              <p className="text-xs text-gray-500">EMI: {formatCurrency(loan.sessionForm.emiAmount)}/mo</p>
            )}
          </div>
          {actions || (
            <Button size="sm" variant="outline" onClick={() => { setSelectedLoan(loan); setShowLoanDetailPanel(true); }}>
              <Eye className="h-4 w-4 mr-1" /> View
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'pending':
        return (
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-green-600" />Ready for Disbursement
              </CardTitle>
              <CardDescription>Final approved loans awaiting disbursement</CardDescription>
            </CardHeader>
            <CardContent>
              {readyForDisbursement.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500" />
                  <p>No loans pending disbursement</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {readyForDisbursement.map((loan, index) => renderLoanCard(loan, index,
                    <Button className="bg-green-500 hover:bg-green-600" onClick={() => openDisbursementDialog(loan)}>
                      <Send className="h-4 w-4 mr-2" />Disburse
                    </Button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'history':
        return (
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-blue-600" />Recent Disbursements
              </CardTitle>
              <CardDescription>History of disbursed loans</CardDescription>
            </CardHeader>
            <CardContent>
              {allDisbursed.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Banknote className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No disbursed loans yet</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {allDisbursed.map((loan, index) => renderLoanCard(loan, index))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'audit':
        return (
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-600" />Audit Logs
              </CardTitle>
              <CardDescription>Record of all disbursement activities</CardDescription>
            </CardHeader>
            <CardContent>
              {allDisbursed.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No audit logs available</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {allDisbursed.map((loan, index) => (
                    <motion.div key={loan.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}
                      className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-all bg-white">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-gray-900">{loan.applicationNo}</h4>
                              <Badge className="bg-green-100 text-green-700">Disbursed</Badge>
                            </div>
                            <p className="text-sm text-gray-500">{loan.customer?.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="font-bold text-lg text-gray-900">{formatCurrency(loan.disbursedAmount || loan.sessionForm?.approvedAmount || loan.requestedAmount)}</p>
                            <p className="text-xs text-gray-500">Mode: {loan.disbursementMode || 'N/A'}</p>
                          </div>
                          <div className="text-right text-sm text-gray-500">
                            <p className="font-medium">{loan.disbursedAt ? formatDate(loan.disbursedAt) : 'N/A'}</p>
                            <p className="text-xs">Ref: {loan.disbursementRef || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'activeLoans':
        return (
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5 text-emerald-600" />
                Active Loans
              </CardTitle>
              <CardDescription>All active loans with EMI details</CardDescription>
            </CardHeader>
            <CardContent>
              {activeLoans.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Banknote className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No active loans found</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {activeLoans.map((loan: any, index: number) => (
                    <motion.div key={loan.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}
                      className="p-4 border border-gray-100 rounded-xl bg-white hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12 bg-gradient-to-br from-emerald-400 to-teal-500">
                          <AvatarFallback className="bg-transparent text-white font-semibold">
                            {loan.customer?.name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-gray-900">{loan.identifier}</h4>
                          <p className="text-sm text-gray-500">{loan.customer?.name} • {loan.customer?.phone || loan.customer?.email}</p>
                          {loan.company && <p className="text-xs text-gray-400">Company: {loan.company.name}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold text-lg text-gray-900">{formatCurrency(loan.approvedAmount)}</p>
                          <p className="text-xs text-gray-500">{loan.interestRate}% • {loan.tenure} months</p>
                          {loan.emiAmount > 0 && <p className="text-xs text-emerald-600">EMI: {formatCurrency(loan.emiAmount)}/mo</p>}
                        </div>
                        <Button
                          size="sm"
                          className="bg-emerald-500 hover:bg-emerald-600"
                          onClick={() => { setSelectedLoan(loan); setShowLoanDetailPanel(true); }}
                        >
                          <Eye className="h-4 w-4 mr-1" />View
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'paymentRequests':
        return <PaymentRequestsSection cashierId={user?.id || ''} />;

      case 'secondary-payment-pages':
        return (
          <SecondaryPaymentPageSection
            userId={user?.id || 'system'}
            companyId={user?.companyId || ''}
          />
        );

      case 'profile':
        return <ProfileSection />;

      case 'dashboard':
      default:
        return (
          <div className="space-y-6">
            {/* Bank Balance Summary */}
            {bankAccounts.length > 0 && (
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Landmark className="h-5 w-5 text-blue-600" />
                    Bank Accounts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4">
                    {bankAccounts.slice(0, 3).map(account => (
                      <div key={account.id} className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900">{account.bankName}</span>
                          {account.isDefault && <Badge className="bg-blue-500 text-xs">Default</Badge>}
                        </div>
                        <p className="text-xs text-gray-500 mb-1">{account.accountNumber}</p>
                        <p className="text-xl font-bold text-blue-600">{formatCurrency(account.currentBalance)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Daily Limit Progress */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Daily Limit Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Used: {formatCurrency(totalDisbursedToday)}</span>
                    <span>Limit: {formatCurrency(dailyLimit)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3">
                    <div 
                      className="bg-gradient-to-r from-orange-500 to-red-500 h-3 rounded-full transition-all" 
                      style={{ width: `${Math.min((totalDisbursedToday / dailyLimit) * 100, 100)}%` }} 
                    />
                  </div>
                  <p className="text-sm text-gray-500">Remaining: {formatCurrency(dailyLimit - totalDisbursedToday)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Pending Disbursements */}
            {readyForDisbursement.length > 0 && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <CreditCard className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-green-800">{readyForDisbursement.length} Loans Ready for Disbursement</h4>
                      <p className="text-sm text-green-600">Process disbursements to activate loans</p>
                    </div>
                    <Button className="bg-green-500 hover:bg-green-600" onClick={() => setActiveTab('pending')}>
                      Process
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Activity */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Activity</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {loans.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                    <p>No activity yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {loans.slice(0, 5).map((loan) => (
                      <div key={loan.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-orange-100 text-orange-700">{loan.customer?.name?.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{loan.applicationNo}</p>
                            <p className="text-sm text-gray-500">{loan.customer?.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getStatusBadge(loan.status)}
                          <p className="font-semibold">{formatCurrency(loan.sessionForm?.approvedAmount || loan.requestedAmount)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
    }
  };

  // Toggle section expansion
  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <DashboardLayout
      title="Cashier Dashboard"
      subtitle="Process loan disbursements"
      menuItems={menuItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      stats={stats}
      gradient="bg-gradient-to-br from-orange-500 to-red-600"
      logoIcon={Banknote}
    >
      {renderContent()}

      {/* Disbursement Dialog - Full Page Style */}
      <Dialog open={showDisbursementDialog} onOpenChange={setShowDisbursementDialog}>
        <DialogContent className="max-w-5xl max-h-[95vh] p-0 gap-0">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-6">
            <DialogHeader>
              <DialogTitle className="text-xl flex items-center gap-2 text-white">
                <Send className="h-6 w-6" /> Disburse Loan - Complete Details
              </DialogTitle>
              <DialogDescription className="text-green-100">
                {selectedLoan?.applicationNo} - {selectedLoan?.customer?.name}
                {selectedLoan?.company && <span className="ml-2 px-2 py-0.5 bg-white/20 rounded text-sm">Company: {selectedLoan.company.name}</span>}
              </DialogDescription>
            </DialogHeader>
          </div>

          <ScrollArea className="max-h-[calc(95vh-200px)]">
            {selectedLoan && (
              <div className="p-6 space-y-4">
                {/* Company Information Section - Show First */}
                {selectedLoan?.company && (
                  <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Building2 className="h-6 w-6 text-blue-600" />
                        <div>
                          <p className="text-xs text-blue-600 font-medium">LOAN FROM COMPANY</p>
                          <h3 className="text-lg font-bold text-blue-800">{selectedLoan.company.name}</h3>
                        </div>
                        <Badge className="ml-auto bg-blue-500">{selectedLoan.company.code || 'N/A'}</Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-sm bg-white/50 p-3 rounded-lg">
                        <div>
                          <p className="text-gray-500">Company Bank Accounts</p>
                          <p className="font-medium text-lg text-green-600">{bankAccounts.length} available</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Total Bank Balance</p>
                          <p className="font-medium text-lg text-green-600">{formatCurrency(bankAccounts.reduce((sum, a) => sum + a.currentBalance, 0))}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Loan Amount to Disburse</p>
                          <p className="font-medium text-lg text-emerald-600">{formatCurrency(selectedLoan.sessionForm?.approvedAmount || selectedLoan.requestedAmount)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Mirror Loan Disbursement Info - IMPORTANT: Shows which company's bank to use */}
                {mirrorLoanInfo?.isMirrorLoan && (
                  <Card className="border-0 shadow-sm bg-gradient-to-r from-purple-50 to-pink-50 border-l-4 border-l-purple-500">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <RefreshCw className="h-6 w-6 text-purple-600" />
                        <div>
                          <p className="text-xs text-purple-600 font-medium">MIRROR LOAN DISBURSEMENT</p>
                          <h3 className="text-lg font-bold text-purple-800">Money Disburses from Mirror Company</h3>
                        </div>
                      </div>
                      <div className="bg-white/70 p-4 rounded-lg space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-blue-500" />
                            <span className="text-gray-600">Original Company (Loan Owner):</span>
                          </div>
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            {mirrorLoanInfo.originalCompanyName || 'Company 3'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-purple-600">
                          <ArrowRight className="h-4 w-4" />
                          <span className="text-sm font-medium">Disbursement happens from Mirror Company</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-green-500" />
                            <span className="text-gray-600">Disbursement Company (Bank Account):</span>
                          </div>
                          <Badge className="bg-green-500 text-white">
                            {mirrorLoanInfo.mirrorCompanyName || 'Company 1'}
                          </Badge>
                        </div>
                        <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                          <p className="text-xs text-amber-700">
                            <strong>NOTE:</strong> This is a mirror loan. The money will be disbursed from <strong>{mirrorLoanInfo.mirrorCompanyName || 'Company 1'}</strong>&apos;s bank account, 
                            not from {mirrorLoanInfo.originalCompanyName || 'Company 3'}. The bank accounts shown below are from the mirror company.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Customer Information Section - Expanded */}
                <Card className="border-0 shadow-sm">
                  <button 
                    onClick={() => toggleSection('customer')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50 rounded-t-lg"
                  >
                    <CardTitle className="text-base flex items-center gap-2">
                      <User className="h-5 w-5 text-blue-600" />
                      Customer Information (A to Z)
                    </CardTitle>
                    {expandedSections.customer ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </button>
                  <AnimatePresence>
                    {expandedSections.customer && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <CardContent className="pt-0 border-t">
                          {/* Customer Photo and Basic Info */}
                          <div className="flex items-start gap-4 py-4 border-b">
                            <div className="relative">
                              {selectedLoan.photoDoc ? (
                                <img src={selectedLoan.photoDoc} alt="Customer" className="h-20 w-20 rounded-full object-cover border-2 border-blue-200" />
                              ) : (
                                <Avatar className="h-20 w-20 bg-gradient-to-br from-blue-400 to-indigo-500">
                                  <AvatarFallback className="bg-transparent text-white text-2xl">
                                    {selectedLoan.customer?.name?.charAt(0) || 'U'}
                                  </AvatarFallback>
                                </Avatar>
                              )}
                              {getStatusBadge(selectedLoan.status)}
                            </div>
                            <div className="flex-1 grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-gray-500">Full Name</p>
                                <p className="font-semibold text-lg">{selectedLoan.customer?.name || 
                                  [selectedLoan.firstName, selectedLoan.middleName, selectedLoan.lastName].filter(Boolean).join(' ') || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Father's Name</p>
                                <p className="font-medium">{selectedLoan.fatherName || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Email</p>
                                <p className="font-medium">{selectedLoan.customer?.email || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500">Phone</p>
                                <p className="font-medium">{selectedLoan.customer?.phone || selectedLoan.phone || 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                          
                          {/* Personal Details Grid */}
                          <div className="py-4 border-b">
                            <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
                              <IdCard className="h-4 w-4" /> Personal Details
                            </h4>
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">PAN Number</p>
                                <p className="font-medium">{selectedLoan.panNumber || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">Aadhaar Number</p>
                                <p className="font-medium">{selectedLoan.aadhaarNumber ? `XXXX-XXXX-${selectedLoan.aadhaarNumber.slice(-4)}` : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">Date of Birth</p>
                                <p className="font-medium">{selectedLoan.dateOfBirth ? formatDate(selectedLoan.dateOfBirth) : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">Gender</p>
                                <p className="font-medium">{selectedLoan.gender || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">Marital Status</p>
                                <p className="font-medium">{selectedLoan.maritalStatus || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500">Mother's Name</p>
                                <p className="font-medium">{selectedLoan.motherName || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-gray-50 rounded-lg col-span-2">
                                <p className="text-xs text-gray-500">Full Address</p>
                                <p className="font-medium">{[selectedLoan.address, selectedLoan.city, selectedLoan.state, selectedLoan.pincode].filter(Boolean).join(', ') || 'N/A'}</p>
                              </div>
                            </div>
                          </div>

                          {/* Employment Details */}
                          <div className="py-4 border-b">
                            <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
                              <Briefcase className="h-4 w-4" /> Employment Details
                            </h4>
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-gray-500">Employment Type</p>
                                <p className="font-medium">{selectedLoan.employmentType || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-gray-500">Employer Name</p>
                                <p className="font-medium">{selectedLoan.employerName || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-gray-500">Designation</p>
                                <p className="font-medium">{selectedLoan.designation || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-gray-500">Years in Employment</p>
                                <p className="font-medium">{selectedLoan.yearsInEmployment ? `${selectedLoan.yearsInEmployment} years` : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-gray-500">Monthly Income</p>
                                <p className="font-medium text-green-600">{selectedLoan.monthlyIncome ? formatCurrency(selectedLoan.monthlyIncome) : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-gray-500">Annual Income</p>
                                <p className="font-medium text-green-600">{selectedLoan.annualIncome ? formatCurrency(selectedLoan.annualIncome) : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-gray-500">Other Income</p>
                                <p className="font-medium">{selectedLoan.otherIncome ? formatCurrency(selectedLoan.otherIncome) : 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-gray-500">Income Source</p>
                                <p className="font-medium">{selectedLoan.incomeSource || 'N/A'}</p>
                              </div>
                            </div>
                          </div>

                          {/* Bank Details */}
                          <div className="py-4">
                            <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
                              <Landmark className="h-4 w-4" /> Customer Bank Account (For Disbursement)
                            </h4>
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-gray-500">Account Holder</p>
                                <p className="font-medium">{selectedLoan.accountHolderName || selectedLoan.customer?.name || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-gray-500">Bank Name</p>
                                <p className="font-medium">{selectedLoan.bankName || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-gray-500">Account Number</p>
                                <p className="font-medium">{selectedLoan.bankAccountNumber || 'N/A'}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-gray-500">IFSC Code</p>
                                <p className="font-medium">{selectedLoan.bankIfsc || 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>

                {/* References Section */}
                {(selectedLoan.reference1Name || selectedLoan.reference2Name) && (
                  <Card className="border-0 shadow-sm">
                    <button 
                      onClick={() => toggleSection('references')}
                      className="w-full p-4 flex items-center justify-between hover:bg-gray-50"
                    >
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users2 className="h-5 w-5 text-orange-600" />
                        References
                      </CardTitle>
                      {expandedSections.references ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </button>
                    <AnimatePresence>
                      {expandedSections.references && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <CardContent className="pt-0 border-t">
                            <div className="grid grid-cols-2 gap-4 py-4">
                              {selectedLoan.reference1Name && (
                                <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                                  <h5 className="font-medium text-orange-800 mb-2">Reference 1</h5>
                                  <div className="space-y-2 text-sm">
                                    <p><span className="text-gray-500">Name:</span> {selectedLoan.reference1Name}</p>
                                    <p><span className="text-gray-500">Phone:</span> {selectedLoan.reference1Phone || 'N/A'}</p>
                                    <p><span className="text-gray-500">Relation:</span> {selectedLoan.reference1Relation || 'N/A'}</p>
                                    <p><span className="text-gray-500">Address:</span> {selectedLoan.reference1Address || 'N/A'}</p>
                                  </div>
                                </div>
                              )}
                              {selectedLoan.reference2Name && (
                                <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                                  <h5 className="font-medium text-orange-800 mb-2">Reference 2</h5>
                                  <div className="space-y-2 text-sm">
                                    <p><span className="text-gray-500">Name:</span> {selectedLoan.reference2Name}</p>
                                    <p><span className="text-gray-500">Phone:</span> {selectedLoan.reference2Phone || 'N/A'}</p>
                                    <p><span className="text-gray-500">Relation:</span> {selectedLoan.reference2Relation || 'N/A'}</p>
                                    <p><span className="text-gray-500">Address:</span> {selectedLoan.reference2Address || 'N/A'}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                )}

                {/* Documents Section */}
                <Card className="border-0 shadow-sm">
                  <button 
                    onClick={() => toggleSection('employment')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50"
                  >
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileImage className="h-5 w-5 text-purple-600" />
                      Documents
                    </CardTitle>
                    {expandedSections.employment ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </button>
                  <AnimatePresence>
                    {expandedSections.employment && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <CardContent className="pt-0 border-t">
                          <div className="grid grid-cols-4 gap-3 py-4">
                            {[
                              { label: 'Photo', value: selectedLoan.photoDoc, icon: User },
                              { label: 'PAN Card', value: selectedLoan.panCardDoc, icon: IdCard },
                              { label: 'Aadhaar Front', value: selectedLoan.aadhaarFrontDoc, icon: IdCard },
                              { label: 'Aadhaar Back', value: selectedLoan.aadhaarBackDoc, icon: IdCard },
                              { label: 'Income Proof', value: selectedLoan.incomeProofDoc, icon: FileText },
                              { label: 'Address Proof', value: selectedLoan.addressProofDoc, icon: Home },
                              { label: 'Bank Statement', value: selectedLoan.bankStatementDoc, icon: Landmark },
                              { label: 'Salary Slip', value: selectedLoan.salarySlipDoc, icon: IndianRupee },
                              { label: 'Election Card', value: selectedLoan.electionCardDoc, icon: IdCard },
                              { label: 'House Photo', value: selectedLoan.housePhotoDoc, icon: Home },
                              { label: 'Other Docs', value: selectedLoan.otherDocs, icon: FileText },
                            ].filter(d => d.value).map((doc, i) => (
                              <a key={i} href={doc.value} target="_blank" rel="noopener noreferrer" 
                                className="p-3 bg-purple-50 rounded-lg border border-purple-100 hover:bg-purple-100 transition-colors flex flex-col items-center gap-2">
                                <doc.icon className="h-6 w-6 text-purple-600" />
                                <span className="text-xs font-medium text-purple-700">{doc.label}</span>
                                <ExternalLink className="h-3 w-3 text-purple-400" />
                              </a>
                            ))}
                            {![selectedLoan.photoDoc, selectedLoan.panCardDoc, selectedLoan.aadhaarFrontDoc, selectedLoan.aadhaarBackDoc, 
                               selectedLoan.incomeProofDoc, selectedLoan.addressProofDoc, selectedLoan.bankStatementDoc, 
                               selectedLoan.salarySlipDoc, selectedLoan.electionCardDoc, selectedLoan.housePhotoDoc, selectedLoan.otherDocs].some(Boolean) && (
                              <div className="col-span-4 text-center py-8 text-gray-500">
                                No documents uploaded
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>

                {/* Gold Loan Details */}
                {selectedLoan.goldLoanDetail && (
                  <Card className="border-0 shadow-sm bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-l-yellow-500">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Gem className="h-6 w-6 text-yellow-600" />
                        <h4 className="font-semibold text-yellow-800">Gold Loan Details</h4>
                      </div>
                      <div className="grid grid-cols-4 gap-4 text-sm">
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Gross Weight</p>
                          <p className="font-medium">{selectedLoan.goldLoanDetail.grossWeight}g</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Net Weight</p>
                          <p className="font-medium">{selectedLoan.goldLoanDetail.netWeight}g</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Gold Rate</p>
                          <p className="font-medium">₹{selectedLoan.goldLoanDetail.goldRate}/g</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Valuation</p>
                          <p className="font-medium">{formatCurrency(selectedLoan.goldLoanDetail.valuationAmount)}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Karat</p>
                          <p className="font-medium">{selectedLoan.goldLoanDetail.karat}K</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">No. of Items</p>
                          <p className="font-medium">{selectedLoan.goldLoanDetail.numberOfItems || 'N/A'}</p>
                        </div>
                        {selectedLoan.goldLoanDetail.goldItemPhoto && (
                          <div className="p-3 bg-white rounded-lg col-span-2">
                            <p className="text-xs text-gray-500 mb-1">Gold Item Photo</p>
                            <a href={selectedLoan.goldLoanDetail.goldItemPhoto} target="_blank" className="text-blue-600 text-sm flex items-center gap-1">
                              <Eye className="h-4 w-4" /> View Photo
                            </a>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Vehicle Loan Details */}
                {selectedLoan.vehicleLoanDetail && (
                  <Card className="border-0 shadow-sm bg-gradient-to-r from-slate-50 to-gray-50 border-l-4 border-l-slate-500">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Car className="h-6 w-6 text-slate-600" />
                        <h4 className="font-semibold text-slate-800">Vehicle Loan Details</h4>
                      </div>
                      <div className="grid grid-cols-4 gap-4 text-sm">
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Vehicle Type</p>
                          <p className="font-medium">{selectedLoan.vehicleLoanDetail.vehicleType}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Vehicle Number</p>
                          <p className="font-medium">{selectedLoan.vehicleLoanDetail.vehicleNumber || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Manufacturer</p>
                          <p className="font-medium">{selectedLoan.vehicleLoanDetail.manufacturer || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Model</p>
                          <p className="font-medium">{selectedLoan.vehicleLoanDetail.model || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Year</p>
                          <p className="font-medium">{selectedLoan.vehicleLoanDetail.yearOfManufacture || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Valuation</p>
                          <p className="font-medium">{formatCurrency(selectedLoan.vehicleLoanDetail.valuationAmount)}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Chassis No.</p>
                          <p className="font-medium text-xs">{selectedLoan.vehicleLoanDetail.chassisNumber || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg">
                          <p className="text-xs text-gray-500">Engine No.</p>
                          <p className="font-medium text-xs">{selectedLoan.vehicleLoanDetail.engineNumber || 'N/A'}</p>
                        </div>
                        {selectedLoan.vehicleLoanDetail.rcBookPhoto && (
                          <div className="p-3 bg-white rounded-lg">
                            <p className="text-xs text-gray-500 mb-1">RC Book</p>
                            <a href={selectedLoan.vehicleLoanDetail.rcBookPhoto} target="_blank" className="text-blue-600 text-sm flex items-center gap-1">
                              <Eye className="h-4 w-4" /> View
                            </a>
                          </div>
                        )}
                        {selectedLoan.vehicleLoanDetail.vehiclePhoto && (
                          <div className="p-3 bg-white rounded-lg">
                            <p className="text-xs text-gray-500 mb-1">Vehicle Photo</p>
                            <a href={selectedLoan.vehicleLoanDetail.vehiclePhoto} target="_blank" className="text-blue-600 text-sm flex items-center gap-1">
                              <Eye className="h-4 w-4" /> View
                            </a>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Loan Details Section */}
                <Card className="border-0 shadow-sm">
                  <button 
                    onClick={() => toggleSection('loan')}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50"
                  >
                    <CardTitle className="text-base flex items-center gap-2">
                      <Wallet className="h-5 w-5 text-emerald-600" />
                      Loan Details
                    </CardTitle>
                    {expandedSections.loan ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </button>
                  <AnimatePresence>
                    {expandedSections.loan && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <CardContent className="pt-0 border-t">
                          <div className="grid grid-cols-4 gap-4 py-4">
                            <div className="p-4 bg-gray-50 rounded-lg text-center">
                              <p className="text-xs text-gray-500 mb-1">Requested</p>
                              <p className="text-xl font-bold">{formatCurrency(selectedLoan.requestedAmount)}</p>
                              <p className="text-xs text-gray-400">{selectedLoan.requestedTenure} mo @ {selectedLoan.requestedInterestRate}%</p>
                            </div>
                            <div className="p-4 bg-emerald-50 rounded-lg text-center border-2 border-emerald-200">
                              <p className="text-xs text-emerald-600 mb-1">Approved</p>
                              <p className="text-xl font-bold text-emerald-700">{formatCurrency(selectedLoan.sessionForm?.approvedAmount || selectedLoan.requestedAmount)}</p>
                              <p className="text-xs text-emerald-500">{selectedLoan.sessionForm?.tenure} mo @ {selectedLoan.sessionForm?.interestRate}%</p>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-lg text-center">
                              <p className="text-xs text-blue-600 mb-1">EMI Amount</p>
                              <p className="text-xl font-bold text-blue-700">{formatCurrency(selectedLoan.sessionForm?.emiAmount || 0)}</p>
                              <p className="text-xs text-blue-500">/month</p>
                            </div>
                            <div className="p-4 bg-purple-50 rounded-lg text-center">
                              <p className="text-xs text-purple-600 mb-1">Total Interest</p>
                              <p className="text-xl font-bold text-purple-700">{formatCurrency(selectedLoan.sessionForm?.totalInterest || 0)}</p>
                              <p className="text-xs text-purple-500">Total: {formatCurrency(selectedLoan.sessionForm?.totalAmount || 0)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-4 gap-4 text-sm border-t pt-4">
                            <div>
                              <p className="text-gray-500">Loan Type</p>
                              <p className="font-medium">{selectedLoan.loanType}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Purpose</p>
                              <p className="font-medium">{selectedLoan.purpose || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Processing Fee</p>
                              <p className="font-medium">{formatCurrency(selectedLoan.sessionForm?.processingFee || 0)}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Application Date</p>
                              <p className="font-medium">{formatDate(selectedLoan.createdAt)}</p>
                            </div>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>

                <Separator className="my-4" />

                {/* Disbursement Form */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg flex items-center gap-2">
                    <Send className="h-5 w-5 text-green-600" />
                    Disbursement Details
                  </h4>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Disbursement Amount (₹) *</Label>
                      <Input 
                        type="number" 
                        value={disbursementForm.disbursedAmount} 
                        onChange={(e) => setDisbursementForm({...disbursementForm, disbursedAmount: parseFloat(e.target.value) || 0})} 
                      />
                    </div>
                    <div>
                      <Label>Disbursement Mode *</Label>
                      <Select value={disbursementForm.disbursementMode} onValueChange={(v) => setDisbursementForm({...disbursementForm, disbursementMode: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS/IMPS)</SelectItem>
                          <SelectItem value="CHEQUE">Cheque</SelectItem>
                          <SelectItem value="CASH">Cash</SelectItem>
                          <SelectItem value="UPI">UPI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Transaction Reference *</Label>
                      <Input 
                        value={disbursementForm.disbursementRef} 
                        onChange={(e) => setDisbursementForm({...disbursementForm, disbursementRef: e.target.value})} 
                        placeholder="UTR/Transaction ID"
                      />
                    </div>
                    <div>
                      <Label>Select Bank Account for Disbursement *</Label>
                      {selectedLoan?.company && (
                        <p className="text-xs text-muted-foreground mb-2">
                          Showing bank accounts for: <span className="font-medium text-green-600">{selectedLoan.company.name}</span>
                        </p>
                      )}
                      <Select 
                        value={disbursementForm.selectedBankAccountId} 
                        onValueChange={(v) => setDisbursementForm({...disbursementForm, selectedBankAccountId: v})}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={bankAccounts.length === 0 ? "No bank accounts available" : "Select bank account"} />
                        </SelectTrigger>
                        <SelectContent>
                          {bankAccounts.length === 0 ? (
                            <div className="p-2 text-sm text-muted-foreground">
                              No bank accounts found for this company
                            </div>
                          ) : (
                            bankAccounts.map(account => (
                              <SelectItem key={account.id} value={account.id}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{account.bankName}</span>
                                  <span className="text-xs text-gray-500">
                                    A/C: {account.accountNumber} | Bal: {formatCurrency(account.currentBalance)}
                                  </span>
                                </div>
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      {bankAccounts.length === 0 && selectedLoan?.companyId && (
                        <p className="text-xs text-amber-600 mt-1">
                          Please add a bank account for {selectedLoan?.company?.name || 'this company'} first.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bank Balance Warning */}
                  {disbursementForm.selectedBankAccountId && (() => {
                    const selectedBank = bankAccounts.find(a => a.id === disbursementForm.selectedBankAccountId);
                    if (selectedBank && selectedBank.currentBalance < disbursementForm.disbursedAmount) {
                      return (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                          <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                          <div>
                            <p className="font-medium text-red-700">Insufficient Bank Balance</p>
                            <p className="text-sm text-red-600">
                              Selected bank account has only {formatCurrency(selectedBank.currentBalance)}. 
                              You need {formatCurrency(disbursementForm.disbursedAmount - selectedBank.currentBalance)} more.
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Selected Bank Balance Display */}
                  {disbursementForm.selectedBankAccountId && (() => {
                    const selectedBank = bankAccounts.find(a => a.id === disbursementForm.selectedBankAccountId);
                    if (selectedBank && selectedBank.currentBalance >= disbursementForm.disbursedAmount) {
                      return (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Landmark className="h-5 w-5 text-green-600" />
                            <div>
                              <p className="font-medium text-green-700">{selectedBank.bankName}</p>
                              <p className="text-sm text-green-600">Current Balance: {formatCurrency(selectedBank.currentBalance)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-green-600">After Disbursement</p>
                            <p className="font-bold text-green-700">{formatCurrency(selectedBank.currentBalance - disbursementForm.disbursedAmount)}</p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  <div>
                    <Label>Remarks</Label>
                    <Textarea 
                      value={disbursementForm.remarks} 
                      onChange={(e) => setDisbursementForm({...disbursementForm, remarks: e.target.value})} 
                      placeholder="Any additional notes..."
                      rows={2}
                    />
                  </div>

                  {/* Agreement Checkbox */}
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="agreement-signed"
                        checked={disbursementForm.agreementSigned}
                        onCheckedChange={(checked) => setDisbursementForm({...disbursementForm, agreementSigned: checked as boolean})}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <label htmlFor="agreement-signed" className="font-medium text-amber-800 cursor-pointer">
                          ✓ I confirm that the loan agreement form has been signed
                        </label>
                        <p className="text-sm text-amber-600 mt-1">
                          The customer has signed all necessary loan documents and agreement forms before disbursement.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Warning for limit */}
                  {disbursementForm.disbursedAmount > remainingLimit && (
                    <div className="p-3 bg-red-50 rounded-lg text-red-700 text-sm flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Amount exceeds your daily limit of {formatCurrency(dailyLimit)}
                    </div>
                  )}
                </div>
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="p-6 border-t">
            <Button variant="outline" onClick={() => setShowDisbursementDialog(false)}>Cancel</Button>
            {/* Send Back button for FINAL_APPROVED loans */}
            {selectedLoan?.status === 'FINAL_APPROVED' && (
              <Button 
                variant="outline" 
                className="border-amber-500 text-amber-600 hover:bg-amber-50"
                onClick={handleSendBack}
                disabled={saving}
              >
                <ArrowLeft className="h-4 w-4 mr-1" /> Send Back
              </Button>
            )}
            <Button 
              className="bg-green-500 hover:bg-green-600" 
              onClick={handleDisburse}
              disabled={saving || !disbursementForm.agreementSigned}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Confirm Disbursement
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Loan Detail Panel */}
      {selectedLoan && showLoanDetailPanel && (
        <LoanDetailPanel
          loanId={selectedLoan.id}
          open={showLoanDetailPanel}
          onClose={() => { setShowLoanDetailPanel(false); setSelectedLoan(null); }}
          onEMIPaid={() => { fetchLoans(); fetchActiveLoans(); }}
        />
      )}
    </DashboardLayout>
  );
}

// Loan Detail Panel Component
function LoanDetailPanel({ loanId, open, onClose, onEMIPaid }: { 
  loanId: string; 
  open: boolean; 
  onClose: () => void; 
  onEMIPaid?: () => void;
}) {
  const [loan, setLoan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (loanId && open) {
      fetchLoanDetails();
    }
  }, [loanId, open]);

  const fetchLoanDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/loan/details?loanId=${loanId}`);
      const data = await response.json();
      if (data.success) {
        setLoan(data.loan);
      }
    } catch (error) {
      console.error('Error fetching loan details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      {/* Backdrop Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      <motion.div
        key={loanId || 'cashier-loan-panel'}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 h-full w-full md:w-[500px] bg-white shadow-2xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
          <div>
            <h2 className="font-bold text-lg">Loan Details</h2>
            <p className="text-sm text-white/80">{loan?.applicationNo || loanId}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/20">
            <XCircle className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <ScrollArea className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
          ) : loan ? (
            <div className="p-4 space-y-4">
              {/* Customer Info */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Customer</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-semibold">{loan.customer?.name}</p>
                  <p className="text-sm text-gray-500">{loan.customer?.email}</p>
                  <p className="text-sm text-gray-500">{loan.customer?.phone}</p>
                </CardContent>
              </Card>

              {/* Loan Info */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Loan Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Amount</p>
                      <p className="font-semibold">{formatCurrency(loan.sessionForm?.approvedAmount || loan.requestedAmount)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">EMI</p>
                      <p className="font-semibold">{formatCurrency(loan.sessionForm?.emiAmount)}/mo</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Interest</p>
                      <p className="font-semibold">{loan.sessionForm?.interestRate}%</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Tenure</p>
                      <p className="font-semibold">{loan.sessionForm?.tenure} months</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              Loan not found
            </div>
          )}
        </ScrollArea>
      </motion.div>
    </AnimatePresence>
  );
}
