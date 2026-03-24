import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface BalanceSheetItem {
  accountCode: string;
  accountName: string;
  amount: number;
}

// GET - Balance sheet for a company
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('companyId');
    const asOfDate = searchParams.get('asOfDate');

    if (!companyId) {
      return NextResponse.json({ error: 'Company ID is required' }, { status: 400 });
    }

    // Get bank balance
    const bankAccounts = await db.bankAccount.findMany({
      where: { companyId, isActive: true },
      select: { currentBalance: true }
    });
    const totalBankBalance = bankAccounts.reduce((sum, b) => sum + b.currentBalance, 0);

    // Get loan portfolio (assets - receivables) - calculate from EMI schedules
    const activeLoans = await db.loanApplication.findMany({
      where: { companyId, status: 'ACTIVE' },
      select: { 
        id: true,
        disbursedAmount: true,
        emiSchedules: {
          select: {
            totalAmount: true,
            paidAmount: true
          }
        }
      }
    });
    
    // Calculate outstanding amount from EMI schedules
    const loanReceivable = activeLoans.reduce((sum, loan) => {
      const totalOutstanding = loan.emiSchedules.reduce((emiSum, emi) => {
        return emiSum + (emi.totalAmount - emi.paidAmount);
      }, 0);
      return sum + totalOutstanding;
    }, 0);

    // Get offline loans - calculate from EMI schedules
    const offlineLoans = await db.offlineLoan.findMany({
      where: { companyId, status: 'ACTIVE' },
      select: { 
        loanAmount: true,
        interestRate: true,
        tenure: true,
        emis: {
          select: {
            totalAmount: true,
            paidAmount: true
          }
        }
      }
    });
    
    const offlineReceivable = offlineLoans.reduce((sum, loan) => {
      const totalOutstanding = loan.emis.reduce((emiSum, emi) => {
        return emiSum + (emi.totalAmount - emi.paidAmount);
      }, 0);
      return sum + totalOutstanding;
    }, 0);

    // Get total income
    const bankAccountIds = (await db.bankAccount.findMany({
      where: { companyId },
      select: { id: true }
    })).map(b => b.id);

    const totalCredits = await db.bankTransaction.aggregate({
      where: {
        bankAccountId: { in: bankAccountIds },
        transactionType: 'CREDIT'
      },
      _sum: { amount: true }
    });

    const totalDebits = await db.bankTransaction.aggregate({
      where: {
        bankAccountId: { in: bankAccountIds },
        transactionType: 'DEBIT'
      },
      _sum: { amount: true }
    });

    const totalIncome = totalCredits._sum.amount || 0;
    const totalExpenses = totalDebits._sum.amount || 0;
    const netProfit = totalIncome - totalExpenses;

    // Build balance sheet with proper typing
    const assets: BalanceSheetItem[] = [
      { accountCode: '1000', accountName: 'Cash at Bank', amount: totalBankBalance },
      { accountCode: '1200', accountName: 'Loan Receivables', amount: loanReceivable },
      { accountCode: '1300', accountName: 'Offline Loan Receivables', amount: offlineReceivable }
    ];

    const liabilities: BalanceSheetItem[] = [
      // Add any liabilities here if needed
    ];

    const equity: BalanceSheetItem[] = [
      { accountCode: '3000', accountName: 'Retained Earnings', amount: netProfit }
    ];

    const totalAssets = assets.reduce((sum, a) => sum + a.amount, 0);
    const totalLiabilities = liabilities.reduce((sum, l) => sum + l.amount, 0);
    const totalEquity = equity.reduce((sum, e) => sum + e.amount, 0);

    return NextResponse.json({
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity
    });

  } catch (error) {
    console.error('Balance sheet error:', error);
    return NextResponse.json({ 
      error: 'Failed to get balance sheet',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
