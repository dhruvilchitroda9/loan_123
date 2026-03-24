# Mirror Loan Disbursement Flow - Complete Documentation

## Overview

When a loan is mirrored between companies, the disbursement flow is handled specially to ensure proper accounting and compliance.

## Scenario

**Loan Approved by Company 3 (24% FLAT Rate)** → **Mirrored to Company 1 (15% REDUCING Rate)**

---

## Disbursement Flow

### Key Principle

**Money is ALWAYS disbursed from the MIRROR COMPANY (Company 1), NOT from the Original Company (Company 3)**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        MIRROR LOAN DISBURSEMENT                         │
└─────────────────────────────────────────────────────────────────────────┘

                    ┌──────────────────┐
                    │   Company 3      │
                    │   (Original)     │
                    │   24% FLAT       │
                    │                  │
                    │  - Owns the Loan │
                    │  - Gets Extra    │
                    │    EMI Profit    │
                    └────────┬─────────┘
                             │
                             │ Mirror Mapping Created
                             │
                             ▼
                    ┌──────────────────┐
                    │   Company 1      │
                    │   (Mirror)       │
                    │   15% REDUCING   │
                    │                  │
                    │  - Disburses     │
                    │    Money         │
                    │  - Gets Mirror   │
                    │    Interest      │
                    └────────┬─────────┘
                             │
                             │ Bank Transfer
                             │
                             ▼
                    ┌──────────────────┐
                    │   Customer       │
                    │   Receives       │
                    │   ₹1,00,000      │
                    └──────────────────┘
```

---

## Implementation Details

### 1. Database Schema (MirrorLoanMapping)

```prisma
model MirrorLoanMapping {
  id                    String   @id @default(cuid())
  originalLoanId        String   // Loan ID
  originalCompanyId     String   // Company 3 - owns loan
  mirrorCompanyId       String   // Company 1 - disburses money
  
  // Interest Configuration
  originalInterestRate  Float    // 24%
  mirrorInterestRate    Float    // 15%
  
  // Disbursement Configuration
  disbursementCompanyId String?  // Always mirror company (Company 1)
  disbursementBankAccountId String? // Bank account used
  
  // Profit Tracking
  totalMirrorInterest   Float    // Interest going to Company 1
  totalExtraEMIProfit   Float    // Extra EMI profit going to Company 3
  
  // Relations
  originalCompany       Company @relation("OriginalCompany")
  mirrorCompany         Company @relation("MirrorCompany")
}
```

### 2. Cashier Dashboard UI

When opening the disbursement dialog:

```typescript
// 1. Fetch loan details
// 2. Check if mirror mapping exists
// 3. If mirror loan:
//    - Fetch bank accounts from MIRROR COMPANY (Company 1)
//    - Show "Mirror Loan Disbursement Info" card
//    - Clearly indicate which company's bank is being used
```

**UI Shows:**
- Original Company (Company 3): Loan Owner
- Mirror Company (Company 1): Disbursement Source
- Bank accounts listed are from **Mirror Company (Company 1)**

### 3. Disbursement Process

1. **Cashier selects loan for disbursement**
2. **System checks for mirror mapping**
3. **If mirror loan:**
   - Bank accounts shown are from **Company 1** (Mirror Company)
   - NOT from Company 3 (Original Company)
4. **Cashier selects bank account from Company 1**
5. **Money is debited from Company 1's bank**
6. **Customer receives the loan amount**

---

## Profit Distribution

### Interest Earnings (Regular EMIs 1-9)

```
Customer pays EMI: ₹12,400

┌─────────────────────────────────────────────────────────┐
│                    EMI BREAKDOWN                         │
├─────────────────────────────────────────────────────────┤
│  Interest: ₹1,500  →  Company 1 (Mirror Company)        │
│  Principal: ₹10,900 → Company 3 (Original Company)      │
└─────────────────────────────────────────────────────────┘
```

### Extra EMI Earnings (EMI #10)

```
Customer pays Extra EMI: ₹12,400

