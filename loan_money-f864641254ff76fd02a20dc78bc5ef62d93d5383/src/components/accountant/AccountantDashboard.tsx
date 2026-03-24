'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import ProfileSection from '@/components/shared/ProfileSection';
import { 
  Calculator, FileText, TrendingUp, TrendingDown, Wallet, Building2, 
  Receipt, CreditCard, Download, Plus, Eye, Landmark, 
  DollarSign, Loader2, RefreshCw, Building, ArrowUpRight, ArrowDownRight,
  FileSpreadsheet, BookOpen, Clock, Filter, Search, LogOut, User, Settings,
  QrCode, Users, Trash2, AlertTriangle
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

// ============================================
// TYPES
// ============================================

interface Company {
  id: string;
  name: string;
  code: string;
}

interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  ifscCode: string | null;
  currentBalance: number;
  isDefault: boolean;
  upiId: string | null;
  isActive: boolean;
}

interface BankTransaction {
  id: string;
  transactionType: string;
  amount: number;
  balanceAfter: number;
  description: string;
  referenceType: string;
  transactionDate: Date;
  bankAccount: { bankName: string; accountNumber: string };
}

interface Expense {
  id: string;
  expenseNumber: string;
  expenseType: string;
  description: string;
  amount: number;
  paymentDate: Date;
  paymentMode: string;
}

interface Income {
  id: string;
  type: string;
  description: string;
  amount: number;
  date: Date;
  source: string;
}

interface ActiveLoan {
  id: string;
  applicationNo: string;
  customer: { name: string; phone: string };
  disbursedAmount: number;
  interestRate: number;
  tenure: number;
  emiAmount: number;
  status: string;
  emiSchedules: { totalAmount: number; paidAmount: number; paymentStatus: string }[];
}

