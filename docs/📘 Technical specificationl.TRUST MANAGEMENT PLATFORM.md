# **📘 TRUST MANAGEMENT PLATFORM ON TON**

## **Engineering Specification & AI Agent Instruction**

**Version: Draft v1.1**

---

# **1\. System Overview**

The system is a **custodial trust management platform on the TON blockchain**.

It allows traders to create investment strategies and manage pooled funds of followers.  
 Followers deposit TON into a strategy wallet.  
 The trader executes trades directly using pooled funds.

There are **no smart contracts controlling fund logic**.  
 All custody and execution logic is implemented in backend services.

Each strategy owns a blockchain wallet.  
 Seed phrases are stored only in backend infrastructure and never exposed to users.

Frontend is a Telegram MiniApp.

Supported trading protocol:

* **StonFi (spot swaps)**

Future:

* StormTrade (perpetuals).

---

# **2\. Logical Architecture**

`User (Telegram MiniApp)`  
        `↓`  
`Frontend (Telegram WebApp)`  
        `↓ REST API`  
`Backend API (Custody + Business Logic)`  
        `↓`  
`Database`  
        `↓`  
`Blockchain Indexer`  
        `↓`  
`TON Blockchain`

---

## **2.1 Frontend Responsibilities**

* UI (Strategies, My Strategies, Profile).

* Wallet connection.

* User-signed transactions for deposits.

* API calls.

* Charts:

  * Token charts via external provider \+ TradingView.

  * ROI charts via backend.

* Swap simulation requests.

* Triggering:

  * Deposits

  * Withdraw

  * Claim

  * Swap execution

Frontend never has access to strategy seed phrases.

---

## **2.2 Backend Responsibilities**

* Custody of strategy wallets.

* Storage of all entities.

* Verification of deposits via indexer.

* Swap execution via StonFi.

* Balance accounting.

* PnL accounting.

* Profit distribution.

* ROI calculation.

* Withdraw and claim execution.

* Referral rewards accounting.

Backend signs all transactions from strategy wallets.

---

## **2.3 Blockchain Indexer**

* Confirms deposits.

* Confirms swaps.

* Parses StonFi events.

* Provides confirmed blockchain state.

Indexer implementation details currently unknown.

---

---

# **3\. Core Domain Entities**

---

## **3.1 Investor**

Represents a platform user.

Fields:

* id

* telegram\_id

* wallet\_address

* is\_trader (boolean)

* referral\_parent\_id (optional)

Rules:

* If is\_trader \= true → cannot invest into other strategies.

* Investor may participate in multiple strategies.

---

## **3.2 Strategy**

Investment pool managed by a trader.

Fields:

* id

* creator\_id (Investor.id)

* wallet\_address

* name

* description

* protocol \= StonFi

* collateral \= TON

* tg\_channel

* created\_at

* status

Derived (calculated):

* AUM

* ROI

* Winrate

* Followers count

* Max drawdown

Rules:

* Strategy cannot be created without initial deposit.

* Each strategy has exactly one custodial wallet.

---

## **3.3 InvestorStrategy**

Join entity between Investor and Strategy.

Fields:

* id

* investor\_id

* strategy\_id

* liquid\_balance (TON)

* locked\_balance (TON in open deals)

* available\_profit (TON)

* share (relative share of liquid pool)

* total\_deposited (sum of all historical deposits)

* total\_withdrawn (sum of all historical withdrawals)

Important:

* **Balance history is NOT stored.**

* Only current balances and cumulative totals exist.

---

## **3.4 Deal**

Represents a single buy entry.

Important:

* Multiple buys of the same token create multiple Deal entities.

* Deals are never merged in database.

* Aggregation happens only on frontend.

Fields:

* id

* strategy\_id

* token\_address

* entry\_price

* initial\_ton\_amount

* remaining\_ton\_amount

* initial\_token\_amount

* remaining\_token\_amount

* realized\_pnl (TON)

* opened\_at

* closed\_at  
* participants (investor\_strategy\_id: share (percentage of invested amount in this deal)) 

---

## **3.5 Payment (Tentative)**

Tracks blockchain transactions.

Existence confirmed but schema to be validated by engineering.

Likely fields:

* tx\_hash

* from\_address

* to\_address

* amount

* token

* kind (initial | deposit | withdraw | claim | referral)

* status

* created\_at

---

---

# **4\. Financial Logic**

---

## **4.1 Deposit**

1. User signs TON transfer in frontend wallet.

2. Frontend sends tx\_hash \+ metadata to backend.

3. Backend validates transaction via indexer.

4. Backend updates InvestorStrategy balances.

Deposit increases:

* liquid\_balance

* total\_deposited

---

## **4.2 Withdraw**

* Triggered from frontend.

* Backend sends TON from strategy wallet to investor wallet.

* Gas fee \= 0.05 TON deducted from withdrawn amount.

If withdraw amount exceeds liquid\_balance:

* User must accept forced closing of open positions.

