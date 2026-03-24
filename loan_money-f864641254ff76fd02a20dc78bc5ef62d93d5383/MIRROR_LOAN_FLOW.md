# Mirror Loan System - Complete Flow Documentation

## Overview

The Mirror Loan System is designed for **Government of India compliance** to handle the difference between what the customer sees and what is actually recorded in the books. This system uses two companies:

- **Company 1 (Operational Company)** - 15% REDUCING interest rate
- **Company 3 (Profit Center)** - 24% FLAT interest rate

---

## How It Works

### 1. Customer Takes a Loan

When a customer applies for a loan, they are shown terms from **Company 3 (24% FLAT)**:
- Higher visible interest rate
- More EMIs to pay
- Customer thinks they're dealing with one company

### 2. Mirror Loan Mapping Created

Behind the scenes, the system creates a **MirrorLoanMapping**:

```
Customer Sees (Company 3 - 24% FLAT):
├── Loan Amount: ₹1,00,000
├── Interest Rate: 24% FLAT
├── Tenure: 10 EMIs
├── EMI Amount: ₹12,400
└── Total Payable: ₹1,24,000

Mirror Loan (Company 1 - 15% REDUCING):
├── Loan Amount: ₹1,00,000
├── Interest Rate: 15% REDUCING
├── Tenure: 9 EMIs
├── EMI Amount: ~₹11,750
└── Total Interest: ~₹15,750
```

### 3. EMI Payment Flow

#### Regular EMIs (EMI #1 to #9)

When customer pays **regular EMIs (1-9)**:

```
Payment Received: ₹12,400
├── Interest Portion: ₹1,500 → Company 1 Bank Account
├── Principal Portion: ₹10,900 → Company 3 Bank Account
└── Mirror EMI marked as paid
```

**Credit Routing:**
- Interest goes to **Company 1** (Mirror Company)
- This is recorded as `MIRROR_INTEREST` transaction

#### Extra EMIs (EMI #10 onwards)

When customer pays **extra EMIs (10+)**:

```
Payment Received: ₹12,400
├── Full Amount: ₹12,400 → Company 3 Bank Account
├── Marked as PROFIT for Company 3
└── Credited to Secondary Payment Role's Personal Credit
```

**Credit Routing:**
- Full EMI amount is **PURE PROFIT** for Company 3
- If `secondaryPaymentRole` is assigned, amount goes to their **Personal Credit**

---

## Payment Pages Architecture

### Company Payment Page

Each company has **one default payment page** with:

```typescript
model CompanyPaymentPage {
  companyId             String   @unique
  upiId                 String?   // UPI ID shown to customer
  qrCodeUrl             String?   // QR Code image
  bankAccountId         String?   // Linked bank account
  secondaryPaymentRoleId String?  // Role who gets extra EMI credit
}
```

### How Payment Pages Are Created

1. **Auto-Creation**: When a bank account is added with UPI ID or QR code
2. **Auto-Update**: When bank account details are modified
3. **Manual Assignment**: Admin can assign a secondary payment role

### Credit Routing Priority

```
EMI Payment Received
├── 1. EMI Payment Setting with secondary page?
│   └── Credit to assigned role's personal credit
│
├── 2. Is Extra EMI + Company Payment Page has secondary role?
│   └── Credit to secondaryPaymentRole's personal credit
│
└── 3. Default
    └── Credit based on payment mode (CASH → Company Credit, else Personal)
```

---

## Example Scenario

### Setup

1. **Company 3** creates bank account:
   - Bank: HDFC Bank
   - UPI ID: company3@hdfc
   - QR Code: Uploaded
   - **Secondary Payment Role: Agent John**

2. Payment Page is **automatically created** for Company 3

### Loan Disbursement

Customer takes loan:
- Amount: ₹5,00,000
- Rate: 24% FLAT
- Tenure: 10 EMIs
- EMI: ₹62,000