┌─────────────────────────────────────────────────────────┐
│                 EXTRA EMI = PURE PROFIT                  │
├─────────────────────────────────────────────────────────┤
│  Full Amount: ₹12,400 → Company 3 (Original Company)    │
│  This is 100% profit for Company 3!                     │
└─────────────────────────────────────────────────────────┘
```

---

## Example Calculation

### Loan Details
- Principal: ₹1,00,000
- Original Rate: 24% FLAT (Company 3)
- Mirror Rate: 15% REDUCING (Company 1)
- Tenure: 10 EMIs
- EMI Amount: ₹12,400

### Company 1 (Mirror Company)
- Disburses: ₹1,00,000 from their bank
- Receives: ₹15,750 (mirror interest)
- Net position: -₹84,250 (principal) + ₹15,750 (interest) = -₹68,500

### Company 3 (Original Company)
- Owns the loan
- Receives: ₹12,400 (extra EMI profit)
- No money disbursed from their bank
- Pure profit from extra EMI

---

## API Endpoints

### Get Mirror Loan Mappings

```
GET /api/mirror-loan?action=loan-mappings&loanId={loanId}

Response:
{
  "success": true,
  "mappings": [{
    "mirrorCompanyId": "company_1_id",
    "mirrorCompany": { "name": "Company 1" },
    "originalCompanyId": "company_3_id",
    "originalCompany": { "name": "Company 3" },
    "mirrorInterestRate": 15,
    "originalInterestRate": 24
  }]
}
```

### Create Mirror Loan Mapping

```
POST /api/mirror-loan

Body:
{
  "originalLoanId": "loan_id",
  "mirrorCompanyId": "company_1_id",
  "mirrorType": "COMPANY_1_15_PERCENT"
}
```

---

## UI Components

### Mirror Loan Summary Card

Located at: `src/components/loan/MirrorLoanSummaryCard.tsx`

Shows:
- Company flow diagram
- Disbursement flow
- Interest comparison
- Extra EMI profit calculation
- Key points about mirror loan

### Disbursement Dialog Enhancement

When disbursement dialog opens for a mirror loan:

1. **Blue Card**: Shows Original Company (loan owner)
2. **Purple Card**: Shows Mirror Loan Disbursement Info
   - Original Company: Company 3
   - Disbursement Company: Company 1
   - Note explaining the flow
3. **Bank Account Selector**: Shows Company 1's bank accounts

---

## Compliance Notes

1. **RBI Compliance**: Proper disclosure of interest rates to customer
2. **Tax Compliance**: Accurate income tracking per company
3. **Audit Trail**: All transactions logged with proper company references
4. **Transparency**: Customer sees original rate, backend handles mirror

---

## Testing Checklist

- [ ] Create loan with Company 3
- [ ] Create mirror mapping to Company 1
- [ ] Open disbursement dialog
- [ ] Verify bank accounts shown are from Company 1
- [ ] Verify disbursement debits Company 1's bank
- [ ] Verify EMI payment splits correctly
- [ ] Verify extra EMI profit goes to Company 3

---

## Developer Notes

### Important Files

1. `prisma/schema.prisma` - MirrorLoanMapping model
2. `src/app/api/mirror-loan/route.ts` - Mirror loan API
3. `src/app/api/workflow/approve/route.ts` - Disbursement flow
4. `src/components/cashier/CashierDashboard.tsx` - Disbursement UI
5. `src/components/loan/MirrorLoanSummaryCard.tsx` - Summary component

### Key Functions

1. `openDisbursementDialog()` - Fetches bank accounts from mirror company
2. `handleDisburse()` - Processes disbursement from mirror company's bank
3. `createMirrorLoanMapping()` - Creates the mapping with disbursement company

---

## Summary

**When a loan is mirrored:**
1. Money is disbursed from **Mirror Company (Company 1)**
2. Bank accounts shown are from **Company 1**
3. Mirror interest goes to **Company 1**
4. Extra EMI profit goes to **Company 3**
5. The loan stays owned by **Company 3**

This ensures proper accounting separation and compliance with government regulations.
