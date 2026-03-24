'use client';

import { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Receipt, CheckCircle, Calendar, IndianRupee 
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/helpers';
import { motion } from 'framer-motion';
import type { EMISchedule } from './types';
import EMISettingsButton from '@/components/shared/EMISettingsButton';

interface EMISectionProps {
  emiSchedules: EMISchedule[];
  currentUserRole: string;
  currentUserId: string;
  loanApplicationId: string;
  companyId?: string;
  onPayEMI: (emi: EMISchedule) => void;
  onChangeDate: (emi: EMISchedule) => void;
}

const EMISection = memo(function EMISection({ 
  emiSchedules, 
  currentUserRole,
  currentUserId,
  loanApplicationId,
  companyId,
  onPayEMI, 
  onChangeDate 
}: EMISectionProps) {
  const paidCount = emiSchedules.filter(e => e.status === 'PAID').length;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Receipt className="h-4 w-4 text-emerald-600" />
          EMI Schedule
        </CardTitle>
        <CardDescription>
          {paidCount} of {emiSchedules.length} EMIs paid
        </CardDescription>
      </CardHeader>
      <CardContent>
        {emiSchedules.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Receipt className="h-10 w-10 mx-auto mb-2 text-gray-300" />
            <p>No EMI schedule found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {emiSchedules.map((emi) => (
              <motion.div 
                key={emi.id}
                className={`p-4 border rounded-xl ${
                  emi.status === 'PAID' ? 'bg-green-50 border-green-200' :
                  emi.status === 'OVERDUE' ? 'bg-red-50 border-red-200' :
                  emi.status === 'PARTIALLY_PAID' ? 'bg-orange-50 border-orange-200' :
                  'bg-white'
                }`}
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      emi.status === 'PAID' ? 'bg-green-200' :
                      emi.status === 'OVERDUE' ? 'bg-red-200' :
                      emi.status === 'PARTIALLY_PAID' ? 'bg-orange-200' :
                      'bg-gray-100'
                    }`}>
                      {emi.status === 'PAID' ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <span className="font-semibold text-sm">{emi.emiNumber}</span>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold">EMI #{emi.emiNumber}</p>
                      <p className="text-sm text-gray-500">Due: {formatDate(emi.dueDate)}</p>
                      {emi.lateFee && emi.lateFee > 0 && (
                        <p className="text-xs text-red-600">Late Fee: ₹{formatCurrency(emi.lateFee)}</p>
                      )}
                      {emi.status === 'PARTIALLY_PAID' && emi.paidAmount && (
                        <p className="text-xs text-orange-600">Paid: ₹{formatCurrency(emi.paidAmount)} | Remaining: ₹{formatCurrency(emi.emiAmount - emi.paidAmount)}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">{formatCurrency(emi.emiAmount)}</p>
                    <div className="flex gap-2 mt-2 justify-end">
                      {/* EMI Settings Button - Available for all roles */}
                      {companyId && (
                        <EMISettingsButton
                          emiScheduleId={emi.id}
                          loanApplicationId={loanApplicationId}
                          companyId={companyId}
                          userId={currentUserId}
                        />
                      )}
                      {emi.status !== 'PAID' && (
                        <>
                          <Button 
                            size="sm" 
                            className="bg-emerald-500 hover:bg-emerald-600"
                            onClick={() => onPayEMI(emi)}
                          >
                            <IndianRupee className="h-4 w-4 mr-1" /> Pay
                          </Button>
                          {/* EMI Date Change - Available for all roles except ACCOUNTANT */}
                          {currentUserRole !== 'ACCOUNTANT' && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => onChangeDate(emi)}
                            >
                              <Calendar className="h-4 w-4 mr-1" /> Change Date
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                    {emi.status === 'PAID' && (
                      <div className="text-xs text-green-600">
                        <p>Paid: {formatDate(emi.paidDate!)}</p>
                        {emi.proofUrl && (
                          <Button variant="link" size="sm" className="h-auto p-0 text-xs">
                            View Proof
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export default EMISection;