Mirror Loan created:
- Rate: 15% REDUCING
- Tenure: 9 EMIs
- **1 Extra EMI = ₹62,000 PROFIT**

### EMI Payments

| EMI # | Customer Pays | Company 1 Gets | Company 3 Gets | Agent John Gets |
|-------|--------------|----------------|----------------|-----------------|
| 1 | ₹62,000 | ₹6,250 (Interest) | ₹55,750 (Principal) | ₹0 |
| 2 | ₹62,000 | ₹5,850 (Interest) | ₹56,150 (Principal) | ₹0 |
| ... | ... | ... | ... | ... |
| 9 | ₹62,000 | ₹850 (Interest) | ₹61,150 (Principal) | ₹0 |
| **10** | **₹62,000** | **₹0** | **₹62,000 (PROFIT)** | **₹62,000 (Personal Credit)** |

### Final Tally

- **Company 1**: ~₹35,000 (Total Mirror Interest)
- **Company 3**: ₹5,00,000 (Principal) + ₹62,000 (Extra EMI Profit)
- **Agent John**: ₹62,000 (Personal Credit from Extra EMI)

---

## Database Schema

### MirrorLoanMapping

```prisma
model MirrorLoanMapping {
  id                    String   @id
  originalLoanId        String   // Loan with Company 3
  mirrorCompanyId       String   // Company 1
  
  mirrorType            String   // COMPANY_1_15_PERCENT
  originalInterestRate  Float    // 24%
  originalInterestType  String   // FLAT
  mirrorInterestRate    Float    // 15%
  mirrorInterestType    String   // REDUCING
  
  originalTenure        Int      // 10 (customer sees)
  mirrorTenure          Int      // 9 (actual calculation)
  extraEMICount         Int      // 1 (originalTenure - mirrorTenure)
  
  mirrorEMIsPaid        Int      // How many mirror EMIs paid
  extraEMIsPaid         Int      // How many extra EMIs paid
  totalProfitReceived   Float    // Actual profit from extra EMIs
}
```

---

## API Endpoints

### EMI Payment

```
POST /api/emi/pay
```

**Request:**
```json
{
  "emiId": "emi_xxx",
  "loanId": "loan_xxx",
  "amount": 62000,
  "paymentMode": "UPI",
  "paidBy": "user_xxx",
  "creditType": "COMPANY",
  "companyId": "company_3"
}
```

**Response:**
```json
{
  "success": true,
  "message": "EMI paid successfully",
  "data": {
    "paymentStatus": "PAID",
    "paidAmount": 62000,
    "creditType": "PERSONAL",
    "creditedTo": "agent_john_id"
  }
}
```

---

## Key Benefits

### For Company 3 (Profit Center)
- Higher interest rate shown to customer
- Extra EMIs = Pure profit
- Interest differential income

### For Company 1 (Operational)
- Steady interest income
- Lower risk exposure
- Operational compliance

### For Agents/Staff
- Personal credit accumulation
- Incentive for bringing customers
- Transparent commission tracking

---

## Compliance Notes

This system ensures:
1. **RBI Compliance**: Proper interest rate disclosure
2. **Tax Compliance**: Accurate income tracking per company
3. **Audit Trail**: All transactions logged with proper references
4. **Transparency**: Customer sees what they pay, backend handles the split

---

## Troubleshooting

### Common Issues

1. **Extra EMI not crediting to agent**
   - Check `secondaryPaymentRole` is assigned in Company Payment Page
   - Verify EMI installment number > mirror tenure

2. **Mirror interest not recording**
   - Check MirrorLoanMapping exists for the loan
   - Verify mirror company has active bank account

3. **Payment page not created**
   - Add bank account with UPI ID or QR code
   - Check bank account is set as default

---

## Future Enhancements

1. Automated mirror loan creation on loan approval
2. Real-time profit calculation dashboard
3. Automated settlement between companies
4. Customer notification on extra EMI benefits