Withdraw updates:

* liquid\_balance

* total\_withdrawn

---

## **4.3 Claim Profit**

* User can claim only full available\_profit.

* Partial claim is not allowed.

* Gas fee deducted from claimed amount.

* Profit transferred from strategy wallet.

Claim reduces available\_profit.

---

## **4.4 Trading Logic (StonFi)**

### **Buy**

TON → Token  
 Creates a new Deal.

### **Sell**

Token → TON  
 Closes or partially closes one or multiple Deals.

---

## **4.5 Partial Close PnL Algorithm**

Given:

* Deal initial investment \= I

* Remaining tokens closed fraction \= F (0 \< F ≤ 1\)

* Sold TON received \= R

Then:

`ClosedInvestment = I * F`  
`PnL = R - ClosedInvestment`

* realized\_pnl \+= PnL

* remaining\_token\_amount \-= closed\_token\_amount

* remaining\_ton\_amount \-= ClosedInvestment

If PnL \> 0:

* ClosedInvestment is returned to InvestorStrategy.balance **proportionally to each InvestorStrategy share recorded in `deal.participants`.**  
  * That is, if we received **200 TON** from the sale and initially invested **150 TON** into this amount of tokens, then:  
  * `200 - 150 = 50 TON` — this is the **profit**, which is recorded in deal.profit\_or\_loss and `InvestorStrategy.available_profit`  
     (only for those InvestorStrategy that actually invested in the strategy — they are listed in `deal.participants` with their shares), **proportionally to their shares from `deal.participants`.**  
  * The initially invested **150 TON** is returned to the **liquid balance**.  
     The liquid balance is `InvestorStrategy.balance`, meaning we return exactly the same amount that the investor originally invested.  
  * `InvestorStrategy.balance += 150 * investor_share_from_deal.participants`  
  * Example of how shares are stored in `deal.participants`:  
    `"participants": "{\"214\": 460312392, \"217\": 539687608}"` .

* Profit is added to available\_profit (distributed by shares).

If PnL \< 0:

* R is returned to liquid\_balance (loss absorbed).   
  * **Example: If we received 200 TON from the sale and initially invested 250 TON into this amount of tokens, then:**  
  * `200 - 250 = -50 TON` — this is a **loss**, which is recorded in `deal.profit_or_loss`.  
  * The **liquid balance** receives **200 TON** instead.  
     The liquid balance is `InvestorStrategy.balance`, meaning we return the actually received amount.  
  * `InvestorStrategy.balance += 200 * investor_share_from_deal.participants`  
  * Distribution is done **proportionally to each investor’s share from `deal.participants`.**

---

## **4.6 Profit Distribution**

Total realized profit is split:

* 15% → Trader (performance fee).

* 5% → Platform. (**If the trader was referred to the service, the referrer receives 2.5% of the profit, while the platform retains the remaining 2.5%**)

* 80% → Distributed among all DealParticipants proportionally to their shares (including trader).

Distribution happens per closed deal.

Profit is stored in available\_profit.

Principal returns to liquid\_balance.

---

## **4.7 DEX Fees and Gas**

* DEX fees and gas are deducted directly from balances.

* No separate accounting for fees.

---

## **4.8 Price Source**

* Token prices used for AUM and ROI come from **StonFi price data (DEX price)**.

* No external oracle.

---

## **4.9 ROI Calculation**

`ROI = ((CurrentPoolValue / (TotalDeposited - TotalWithdrawn)) - 1) * 100`

Where:

CurrentPoolValue \= 

* Sum of all InvestorStrategy.balance \+  
* Sum of all deal.profit\_or\_loss case profit\_or\_loss \> 0  
* Market value of all open deals  
   (remaining\_token\_amount × current DEX price)

---

---

# **5\. User Flows**

(Flows unchanged — confirmed by product.)

* Strategy list

* Strategy details

* Positions

* Swap simulate

* Swap execute

* Withdraw

* Claim

* My strategies

* Create strategy

* Update strategy

* Profile / Referral

---

---

# **6\. API Contracts**

All endpoints must have:

* Request DTO schema

* Response DTO schema

* Validation rules

* Error codes

Swagger is source of truth.

---

---

# **7\. System Invariants**

### **Financial**

1. Sum of InvestorStrategy shares in a strategy \= 100%.  
2. InvestorStrategy.balance  ≥ 0\.

3. available\_profit ≥ 0\.

4. Claim only full available\_profit.

5. total\_deposited ≥ total\_withdrawn.

---

### **Security**

6. Seed phrases never leave backend.

7. Only backend signs custody transactions.

8. Frontend never controls strategy wallets.

---

### **Business**

9. Trader cannot invest in other strategies.

10. Strategy must have initial deposit.

11. Each deal belongs to exactly one strategy.

---

---

# **8\. Known Limitations**

* No balance history.

* Only StonFi supported.

* Custodial risk exists.

* Indexer details unspecified.

---

---

