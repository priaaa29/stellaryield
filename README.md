# StellarYield — Multi-Pool Liquidity Vault Protocol on Soroban

A constant-product AMM (Automated Market Maker) and multi-pool strategy vault built on Stellar's Soroban smart contract platform. Users deposit into a StrategyVault that splits funds across multiple pools via a PoolFactory, earn $YIELD rewards, and interact through a real-time Next.js dashboard.

![CI/CD](https://github.com/priaaa29/stellaryield/actions/workflows/ci.yml/badge.svg)
![Soroban](https://img.shields.io/badge/Soroban-Smart%20Contracts-blue)
![Rust](https://img.shields.io/badge/Rust-1.77+-orange)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Tests](https://img.shields.io/badge/Tests-31%20Passing-brightgreen)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🔗 Links

| Resource | Link |
|----------|------|
| **Live Demo** | [https://frontend-eight-sand-22.vercel.app/](https://frontend-eight-sand-22.vercel.app/) |
| **Demo Video (1 min)** | [Watch on Google Drive](https://drive.google.com/file/d/1fknssN__5T2ERVdYzJ88u-yrPvyQXj5O/view?usp=drive_link) |
| **GitHub Repo** | [https://github.com/priaaa29/stellaryield](https://github.com/priaaa29/stellaryield) |

---

## 📸 Test Results

**31 tests passing** across 5 contracts (5 crates):

```
test result: ok. 7 passed; 0 failed  (liquidity-pool)
test result: ok. 0 passed; 0 failed  (lp-token)
test result: ok. 8 passed; 0 failed  (pool-factory)
test result: ok. 8 passed; 0 failed  (yield-token)
test result: ok. 8 passed; 0 failed  (strategy-vault)
```

---

## 🏗️ Architecture

### Inter-Contract Call Chain (Level 4)

```
User → StrategyVault.deposit(1000 USDC)
         │
         ├── PoolFactory.get_pool(USDC, XLM)  ← inter-contract call
         │       └── returns pool_A address
         │
         ├── PoolFactory.get_pool(USDC, BTC)  ← inter-contract call
         │       └── returns pool_B address
         │
         └── YieldToken.mint(user, reward)    ← inter-contract call
```

### System Diagram

```
┌──────────────────────────────────────────────┐
│            User Wallet (Freighter)           │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│           Next.js Frontend                   │
│  ┌──────────┬──────────┬──────────┬────────┐ │
│  │  Vault   │  Multi-  │  Pool    │ Event  │ │
│  │  Deposit │  Pool    │  Detail  │ Stream │ │
│  │  /Claim  │  Dashboard  Page   │        │ │
│  └──────────┴──────────┴──────────┴────────┘ │
│       React Query Caching · Tailwind CSS     │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│          Soroban RPC (Testnet)               │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│        Soroban Smart Contracts (Rust)        │
│  ┌────────────┐  ┌──────────┐  ┌──────────┐ │
│  │PoolFactory │  │Strategy  │  │YieldToken│ │
│  │ ─────────  │  │Vault     │  │ ($YIELD) │ │
│  │ deploys &  │◄─┤ splits   │─►│ minted   │ │
│  │ registers  │  │ deposits │  │ on       │ │
│  │ pools      │  │ across   │  │ deposit  │ │
│  └──────┬─────┘  │ pools    │  └──────────┘ │
│         │        └──────────┘               │
│  ┌──────▼─────┐  ┌──────────┐               │
│  │Liquidity   │  │ LPToken  │               │
│  │Pool (AMM)  │◄─┤ SEP-41   │               │
│  │ x*y=k      │  │ mint/burn│               │
│  └────────────┘  └──────────┘               │
└──────────────────────────────────────────────┘
```

---

## 📋 Deployed Contracts (Soroban Testnet)

| Contract | Address |
|----------|---------|
| **LiquidityPool** | `CDTCXEBBGHFPEN3S2NBHZZ2VJW4NASKERLGFSGM47NLQLXCTRYFEDLOC` |
| **LP Token** | `CCCCGE7RE2IEQ6CRVHCCENWPWKVG4U6NFCTANMLVVWWH2MJYGJOUUM5M` |
| **Token A (USDC)** | `CBVQFR5YF5KNM26JVOYIEGPC6NN3VPS2M7QS7GM2PBJ7G32DXEEKFA2V` |
| **Token B (XLM)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| **PoolFactory** | `CA6SFZF57U66VEWVXFZBSEULMPTPA5PCAX7ETCKGROOWSRB2VBSQEMSY` |
| **StrategyVault** | `CCFTQBHS7PHZREFVQ73AHEJ2N4RVJMECOBBS5CA5GSIT54QSU2MU6WMW` |
| **YieldToken ($YIELD)** | `CAWORQREDCSB6KY3XUEOPXZ5X73455XE6M26BARWOJ4ITDZC462VJF43` |

---

## ✨ Features

### Level 3 (AMM Core)
- **Constant Product AMM** — `x * y = k` swap formula with configurable fee (default 0.3%)
- **LP Token (SEP-41)** — Fungible token minted on deposit, burned on withdraw, representing pool share
- **Deposit & Withdraw** — Add liquidity with token pairs, remove by burning LP tokens
- **Swap with Slippage Protection** — Real-time quotes, price impact display, configurable slippage tolerance

### Level 4 (Multi-Pool Vault)
- **PoolFactory** — Deploys new LiquidityPool + LPToken pairs on-chain, maintains a registry of all pools
- **StrategyVault** — Single-asset deposit split across multiple pools based on configurable weights (e.g. 60/40)
- **YieldToken ($YIELD)** — SEP-41 reward token minted by the vault to depositors; supply-capped at 1B tokens
- **Inter-Contract Call Chain** — Vault → Factory.get_pool → YieldToken.mint (3-contract invocation chain)
- **Multi-Pool Dashboard** — Responsive card grid showing all factory-registered pools with TVL and fee info
- **Vault Page** — Deposit/withdraw with real-time allocation preview, $YIELD claim card
- **Event Stream** — Live Soroban event feed showing recent deposit/swap/withdraw activity
- **CI/CD Pipeline** — GitHub Actions: `cargo test` + `next build` + `eslint` + auto-deploy to Vercel
- **Mobile Responsive** — Tailwind breakpoints (sm/md/lg) across all components

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Rust, `soroban-sdk 21.7.1`, `soroban-token-sdk 21.7.1` |
| Frontend | Next.js 14, TypeScript, Tailwind CSS 3 |
| Blockchain SDK | `@stellar/stellar-sdk`, `@stellar/freighter-api` |
| State Management | `@tanstack/react-query` (caching, polling, invalidation) |
| Deployment | Soroban Testnet (contracts), Vercel (frontend) |
| Testing | `soroban-sdk::testutils`, `#[test]` |

---

## 🚀 Getting Started

### Prerequisites

- Rust (1.77+) with `wasm32-unknown-unknown` target
- [Soroban CLI](https://soroban.stellar.org/docs/getting-started/setup)
- Node.js 18+
- [Freighter Wallet](https://www.freighter.app/) browser extension

### 1. Clone the repo

```bash
git clone https://github.com/priaaa29/stellaryield.git
cd stellaryield
```

### 2. Build contracts

```bash
# Add WASM target if not already added
rustup target add wasm32-unknown-unknown

# Build
soroban contract build
```

### 3. Run tests

```bash
cargo test
```

Expected output: 5 tests passing (pool init, deposit, swap, withdraw, slippage protection).

### 4. Deploy contracts to testnet

**Deploy all 5 contracts at once (Level 4):**
```bash
chmod +x scripts/deploy-all.sh
SOURCE_ACCOUNT=<your-testnet-secret-key> ./scripts/deploy-all.sh
```

This builds all WASMs, deploys PoolFactory, StrategyVault, and YieldToken, creates initial pools, and prints all contract addresses to copy into `frontend/.env.local`.

**Or deploy just the Level 3 contracts:**
```bash
chmod +x scripts/deploy.sh
SOURCE_ACCOUNT=<your-testnet-secret-key> ./scripts/deploy.sh
```

### 5. Run frontend locally

```bash
cd frontend
npm install
cp .env.local.example .env.local  # Edit with your contract addresses
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Connect wallet

1. Install [Freighter](https://www.freighter.app/) browser extension
2. Switch to **Testnet** in Freighter settings
3. Fund your account via [Stellar Friendbot](https://friendbot.stellar.org)
4. Click **Connect Freighter** in the app

---

## 📁 Project Structure

```
stellaryield/
├── Cargo.toml                        # Workspace (5 contracts)
├── .github/workflows/ci.yml          # CI/CD: test + build + deploy
├── contracts/
│   ├── liquidity-pool/               # AMM contract (x*y=k)
│   │   └── src/{lib.rs, test.rs}    # 7 tests
│   ├── lp-token/                     # SEP-41 LP share token
│   │   └── src/lib.rs
│   ├── pool-factory/                 # Deploys pools, registry  [NEW]
│   │   └── src/{lib.rs, test.rs}    # 8 tests
│   ├── strategy-vault/               # Multi-pool deposit vault [NEW]
│   │   └── src/{lib.rs, test.rs}    # 8 tests
│   └── yield-token/                  # $YIELD reward token      [NEW]
│       └── src/{lib.rs, test.rs}    # 8 tests
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx              # Home: pools + vault overview
│   │   │   ├── vault/page.tsx        # Vault deposit/withdraw/claim
│   │   │   └── pool/[id]/page.tsx    # Individual pool detail
│   │   ├── components/
│   │   │   ├── MultiPoolDashboard.tsx  [NEW]
│   │   │   ├── VaultDeposit.tsx        [NEW]
│   │   │   ├── VaultWithdraw.tsx       [NEW]
│   │   │   ├── YieldClaimCard.tsx      [NEW]
│   │   │   ├── EventStream.tsx         [NEW]
│   │   │   ├── PoolCard.tsx            [NEW]
│   │   │   └── AllocationBar.tsx       [NEW]
│   │   ├── hooks/
│   │   │   ├── useAllPools.ts          [NEW]
│   │   │   ├── useVaultState.ts        [NEW]
│   │   │   ├── useYieldBalance.ts      [NEW]
│   │   │   └── useEventStream.ts       [NEW]
│   │   └── lib/
│   │       ├── contracts.ts          # +factory/vault/yield calls
│   │       └── events.ts             # Soroban event polling [NEW]
├── scripts/
│   ├── deploy.sh                     # Level 3 deployment
│   └── deploy-all.sh                 # Level 4: all 5 contracts [NEW]
└── README.md
```

---

## 🔧 How It Works

### AMM Formula

The pool uses the **constant product formula**: `x × y = k`

When a user swaps Token A for Token B:
1. Fee is deducted from input: `amount_after_fee = input × (10000 - 30) / 10000`
2. Output is calculated: `output = reserve_B × amount_after_fee / (reserve_A + amount_after_fee)`
3. The invariant `k` never decreases — fees accumulate in the pool for LP holders

### LP Share Calculation

- **First deposit**: `shares = √(amount_A × amount_B)` (geometric mean)
- **Subsequent deposits**: `shares = min(amount_A × total / reserve_A, amount_B × total / reserve_B)`

### Fee Model

- Trading fee: **30 basis points (0.3%)** per swap
- Fees stay in the pool as additional reserves
- LP holders earn proportional to their share when they withdraw

---

## 📝 Contract Interface

### LiquidityPool

| Function | Description |
|----------|-------------|
| `initialize(admin, token_a, token_b, lp_token, fee_bps)` | Set up the pool |
| `deposit(depositor, amount_a, amount_b) → shares` | Add liquidity |
| `withdraw(withdrawer, shares) → (amount_a, amount_b)` | Remove liquidity |
| `swap(user, sell_a, amount_in, min_out) → amount_out` | Execute a swap |
| `get_reserves() → (reserve_a, reserve_b)` | View reserves |
| `get_price() → price` | View current price |
| `quote_swap(sell_a, amount_in) → amount_out` | Preview swap output |

### LPToken (SEP-41)

| Function | Description |
|----------|-------------|
| `mint(to, amount)` | Mint LP tokens (pool only) |
| `burn(from, amount)` | Burn LP tokens (pool only) |
| `transfer(from, to, amount)` | Transfer tokens |
| `balance(address) → amount` | Check balance |

---

## 🧪 Test Coverage

| Test | What It Verifies |
|------|-----------------|
| `test_pool_initialization` | Pool starts with zero reserves and zero shares |
| `test_deposit_mints_lp_shares` | First deposit uses √(a×b), reserves update, LP tokens minted |
| `test_swap_with_fee` | Output matches quote, fee deducted, k invariant holds |
| `test_withdraw_proportional` | Half shares = half tokens returned, LP burned |
| `test_swap_slippage_protection` | Panics when min_out exceeds possible output |

---

## 👤 Author

**priaaa29** — [GitHub](https://github.com/priaaa29)

---

## 📄 License

This project is licensed under the MIT License.