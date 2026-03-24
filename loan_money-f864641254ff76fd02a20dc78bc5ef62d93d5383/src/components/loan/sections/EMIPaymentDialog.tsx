'use client';

import { memo } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  IndianRupee, CheckCircle, Receipt, Percent, Upload, 
  FileCheck, User, Building, Wallet, AlertCircle, Loader2 
} from 'lucide-react';
import { formatCurrency } from '@/utils/helpers';
import type { EMISchedule, EMIPaymentForm } from './types';

interface EMIPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedEMI: EMISchedule | null;
  emiPaymentForm: EMIPaymentForm;
  setEmiPaymentForm: React.Dispatch<React.SetStateAction<EMIPaymentForm>>;
  personalCredit: number;
  companyCredit: number;
  currentUserRole: string;
  proofPreview: string | null;
  payingEMI: boolean;
  onProofUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPay: () => Promise<void>;
}

const EMIPaymentDialog = memo(function EMIPaymentDialog({
  open,
  onOpenChange,
  selectedEMI,
  emiPaymentForm,
  setEmiPaymentForm,
  personalCredit,
  companyCredit,
  currentUserRole,
  proofPreview,
  payingEMI,
  onProofUpload,
  onPay
}: EMIPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-600" />
            Pay EMI #{selectedEMI?.emiNumber}
          </DialogTitle>
          <DialogDescription>
            Due Amount: ₹{formatCurrency(selectedEMI?.emiAmount || 0)}
            {selectedEMI?.lateFee && selectedEMI.lateFee > 0 && (
              <span className="text-red-600"> + Late Fee: ₹{formatCurrency(selectedEMI.lateFee)}</span>
            )}
            {selectedEMI && (
              <span className="block text-xs mt-1">Principal: ₹{formatCurrency(selectedEMI.principalAmount)} | Interest: ₹{formatCurrency(selectedEMI.interestAmount)}</span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Payment Type Selection - Only for non-ACCOUNTANT roles */}
          {currentUserRole !== 'ACCOUNTANT' && (
            <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
              <Label className="text-purple-800 font-semibold mb-3 block">Payment Type *</Label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant={emiPaymentForm.paymentType === 'FULL' ? 'default' : 'outline'}
                  className={emiPaymentForm.paymentType === 'FULL' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}
                  onClick={() => {
                    setEmiPaymentForm({
                      ...emiPaymentForm,
                      paymentType: 'FULL',
                      amount: (selectedEMI?.emiAmount || 0) + (selectedEMI?.lateFee || 0),
                      remainingAmount: 0,
                      remainingPaymentDate: ''
                    });
                  }}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Full
                </Button>
                <Button
                  type="button"
                  variant={emiPaymentForm.paymentType === 'PARTIAL' ? 'default' : 'outline'}
                  className={emiPaymentForm.paymentType === 'PARTIAL' ? 'bg-orange-500 hover:bg-orange-600' : ''}
                  onClick={() => {
                    setEmiPaymentForm({
                      ...emiPaymentForm,
                      paymentType: 'PARTIAL',
                      remainingAmount: (selectedEMI?.emiAmount || 0) - emiPaymentForm.amount
                    });
                  }}
                >
                  <Receipt className="h-4 w-4 mr-1" />
                  Partial
                </Button>
                <Button
                  type="button"
                  variant={emiPaymentForm.paymentType === 'INTEREST_ONLY' ? 'default' : 'outline'}
                  className={emiPaymentForm.paymentType === 'INTEREST_ONLY' ? 'bg-blue-500 hover:bg-blue-600' : ''}
                  onClick={() => {
                    setEmiPaymentForm({
                      ...emiPaymentForm,
                      paymentType: 'INTEREST_ONLY',
                      amount: selectedEMI?.interestAmount || 0
                    });
                  }}
                >
                  <Percent className="h-4 w-4 mr-1" />
                  Interest
                </Button>
              </div>
            </div>
          )}

          {/* Partial Payment - When will rest be paid */}
          {emiPaymentForm.paymentType === 'PARTIAL' && (
            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
              <Label className="text-orange-800 font-semibold mb-2 block">When will the remaining amount be paid? *</Label>
              <Input
                type="date"
                value={emiPaymentForm.remainingPaymentDate}
                onChange={(e) => {
                  const totalDue = (selectedEMI?.emiAmount || 0) + (selectedEMI?.lateFee || 0);
                  setEmiPaymentForm({
                    ...emiPaymentForm,
                    remainingPaymentDate: e.target.value,
                    remainingAmount: totalDue - emiPaymentForm.amount
                  });
                }}
                min={new Date().toISOString().split('T')[0]}
              />
              <p className="text-xs text-orange-600 mt-2">
                Remaining ₹{formatCurrency(emiPaymentForm.remainingAmount || ((selectedEMI?.emiAmount || 0) - emiPaymentForm.amount))} will be due on selected date. Next EMI will be shifted accordingly.
              </p>
            </div>
          )}

          {/* Interest Only Payment Info */}
          {emiPaymentForm.paymentType === 'INTEREST_ONLY' && (
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 text-blue-800">
                <AlertCircle className="h-4 w-4" />
                <span className="font-semibold">Interest Only Payment</span>
              </div>
              <p className="text-xs text-blue-600 mt-2">
                You are paying only the interest portion: ₹{formatCurrency(selectedEMI?.interestAmount || 0)}. 
                The principal portion will be added to next month's EMI.
              </p>
            </div>
          )}

          {/* Credit Rules Info */}
          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
            <div className="flex items-start gap-2">
              <Wallet className="h-4 w-4 text-emerald-600 mt-0.5" />
              <div className="text-xs text-emerald-700">
                <p className="font-semibold">You are collecting payment from customer:</p>
                <ul className="mt-1 space-y-0.5 list-disc list-inside">
                  <li><strong>CASH payment:</strong> Increases Company Credit (no proof required)</li>
                  <li><strong>UPI/Bank/Cheque:</strong> Increases Personal Credit (proof required)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <Label>Payment Mode *</Label>
            <Select 
              value={emiPaymentForm.paymentMode} 
              onValueChange={(v) => {
                // Auto-switch credit type based on payment mode
                // CASH → COMPANY (no proof required)
                // Other modes → PERSONAL (proof required)
                const newCreditType = v === 'CASH' ? 'COMPANY' : 'PERSONAL';
                setEmiPaymentForm({ 
                  ...emiPaymentForm, 
                  paymentMode: v,
                  creditType: newCreditType,
                  proofFile: v === 'CASH' ? null : emiPaymentForm.proofFile
                });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash (→ Company Credit)</SelectItem>
                <SelectItem value="UPI">UPI (→ Personal Credit)</SelectItem>
                <SelectItem value="BANK_TRANSFER">Bank Transfer (→ Personal Credit)</SelectItem>
                <SelectItem value="CHEQUE">Cheque (→ Personal Credit)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Credit Selection */}
          <div className={`p-4 rounded-lg border ${emiPaymentForm.creditType === 'PERSONAL' ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}`}>
            <Label className={`${emiPaymentForm.creditType === 'PERSONAL' ? 'text-amber-800' : 'text-blue-800'} font-semibold mb-2 block`}>
              Credit Will Increase To (Auto-selected based on payment mode)
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={emiPaymentForm.creditType === 'PERSONAL' ? 'default' : 'outline'}
                className={emiPaymentForm.creditType === 'PERSONAL' ? 'bg-amber-500 hover:bg-amber-600' : ''}
                onClick={() => setEmiPaymentForm({ ...emiPaymentForm, creditType: 'PERSONAL' })}
                disabled={emiPaymentForm.paymentMode === 'CASH'}
              >
                <User className="h-4 w-4 mr-2" />
                Personal
                <span className="ml-2 text-xs">₹{formatCurrency(personalCredit + (emiPaymentForm.creditType === 'PERSONAL' ? emiPaymentForm.amount : 0))}</span>
              </Button>
              <Button
                type="button"
                variant={emiPaymentForm.creditType === 'COMPANY' ? 'default' : 'outline'}
                className={emiPaymentForm.creditType === 'COMPANY' ? 'bg-blue-500 hover:bg-blue-600' : ''}
                onClick={() => setEmiPaymentForm({ ...emiPaymentForm, creditType: 'COMPANY' })}
                disabled={emiPaymentForm.paymentMode !== 'CASH'}
              >
                <Building className="h-4 w-4 mr-2" />
                Company
                <span className="ml-2 text-xs">₹{formatCurrency(companyCredit + (emiPaymentForm.creditType === 'COMPANY' ? emiPaymentForm.amount : 0))}</span>
              </Button>
            </div>
            <p className="text-xs text-gray-600 mt-2">
              Current: Personal ₹{formatCurrency(personalCredit)} | Company ₹{formatCurrency(companyCredit)}
            </p>
            {emiPaymentForm.paymentMode === 'CASH' && emiPaymentForm.creditType === 'COMPANY' && (
              <p className="text-xs text-green-600 mt-1">+₹{formatCurrency(emiPaymentForm.amount)} will be added to Company Credit (no proof required)</p>
            )}
            {emiPaymentForm.creditType === 'PERSONAL' && (
              <p className="text-xs text-amber-600 mt-1">+₹{formatCurrency(emiPaymentForm.amount)} will be added to Personal Credit (proof required)</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <Label>Payment Amount (₹) *</Label>
            <Input
              type="number"
              value={emiPaymentForm.amount}
              onChange={(e) => setEmiPaymentForm({ ...emiPaymentForm, amount: parseFloat(e.target.value) || 0 })}
            />
          </div>

          {/* Reference */}
          <div>
            <Label>Transaction Reference</Label>
            <Input
              value={emiPaymentForm.paymentRef}
              onChange={(e) => setEmiPaymentForm({ ...emiPaymentForm, paymentRef: e.target.value })}
              placeholder="UTR/Transaction ID"
            />
          </div>

          {/* Proof Upload - Only required for PERSONAL credit or non-CASH payments */}
          {(emiPaymentForm.creditType === 'PERSONAL' || (emiPaymentForm.creditType === 'COMPANY' && emiPaymentForm.paymentMode !== 'CASH')) && (
            <div>
              <Label className="flex items-center gap-1">
                Payment Proof *
                <span className="text-xs text-gray-500">(Required for {emiPaymentForm.creditType === 'PERSONAL' ? 'Personal Credit' : 'non-CASH payments'})</span>
              </Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center">
                <input
                  type="file"
                  id="proof-upload"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={onProofUpload}
                />
                <label htmlFor="proof-upload" className="cursor-pointer">
                  {proofPreview ? (
                    <img src={proofPreview} alt="Proof Preview" className="max-h-32 mx-auto rounded" />
                  ) : emiPaymentForm.proofFile ? (
                    <div className="flex items-center justify-center gap-2 text-green-600">
                      <FileCheck className="h-8 w-8" />
                      <p>{emiPaymentForm.proofFile.name}</p>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-500">Click to upload proof</p>
                      <p className="text-xs text-gray-400">Image or PDF (max 10MB)</p>
                    </>
                  )}
                </label>
              </div>
            </div>
          )}

          {/* No proof needed message for CASH + COMPANY */}
          {emiPaymentForm.paymentMode === 'CASH' && emiPaymentForm.creditType === 'COMPANY' && (
            <div className="p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">No proof required for CASH payment with Company Credit</span>
              </div>
            </div>
          )}

          {/* Remarks */}
          <div>
            <Label>Remarks</Label>
            <Textarea
              value={emiPaymentForm.remarks}
              onChange={(e) => setEmiPaymentForm({ ...emiPaymentForm, remarks: e.target.value })}
              placeholder="Any additional notes..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            className="bg-emerald-500 hover:bg-emerald-600"
            onClick={onPay}
            disabled={payingEMI}
          >
            {payingEMI ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Pay ₹{formatCurrency(emiPaymentForm.amount)}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

export default EMIPaymentDialog;