interface AuditLog {
  id: string;
  action: string;
  module: string;
  description: string;
  createdAt: Date;
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function AccountantDashboard() {
  const { user, signOut, refreshUser } = useAuth();
  const { settings } = useSettings();
  
  // State
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');
  
  // Company Filter - SINGLE SELECT
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  
  // Date Filter
  const [dateRange, setDateRange] = useState({
    startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  });
  
  // Data States
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [activeLoans, setActiveLoans] = useState<ActiveLoan[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  // Extra EMI Profit (Company 3 only)
  const [extraEMIProfit, setExtraEMIProfit] = useState<any>(null);
  
  // Payment Pages
  const [paymentPages, setPaymentPages] = useState<any[]>([]);
  const [loadingPaymentPages, setLoadingPaymentPages] = useState(false);
  
  // Report States
  const [balanceSheet, setBalanceSheet] = useState<any>(null);
  const [profitLoss, setProfitLoss] = useState<any>(null);
  const [cashFlow, setCashFlow] = useState<any>(null);
  
  // Dialog States
  const [showBankDialog, setShowBankDialog] = useState(false);
  const [showExpenseDialog, setShowExpenseDialog] = useState(false);
  const [showIncomeDialog, setShowIncomeDialog] = useState(false);
  const [showScanDialog, setShowScanDialog] = useState(false);
  const [scanning, setScanning] = useState(false);
  
  // Delete Confirmation Dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [bankToDelete, setBankToDelete] = useState<BankAccount | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Form States
  const [bankForm, setBankForm] = useState({
    bankName: '',
    accountNumber: '',
    accountName: '',
    ifscCode: '',
    branchName: '',
    accountType: 'CURRENT',
    openingBalance: 0,
    upiId: '',
    isDefault: false
  });
  
  const [expenseForm, setExpenseForm] = useState({
    expenseType: 'MISCELLANEOUS',
    description: '',
    amount: 0,
    paymentMode: 'BANK_TRANSFER',
    paymentDate: format(new Date(), 'yyyy-MM-dd')
  });
  
  const [incomeForm, setIncomeForm] = useState({
    type: 'EMI_COLLECTION',
    description: '',
    amount: 0,
    source: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  // ============================================
  // HELPERS
  // ============================================

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  };

  const formatDate = (date: Date | string) => {
    if (!date) return '-';
    return format(new Date(date), 'dd MMM yyyy');
  };

  const formatDateShort = (date: Date | string) => {
    if (!date) return '-';
    return format(new Date(date), 'dd/MM/yyyy');
  };

  // ============================================
  // DATA FETCHING
  // ============================================

  const fetchCompanies = async () => {
    try {
      const res = await fetch('/api/company');
      if (res.ok) {
        const data = await res.json();
        setCompanies(data.companies || []);
        // Auto-select first company if none selected
        if (data.companies?.length > 0 && !selectedCompanyId) {
          setSelectedCompanyId(data.companies[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  };

  const fetchAllData = async () => {
    if (!selectedCompanyId) return;
    
    setLoading(true);
    try {
      // Fetch all data in parallel
      const [
        bankRes, 
        expenseRes, 
        loansRes, 
        auditRes,
        balanceSheetRes,
        profitLossRes,
        cashFlowRes
      ] = await Promise.all([
        fetch(`/api/accountant/bank-accounts?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/expenses?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/portfolio?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/audit-log?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/balance-sheet?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/profit-loss?companyId=${selectedCompanyId}`),
        fetch(`/api/accountant/cash-flow?companyId=${selectedCompanyId}`)
      ]);

      if (bankRes.ok) {
        const data = await bankRes.json();
        setBankAccounts(data.bankAccounts || []);
        setBankTransactions(data.transactions || []);
      }
      
      if (expenseRes.ok) {
        const data = await expenseRes.json();
        setExpenses(data.expenses || []);
      }
      
      if (loansRes.ok) {
        const data = await loansRes.json();
        setActiveLoans(data.loans || []);
      }
      
      if (auditRes.ok) {
        const data = await auditRes.json();
        setAuditLogs(data.logs || []);
      }
      
      if (balanceSheetRes.ok) {
        const data = await balanceSheetRes.json();
        setBalanceSheet(data);
      }
      
      if (profitLossRes.ok) {
        const data = await profitLossRes.json();
        setProfitLoss(data);
      }
      
      if (cashFlowRes.ok) {
        const data = await cashFlowRes.json();
        setCashFlow(data);
      }

      // Fetch mirror profit data (company-specific)
      const mirrorProfitRes = await fetch(`/api/accountant/mirror-profit?companyId=${selectedCompanyId}`);
      if (mirrorProfitRes.ok) {
        const data = await mirrorProfitRes.json();
        setExtraEMIProfit(data);
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (selectedCompanyId) {
      fetchAllData();
    }
  }, [selectedCompanyId, dateRange]);

  // ============================================
  // ACTION HANDLERS
  // ============================================

  const handleAddBankAccount = async () => {
    if (!bankForm.bankName || !bankForm.accountNumber) {
      toast.error('Please fill bank name and account number');
      return;
    }
    
    try {
      const res = await fetch('/api/accounting/bank-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bankForm,
          companyId: selectedCompanyId
        })
      });
      
      if (res.ok) {
        toast.success('Bank account added successfully');
        setShowBankDialog(false);
        setBankForm({
          bankName: '', accountNumber: '', accountName: '', ifscCode: '',
          branchName: '', accountType: 'CURRENT', openingBalance: 0, upiId: '', isDefault: false
        });
        fetchAllData();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to add bank account');
      }
    } catch (error) {
      toast.error('Failed to add bank account');
    }
  };

  const handleAddExpense = async () => {
    if (!expenseForm.description || expenseForm.amount <= 0) {
      toast.error('Please fill description and amount');
      return;
    }
    
    try {
      const res = await fetch('/api/accounting/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...expenseForm,
          amount: Number(expenseForm.amount),
          paymentDate: new Date(expenseForm.paymentDate),
          companyId: selectedCompanyId,
          createdById: user?.id || 'system'
        })
      });
      
      if (res.ok) {
        toast.success('Expense recorded successfully');
        setShowExpenseDialog(false);
        setExpenseForm({
          expenseType: 'MISCELLANEOUS', description: '', amount: 0,
          paymentMode: 'BANK_TRANSFER', paymentDate: format(new Date(), 'yyyy-MM-dd')
        });
        fetchAllData();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to record expense');
      }
    } catch (error) {
      toast.error('Failed to record expense');
    }
  };

  const handleScanTransactions = async () => {
    setScanning(true);
    try {
      const res = await fetch('/api/accounting/scan-loan-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId: selectedCompanyId })
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success(`Scanned ${data.transactionsFound || 0} transactions`);
        fetchAllData();
      } else {
        toast.error(data.error || 'Scan failed');
      }
    } catch (error) {
      toast.error('Failed to scan transactions');
    } finally {
      setScanning(false);
      setShowScanDialog(false);
    }
  };

  const handleExportCSV = (type: string, data: any[], headers: string[]) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${type}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    toast.success('Report downloaded');
  };

  const handleDeleteBankAccount = async () => {
    if (!bankToDelete) return;
    
    setDeleting(true);
    try {
      const res = await fetch(`/api/accounting/bank-accounts?id=${bankToDelete.id}&permanent=true`, {
        method: 'DELETE'
      });
      
      const data = await res.json();
      if (res.ok) {
        toast.success(`Bank account permanently deleted. ${data.deletedTransactions || 0} transactions removed.`);
        setShowDeleteDialog(false);
        setBankToDelete(null);
        fetchAllData();
      } else {
        toast.error(data.error || 'Failed to delete bank account');
      }
    } catch (error) {
      toast.error('Failed to delete bank account');
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteBank = (bank: BankAccount) => {
    setBankToDelete(bank);
    setShowDeleteDialog(true);
  };

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const stats = {
    totalBankBalance: bankAccounts.reduce((sum, b) => sum + b.currentBalance, 0),
    totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
    totalLoans: activeLoans.length,
    totalOutstanding: activeLoans.reduce((sum, loan) => {
      return sum + loan.emiSchedules.reduce((s, e) => s + (e.totalAmount - e.paidAmount), 0);
    }, 0)
  };

  const selectedCompany = companies.find(c => c.id === selectedCompanyId);

  // ============================================
  // RENDER SECTION CONTENT
  // ============================================

  const renderSection = () => {
    switch (activeSection) {
      case 'balance-sheet':
        return renderBalanceSheet();
      case 'profit-loss':
        return renderProfitLoss();
      case 'cash-flow':
        return renderCashFlow();
      case 'bank':
        return renderBankSection();
      case 'payment-pages':
        return renderPaymentPages();
      case 'income':
        return renderIncomeSection();
      case 'expense':
        return renderExpenseSection();
      case 'loan-portfolio':
        return renderLoanPortfolio();
      case 'audit-trail':
        return renderAuditTrail();
      case 'day-book':
        return renderDayBook();
      case 'profile':
        return <ProfileSection />;
      default:
        return renderOverview();
    }
  };

  // ============================================
  // OVERVIEW SECTION
  // ============================================

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Bank Balance</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalBankBalance)}</p>
              </div>
              <Landmark className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Expenses</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalExpenses)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Loans</p>
                <p className="text-2xl font-bold text-blue-600">{stats.totalLoans}</p>
              </div>
              <CreditCard className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Outstanding</p>
                <p className="text-2xl font-bold text-orange-600">{formatCurrency(stats.totalOutstanding)}</p>
              </div>
              <Wallet className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setShowScanDialog(true)} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Scan Past Transactions
            </Button>
            <Button onClick={() => setShowBankDialog(true)} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Bank Account
            </Button>
            <Button onClick={() => setShowExpenseDialog(true)} variant="outline">
              <TrendingDown className="h-4 w-4 mr-2" />
              Record Expense
            </Button>
            <Button onClick={() => setShowIncomeDialog(true)} variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              Record Income
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {bankTransactions.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No transactions found</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bankTransactions.slice(0, 10).map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell>{formatDateShort(txn.transactionDate)}</TableCell>
                      <TableCell className="max-w-xs truncate">{txn.description}</TableCell>
                      <TableCell>
                        <Badge variant={txn.transactionType === 'CREDIT' ? 'default' : 'destructive'}>
                          {txn.transactionType}
                        </Badge>
                      </TableCell>
                      <TableCell className={`text-right font-medium ${txn.transactionType === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                        {txn.transactionType === 'CREDIT' ? '+' : '-'}{formatCurrency(txn.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // BALANCE SHEET
  // ============================================

  const renderBalanceSheet = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Balance Sheet</h2>
        <Button onClick={() => {
          if (balanceSheet?.assets) {
            const data = [
              ['ASSETS', '', ''],
              ...balanceSheet.assets.map((a: any) => [a.accountName, '', a.amount]),
              ['', 'Total Assets', balanceSheet.totalAssets],
              ['', '', ''],
              ['LIABILITIES', '', ''],
              ...balanceSheet.liabilities.map((l: any) => [l.accountName, '', l.amount]),
              ['', 'Total Liabilities', balanceSheet.totalLiabilities],
              ['', '', ''],
              ['EQUITY', '', ''],
              ...balanceSheet.equity.map((e: any) => [e.accountName, '', e.amount]),
              ['', 'Total Equity', balanceSheet.totalEquity]
            ];
            handleExportCSV('Balance_Sheet', data, ['Particulars', 'Note', 'Amount (₹)']);
          }
        }}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assets */}
        <Card>
          <CardHeader className="bg-green-50">
            <CardTitle className="text-green-700">ASSETS</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {balanceSheet?.assets?.map((asset: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{asset.accountName}</TableCell>
                    <TableCell className="text-right">{formatCurrency(asset.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-green-50 font-bold">
                  <TableCell>Total Assets</TableCell>
                  <TableCell className="text-right text-green-700">
                    {formatCurrency(balanceSheet?.totalAssets || 0)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Liabilities & Equity */}
        <Card>
          <CardHeader className="bg-red-50">
            <CardTitle className="text-red-700">LIABILITIES & EQUITY</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {balanceSheet?.liabilities?.length > 0 ? (
                  balanceSheet.liabilities.map((liab: any, idx: number) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{liab.accountName}</TableCell>
                      <TableCell className="text-right">{formatCurrency(liab.amount)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="text-gray-500">No liabilities</TableCell>
                    <TableCell className="text-right">₹0.00</TableCell>
                  </TableRow>
                )}
                <TableRow className="bg-gray-50">
                  <TableCell className="font-medium">Total Liabilities</TableCell>
                  <TableCell className="text-right">{formatCurrency(balanceSheet?.totalLiabilities || 0)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={2} className="bg-gray-100 font-semibold text-center">
                    EQUITY
                  </TableCell>
                </TableRow>
                {balanceSheet?.equity?.map((eq: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{eq.accountName}</TableCell>
                    <TableCell className="text-right">{formatCurrency(eq.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-gray-50">
                  <TableCell className="font-medium">Total Equity</TableCell>
                  <TableCell className="text-right">{formatCurrency(balanceSheet?.totalEquity || 0)}</TableCell>
                </TableRow>
                <TableRow className="bg-red-50 font-bold">
                  <TableCell>Total Liabilities & Equity</TableCell>
                  <TableCell className="text-right text-red-700">
                    {formatCurrency((balanceSheet?.totalLiabilities || 0) + (balanceSheet?.totalEquity || 0))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // ============================================
  // PROFIT & LOSS
  // ============================================

  const renderProfitLoss = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Profit & Loss Statement</h2>
        <Button onClick={() => {
          if (profitLoss) {
            const data = [
              ['INCOME', ''],
              ...(profitLoss.income || []).map((i: any) => [i.name, i.amount]),
              ['Total Income', profitLoss.totalIncome || 0],
              ['', ''],
              ['EXPENSES', ''],
              ...(profitLoss.expenses || []).map((e: any) => [e.name, e.amount]),
              ['Total Expenses', profitLoss.totalExpenses || 0],
              ['', ''],
              ['NET PROFIT/LOSS', profitLoss.netProfit || 0]
            ];
            handleExportCSV('Profit_Loss', data, ['Particulars', 'Amount (₹)']);
          }
        }}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income */}
        <Card>
          <CardHeader className="bg-green-50">
            <CardTitle className="text-green-700 flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5" />
              INCOME
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {profitLoss?.income?.length > 0 ? (
                  profitLoss.income.map((inc: any, idx: number) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{inc.name}</TableCell>
                      <TableCell className="text-right text-green-600">{formatCurrency(inc.amount)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="text-gray-500">EMI Interest Income</TableCell>
                    <TableCell className="text-right text-green-600">
                      {formatCurrency(activeLoans.reduce((sum, l) => 
                        sum + l.emiSchedules.reduce((s, e) => s + (e.totalAmount - e.paidAmount) * (l.interestRate / 100 / 12), 0), 0
                      ))}
                    </TableCell>
                  </TableRow>
                )}
                <TableRow className="bg-green-50 font-bold">
                  <TableCell>Total Income</TableCell>
                  <TableCell className="text-right text-green-700">
                    {formatCurrency(profitLoss?.totalIncome || 0)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Expenses */}
        <Card>
          <CardHeader className="bg-red-50">
            <CardTitle className="text-red-700 flex items-center gap-2">
              <ArrowDownRight className="h-5 w-5" />
              EXPENSES
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {expenses.length > 0 ? (
                  expenses.slice(0, 10).map((exp) => (
                    <TableRow key={exp.id}>
                      <TableCell className="font-medium">{exp.description}</TableCell>
                      <TableCell className="text-right text-red-600">{formatCurrency(exp.amount)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="text-gray-500">No expenses recorded</TableCell>
                    <TableCell className="text-right">₹0.00</TableCell>
                  </TableRow>
                )}
                <TableRow className="bg-red-50 font-bold">
                  <TableCell>Total Expenses</TableCell>
                  <TableCell className="text-right text-red-700">
                    {formatCurrency(profitLoss?.totalExpenses || stats.totalExpenses)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Net Profit/Loss */}
      <Card className={`border-2 ${((profitLoss?.netProfit || 0) >= 0) ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {(profitLoss?.netProfit || 0) >= 0 ? (
                <TrendingUp className="h-8 w-8 text-green-600" />
              ) : (
                <TrendingDown className="h-8 w-8 text-red-600" />
              )}
              <div>
                <p className="text-sm text-gray-600">Net {(profitLoss?.netProfit || 0) >= 0 ? 'Profit' : 'Loss'}</p>
                <p className={`text-3xl font-bold ${(profitLoss?.netProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(profitLoss?.netProfit || 0))}
                </p>
              </div>
            </div>
            <Badge variant={(profitLoss?.netProfit || 0) >= 0 ? 'default' : 'destructive'} className="text-lg px-4 py-2">
              {(profitLoss?.netProfit || 0) >= 0 ? 'PROFIT' : 'LOSS'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // CASH FLOW
  // ============================================

  const renderCashFlow = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Cash Flow Statement</h2>
        <Button onClick={() => {
          if (cashFlow) {
            const data = [
              ['CASH FLOW FROM OPERATING ACTIVITIES', ''],
              ...(cashFlow.operating || []).map((o: any) => [o.description, o.amount]),
              ['Net Cash from Operating', cashFlow.netOperating || 0],
              ['', ''],
              ['CASH FLOW FROM INVESTING ACTIVITIES', ''],
              ...(cashFlow.investing || []).map((i: any) => [i.description, i.amount]),
              ['Net Cash from Investing', cashFlow.netInvesting || 0],
              ['', ''],
              ['CASH FLOW FROM FINANCING ACTIVITIES', ''],
              ...(cashFlow.financing || []).map((f: any) => [f.description, f.amount]),
              ['Net Cash from Financing', cashFlow.netFinancing || 0],
              ['', ''],
              ['Net Change in Cash', cashFlow.netChange || 0],
              ['Opening Cash Balance', cashFlow.openingBalance || 0],
              ['Closing Cash Balance', cashFlow.closingBalance || stats.totalBankBalance]
            ];
            handleExportCSV('Cash_Flow', data, ['Particulars', 'Amount (₹)']);
          }
        }}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Operating Activities */}
        <Card>
          <CardHeader className="bg-blue-50">
            <CardTitle className="text-blue-700">Cash Flow from Operating Activities</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">EMI Collections</TableCell>
                  <TableCell className="text-right text-green-600">
                    +{formatCurrency(bankTransactions.filter(t => t.referenceType === 'EMI_PAYMENT').reduce((s, t) => s + t.amount, 0))}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Interest Received</TableCell>
                  <TableCell className="text-right text-green-600">
                    +{formatCurrency(bankTransactions.filter(t => t.referenceType === 'INTEREST').reduce((s, t) => s + t.amount, 0))}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Expenses Paid</TableCell>
                  <TableCell className="text-right text-red-600">
                    -{formatCurrency(stats.totalExpenses)}
                  </TableCell>
                </TableRow>
                <TableRow className="bg-blue-50 font-bold">
                  <TableCell>Net Cash from Operating Activities</TableCell>
                  <TableCell className="text-right text-blue-700">
                    {formatCurrency(cashFlow?.netOperating || 0)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Mirror Loan Profit Section - Company Specific */}
        {extraEMIProfit && extraEMIProfit.companyType === 'PROFIT_CENTER' && extraEMIProfit.totalProfitReceived > 0 && (
          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="bg-purple-50">
              <CardTitle className="text-purple-700 flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Extra EMI Profit (Company 3 - Cash Book)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Mirror Loans with Extra EMIs</TableCell>
                    <TableCell className="text-right">{extraEMIProfit.mirrorLoansWithExtraEMIs || 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total Extra EMIs (Potential)</TableCell>
                    <TableCell className="text-right">{extraEMIProfit.totalExtraEMIs || 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Extra EMIs Paid</TableCell>
                    <TableCell className="text-right">{extraEMIProfit.totalExtraEMIsPaid || 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Potential Profit</TableCell>
                    <TableCell className="text-right text-blue-600">{formatCurrency(extraEMIProfit.totalPotentialProfit || 0)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-purple-50 font-bold">
                    <TableCell>Profit Received (Actual)</TableCell>
                    <TableCell className="text-right text-purple-700 text-lg">
                      {formatCurrency(extraEMIProfit.totalProfitReceived || 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              {extraEMIProfit.profitDetails && extraEMIProfit.profitDetails.length > 0 && (
                <div className="p-4 border-t">
                  <p className="text-sm text-gray-500 mb-2">Profit Breakdown:</p>
                  <div className="max-h-40 overflow-y-auto">
                    {extraEMIProfit.profitDetails.map((detail: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm py-1 border-b">
                        <span className="text-gray-600">Loan: {detail.loanApplicationNo}</span>
                        <span className="text-gray-600">{detail.extraEMIsPaid}/{detail.extraEMICount} paid</span>
                        <span className="font-medium text-green-600">{formatCurrency(detail.receivedProfit)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Mirror Interest Income - For Company 1/2 */}
        {extraEMIProfit && extraEMIProfit.companyType === 'MIRROR_COMPANY' && extraEMIProfit.totalMirrorInterestReceived > 0 && (
          <Card className="border-l-4 border-l-emerald-500">
            <CardHeader className="bg-emerald-50">
              <CardTitle className="text-emerald-700 flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Mirror Interest Income (Operational Company)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Active Mirror Loans</TableCell>
                    <TableCell className="text-right">{extraEMIProfit.activeMirrorLoans || 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Completed Mirror Loans</TableCell>
                    <TableCell className="text-right">{extraEMIProfit.completedMirrorLoans || 0}</TableCell>
                  </TableRow>
                  <TableRow className="bg-emerald-50 font-bold">
                    <TableCell>Total Mirror Interest Received</TableCell>
                    <TableCell className="text-right text-emerald-700 text-lg">
                      {formatCurrency(extraEMIProfit.totalMirrorInterestReceived || 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              {extraEMIProfit.transactions && extraEMIProfit.transactions.length > 0 && (
                <div className="p-4 border-t">
                  <p className="text-sm text-gray-500 mb-2">Recent Interest Transactions:</p>
                  <div className="max-h-40 overflow-y-auto">
                    {extraEMIProfit.transactions.slice(0, 10).map((txn: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm py-1 border-b">
                        <span className="text-gray-600">{txn.description}</span>
                        <span className="font-medium text-green-600">{formatCurrency(txn.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cash Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Opening Balance</p>
                <p className="text-xl font-bold">{formatCurrency(cashFlow?.openingBalance || 0)}</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-500">Net Change</p>
                <p className={`text-xl font-bold ${(cashFlow?.netChange || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {(cashFlow?.netChange || 0) >= 0 ? '+' : ''}{formatCurrency(cashFlow?.netChange || 0)}
                </p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-500">Closing Balance</p>
                <p className="text-xl font-bold text-green-600">{formatCurrency(stats.totalBankBalance)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // ============================================
  // BANK SECTION
  // ============================================

  const renderBankSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Bank Accounts</h2>
        <Button onClick={() => setShowBankDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Bank Account
        </Button>
      </div>

      {/* Bank Accounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bankAccounts.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="p-8 text-center text-gray-500">
              <Landmark className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No bank accounts added yet</p>
              <Button className="mt-4" onClick={() => setShowBankDialog(true)}>
                Add Bank Account
              </Button>
            </CardContent>
          </Card>
        ) : (
          bankAccounts.map((bank) => (
            <Card key={bank.id} className={`relative ${bank.isDefault ? 'border-2 border-emerald-500' : ''}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                      <Landmark className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-semibold">{bank.bankName}</p>
                      <p className="text-sm text-gray-500">****{bank.accountNumber.slice(-4)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {bank.isDefault && (
                      <Badge className="bg-emerald-500">Default</Badge>
                    )}
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => confirmDeleteBank(bank)}
                      title="Delete bank account"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Current Balance</span>
                    <span className="font-bold text-lg">{formatCurrency(bank.currentBalance)}</span>
                  </div>
                  {bank.upiId && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">UPI ID</span>
                      <span>{bank.upiId}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-80">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bankTransactions.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell>{formatDateShort(txn.transactionDate)}</TableCell>
                    <TableCell className="max-w-xs truncate">{txn.description}</TableCell>
                    <TableCell>
                      <Badge variant={txn.transactionType === 'CREDIT' ? 'default' : 'destructive'} className="text-xs">
                        {txn.transactionType}
                      </Badge>
                    </TableCell>
                    <TableCell className={`text-right font-medium ${txn.transactionType === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                      {txn.transactionType === 'CREDIT' ? '+' : '-'}{formatCurrency(txn.amount)}
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(txn.balanceAfter)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // PAYMENT PAGES SECTION
  // ============================================

  const fetchPaymentPages = async () => {
    if (!selectedCompanyId) return;
    setLoadingPaymentPages(true);
    try {
      const res = await fetch(`/api/company-payment-pages?companyId=${selectedCompanyId}`);
      if (res.ok) {
        const data = await res.json();
        setPaymentPages(data.paymentPages || []);
      }
    } catch (error) {
      console.error('Error fetching payment pages:', error);
    } finally {
      setLoadingPaymentPages(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'payment-pages' && selectedCompanyId) {
      fetchPaymentPages();
    }
  }, [activeSection, selectedCompanyId]);

  const renderPaymentPages = () => {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Company Payment Pages</h2>
            <p className="text-sm text-gray-500">Default payment pages for EMI collections (auto-created with bank accounts)</p>
          </div>
          <Button onClick={() => setShowBankDialog(true)} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Add Bank Account to Create Page
          </Button>
        </div>

        {/* Payment Pages Grid */}
        {loadingPaymentPages ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          </div>
        ) : paymentPages.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <QrCode className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">No Payment Pages Yet</h3>
              <p className="text-gray-500 mb-4">
                Payment pages are automatically created when you add a bank account with UPI ID or QR code.
              </p>
              <Button onClick={() => setShowBankDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Bank Account
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {paymentPages.map((page) => (
              <Card key={page.id} className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{page.company?.name || 'Company'}</CardTitle>
                      <p className="text-emerald-100 text-sm">{page.company?.code}</p>
                    </div>
                    <Badge variant="secondary" className="bg-white/20 text-white">
                      {page.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {/* QR Code Display */}
                  {page.qrCodeUrl && (
                    <div className="mb-4 flex justify-center">
                      <img 
                        src={page.qrCodeUrl} 
                        alt="Payment QR Code" 
                        className="w-40 h-40 object-contain border rounded-lg"
                      />
                    </div>
                  )}
                  
                  {/* UPI ID */}
                  {page.upiId && (
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg text-center">
                      <p className="text-xs text-gray-500 mb-1">UPI ID</p>
                      <p className="font-mono font-medium text-lg">{page.upiId}</p>
                    </div>
                  )}
                  
                  {/* Bank Details */}
                  <div className="space-y-2 text-sm">
                    {page.bankName && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Bank</span>
                        <span className="font-medium">{page.bankName}</span>
                      </div>
                    )}
                    {page.accountNumber && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Account</span>
                        <span className="font-mono">****{page.accountNumber.slice(-4)}</span>
                      </div>
                    )}
                    {page.ifscCode && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">IFSC</span>
                        <span className="font-mono">{page.ifscCode}</span>
                      </div>
                    )}
                  </div>

                  {/* Secondary Payment Role */}
                  {page.secondaryPaymentRole && (
                    <div className="mt-4 p-3 bg-amber-50 rounded-lg">
                      <p className="text-xs text-amber-600 mb-1">Extra EMI Credit Goes To</p>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-amber-600" />
                        <span className="font-medium text-amber-700">{page.secondaryPaymentRole.name}</span>
                        <Badge variant="outline" className="text-xs">{page.secondaryPaymentRole.role}</Badge>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* How it Works */}
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-lg text-blue-700">How Payment Pages Work</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-600 space-y-2">
            <p>• <strong>Company Payment Pages</strong> are automatically created when you add a bank account with UPI ID or QR code.</p>
            <p>• <strong>EMI Payments:</strong> Regular EMIs are paid through the company's default payment page.</p>
            <p>• <strong>Extra EMIs:</strong> For mirror loans, extra EMIs are paid through the secondary payment page.</p>
            <p>• <strong>Credit Routing:</strong> If a secondary role is assigned, extra EMI payments credit to that role's personal credit.</p>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============================================
  // INCOME SECTION
  // ============================================

  const renderIncomeSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Income</h2>
        <Button onClick={() => setShowIncomeDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Record Income
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incomes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                    No income recorded yet
                  </TableCell>
                </TableRow>
              ) : (
                incomes.map((income) => (
                  <TableRow key={income.id}>
                    <TableCell>{formatDateShort(income.date)}</TableCell>
                    <TableCell><Badge variant="default">{income.type}</Badge></TableCell>
                    <TableCell>{income.description}</TableCell>
                    <TableCell>{income.source}</TableCell>
                    <TableCell className="text-right font-medium text-green-600">
                      +{formatCurrency(income.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // EXPENSE SECTION
  // ============================================

  const renderExpenseSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Expenses</h2>
        <Button onClick={() => setShowExpenseDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Record Expense
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Number</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                    No expenses recorded yet
                  </TableCell>
                </TableRow>
              ) : (
                expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{formatDateShort(expense.paymentDate)}</TableCell>
                    <TableCell className="font-mono text-sm">{expense.expenseNumber}</TableCell>
                    <TableCell><Badge variant="secondary">{expense.expenseType}</Badge></TableCell>
                    <TableCell>{expense.description}</TableCell>
                    <TableCell>{expense.paymentMode}</TableCell>
                    <TableCell className="text-right font-medium text-red-600">
                      -{formatCurrency(expense.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // LOAN PORTFOLIO
  // ============================================

  const renderLoanPortfolio = () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Loan Portfolio</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500">Total Loans</p>
            <p className="text-2xl font-bold">{activeLoans.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500">Total Disbursed</p>
            <p className="text-2xl font-bold text-blue-600">
              {formatCurrency(activeLoans.reduce((s, l) => s + (l.disbursedAmount || 0), 0))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500">Total Outstanding</p>
            <p className="text-2xl font-bold text-orange-600">{formatCurrency(stats.totalOutstanding)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <ScrollArea className="h-96">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan No.</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Interest</TableHead>
                  <TableHead className="text-right">EMI</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeLoans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                      No active loans
                    </TableCell>
                  </TableRow>
                ) : (
                  activeLoans.map((loan) => {
                    const outstanding = loan.emiSchedules.reduce((s, e) => s + (e.totalAmount - e.paidAmount), 0);
                    return (
                      <TableRow key={loan.id}>
                        <TableCell className="font-mono">{loan.applicationNo}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{loan.customer?.name || 'N/A'}</p>
                            <p className="text-xs text-gray-500">{loan.customer?.phone}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(loan.disbursedAmount || 0)}</TableCell>
                        <TableCell className="text-right">{loan.interestRate}%</TableCell>
                        <TableCell className="text-right">{formatCurrency(loan.emiAmount)}</TableCell>
                        <TableCell className="text-right font-medium text-orange-600">
                          {formatCurrency(outstanding)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={loan.status === 'ACTIVE' ? 'default' : 'secondary'}>
                            {loan.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // AUDIT TRAIL
  // ============================================

  const renderAuditTrail = () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Audit Trail</h2>

      <Card>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500 py-8">
                      No audit records found
                    </TableCell>
                  </TableRow>
                ) : (
                  auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">
                        {format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm:ss')}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          log.action === 'CREATE' ? 'default' :
                          log.action === 'UPDATE' ? 'secondary' :
                          log.action === 'DELETE' ? 'destructive' : 'outline'
                        }>
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell>{log.module}</TableCell>
                      <TableCell>{log.description}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================
  // DAY BOOK / CASH BOOK
  // ============================================

  const renderDayBook = () => {
    const today = new Date();
    const todayTransactions = bankTransactions.filter(t => 
      format(new Date(t.transactionDate), 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')
    );
    
    const totalCredits = todayTransactions
      .filter(t => t.transactionType === 'CREDIT')
      .reduce((s, t) => s + t.amount, 0);
    
    const totalDebits = todayTransactions
      .filter(t => t.transactionType === 'DEBIT')
      .reduce((s, t) => s + t.amount, 0);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Day Book / Cash Book</h2>
          <div className="flex items-center gap-4">
            <Input
              type="date"
              value={format(today, 'yyyy-MM-dd')}
              className="w-40"
              readOnly
            />
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Opening Balance</p>
              <p className="text-xl font-bold">
                {formatCurrency(bankAccounts.reduce((s, b) => s + b.currentBalance, 0) - totalCredits + totalDebits)}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-green-50">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Total Receipts</p>
              <p className="text-xl font-bold text-green-600">+{formatCurrency(totalCredits)}</p>
            </CardContent>
          </Card>
          <Card className="bg-red-50">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Total Payments</p>
              <p className="text-xl font-bold text-red-600">-{formatCurrency(totalDebits)}</p>
            </CardContent>
          </Card>
          <Card className="bg-blue-50">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Closing Balance</p>
              <p className="text-xl font-bold text-blue-600">
                {formatCurrency(bankAccounts.reduce((s, b) => s + b.currentBalance, 0))}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Today's Transactions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Receipt</TableHead>
                  <TableHead className="text-right">Payment</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todayTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                      No transactions today
                    </TableCell>
                  </TableRow>
                ) : (
                  todayTransactions.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell className="font-mono">
                        {format(new Date(txn.transactionDate), 'HH:mm')}
                      </TableCell>
                      <TableCell>{txn.description}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{txn.referenceType}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-green-600 font-medium">
                        {txn.transactionType === 'CREDIT' ? formatCurrency(txn.amount) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-red-600 font-medium">
                        {txn.transactionType === 'DEBIT' ? formatCurrency(txn.amount) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(txn.balanceAfter)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============================================
  // MAIN RENDER
  // ============================================

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: Calculator },
    { id: 'balance-sheet', label: 'Balance Sheet', icon: FileSpreadsheet },
    { id: 'profit-loss', label: 'Profit & Loss', icon: TrendingUp },
    { id: 'cash-flow', label: 'Cash Flow', icon: DollarSign },
    { id: 'bank', label: 'Bank', icon: Landmark },
    { id: 'payment-pages', label: 'Payment Pages', icon: QrCode },
    { id: 'income', label: 'Income', icon: ArrowUpRight },
    { id: 'expense', label: 'Expense', icon: ArrowDownRight },
    { id: 'loan-portfolio', label: 'Loan Portfolio', icon: CreditCard },
    { id: 'day-book', label: 'Day Book', icon: BookOpen },
    { id: 'audit-trail', label: 'Audit Trail', icon: Clock },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-2.5">
          <div className="flex items-center justify-between">
            {/* Left Section - Logo & Title */}
            <div className="flex items-center gap-3">
              {settings.companyLogo ? (
                <img src={settings.companyLogo} alt={settings.companyName || 'Company'} className="h-9 w-auto object-contain" />
              ) : (
                <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
                  <Calculator className="h-5 w-5" />
                </div>
              )}
              <div>
                <h1 className="text-base font-bold leading-tight">{settings.companyName || 'Accountant Portal'}</h1>
                <p className="text-[10px] text-emerald-100">Gov of India Compliance</p>
              </div>
            </div>
            
            {/* Right Section */}
            <div className="flex items-center gap-2">
              {/* Company Selector */}
              <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                <SelectTrigger className="w-36 h-8 bg-white/10 border-white/20 text-white text-sm">
                  <SelectValue placeholder="Select Company" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      <span className="truncate text-sm">{company.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Scan Button */}
              <Button 
                variant="outline" 
                size="sm"
                className="h-8 bg-white/10 border-white/20 text-white hover:bg-white/20"
                onClick={() => setShowScanDialog(true)}
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Scan
              </Button>

              {/* Refresh Button */}
              <Button 
                variant="outline" 
                size="sm"
                className="h-8 w-8 p-0 bg-white/10 border-white/20 text-white hover:bg-white/20"
                onClick={fetchAllData}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 p-0">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={user?.profilePicture} alt={user?.name || 'User'} />
                      <AvatarFallback className="text-xs bg-emerald-500 text-white">
                        {getInitials(user?.name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{user?.name || 'User'}</p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveSection('profile')}>
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={async () => {
                      await signOut();
                    }}
                    className="text-red-600 focus:text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-56 bg-white border-r min-h-[calc(100vh-64px)] sticky top-16">
          <nav className="p-2 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                    isActive 
                      ? 'bg-emerald-50 text-emerald-700 font-medium' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                  <span className="text-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center h-64"
              >
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
              </motion.div>
            ) : (
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {renderSection()}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Dialogs */}

      {/* Add Bank Dialog */}
      <Dialog open={showBankDialog} onOpenChange={setShowBankDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Bank Account</DialogTitle>
            <DialogDescription>Add a bank account for {selectedCompany?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Bank Name *</Label>
              <Input 
                value={bankForm.bankName} 
                onChange={(e) => setBankForm(prev => ({ ...prev, bankName: e.target.value }))}
                placeholder="State Bank of India"
              />
            </div>
            <div>
              <Label>Account Number *</Label>
              <Input 
                value={bankForm.accountNumber} 
                onChange={(e) => setBankForm(prev => ({ ...prev, accountNumber: e.target.value }))}
                placeholder="1234567890"
              />
            </div>
            <div>
              <Label>Account Name</Label>
              <Input 
                value={bankForm.accountName} 
                onChange={(e) => setBankForm(prev => ({ ...prev, accountName: e.target.value }))}
                placeholder="Company Name"
              />
            </div>
            <div>
              <Label>IFSC Code</Label>
              <Input 
                value={bankForm.ifscCode} 
                onChange={(e) => setBankForm(prev => ({ ...prev, ifscCode: e.target.value }))}
                placeholder="SBIN0001234"
              />
            </div>
            <div>
              <Label>UPI ID</Label>
              <Input 
                value={bankForm.upiId} 
                onChange={(e) => setBankForm(prev => ({ ...prev, upiId: e.target.value }))}
                placeholder="company@upi"
              />
            </div>
            <div>
              <Label>Opening Balance</Label>
              <Input 
                type="number"
                value={bankForm.openingBalance} 
                onChange={(e) => setBankForm(prev => ({ ...prev, openingBalance: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={bankForm.isDefault}
                onChange={(e) => setBankForm(prev => ({ ...prev, isDefault: e.target.checked }))}
                className="rounded"
              />
              <Label htmlFor="isDefault">Set as default bank account</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBankDialog(false)}>Cancel</Button>
            <Button onClick={handleAddBankAccount}>Add Bank Account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Expense Dialog */}
      <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Expense</DialogTitle>
            <DialogDescription>Record an expense for {selectedCompany?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Expense Type</Label>
              <Select 
                value={expenseForm.expenseType} 
                onValueChange={(val) => setExpenseForm(prev => ({ ...prev, expenseType: val }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SALARY">Salary</SelectItem>
                  <SelectItem value="OFFICE_RENT">Office Rent</SelectItem>
                  <SelectItem value="UTILITIES">Utilities</SelectItem>
                  <SelectItem value="MARKETING">Marketing</SelectItem>
                  <SelectItem value="TRAVEL">Travel</SelectItem>
                  <SelectItem value="OFFICE_SUPPLIES">Office Supplies</SelectItem>
                  <SelectItem value="BANK_CHARGES">Bank Charges</SelectItem>
                  <SelectItem value="MISCELLANEOUS">Miscellaneous</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description *</Label>
              <Textarea 
                value={expenseForm.description} 
                onChange={(e) => setExpenseForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter expense description"
              />
            </div>
            <div>
              <Label>Amount (₹) *</Label>
              <Input 
                type="number"
                value={expenseForm.amount} 
                onChange={(e) => setExpenseForm(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>
            <div>
              <Label>Payment Mode</Label>
              <Select 
                value={expenseForm.paymentMode} 
                onValueChange={(val) => setExpenseForm(prev => ({ ...prev, paymentMode: val }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Payment Date</Label>
              <Input 
                type="date"
                value={expenseForm.paymentDate} 
                onChange={(e) => setExpenseForm(prev => ({ ...prev, paymentDate: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExpenseDialog(false)}>Cancel</Button>
            <Button onClick={handleAddExpense}>Record Expense</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scan Dialog */}
      <Dialog open={showScanDialog} onOpenChange={setShowScanDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Scan Past Transactions</DialogTitle>
            <DialogDescription>
              This will scan all past loan transactions and create bank transaction records for them.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              This will scan all disbursed loans and EMI payments for {selectedCompany?.name} and create the corresponding bank transactions.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScanDialog(false)}>Cancel</Button>
            <Button onClick={handleScanTransactions} disabled={scanning}>
              {scanning && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {scanning ? 'Scanning...' : 'Start Scan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Bank Account Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Delete Bank Account
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800 mb-2">
                You are about to permanently delete:
              </p>
              <div className="bg-white rounded p-3 mb-3">
                <p className="font-semibold">{bankToDelete?.bankName}</p>
                <p className="text-sm text-gray-500">Account: ****{bankToDelete?.accountNumber?.slice(-4)}</p>
                <p className="text-sm text-gray-500">Balance: {formatCurrency(bankToDelete?.currentBalance || 0)}</p>
              </div>
              <p className="text-sm text-red-700">
                ⚠️ This will also permanently delete all transactions associated with this bank account.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteBankAccount} 
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
