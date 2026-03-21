# StellarYield — Multi-Pool Liquidity Vault Protocol on Soroban

A vault-based AMM protocol on Stellar's Soroban smart contract platform. Users deposit into strategic liquidity pools, earn LP tokens, and a strategy vault auto-allocates across pools. A native reward token ($YIELD) incentivizes depositors.

![Soroban](https://img.shields.io/badge/Soroban-Smart%20Contracts-blue)
![Rust](https://img.shields.io/badge/Rust-1.77+-orange)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Tests](https://img.shields.io/badge/Tests-18%20Passing-brightgreen)
![CI](https://github.com/priaaa29/stellaryield/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🔗 Links

| Resource | Link |
|----------|------|
| **Live Demo** | [https://stellar-yield-29.vercel.app](https://stellar-yield-29.vercel.app) |
| **Demo Video (1 min)** | [Watch on Google Drive](https://drive.google.com/file/d/1_oLwf9ZptDwX04_r9jURiViWWSaZeFom/view?usp=drive_link) |
| **GitHub Repo** | [https://github.com/priaaa29/stellaryield](https://github.com/priaaa29/stellaryield) |

---

## 📸 Test Results

18 tests passing across 5 contracts:

![Test Results](./frontend/docs/test-reults.png)

```
running 18 tests

# LiquidityPool (5)
test liquidity_pool::test::test_pool_initialization ... ok
test liquidity_pool::test::test_deposit_mints_lp_shares ... ok
test liquidity_pool::test::test_swap_with_fee ... ok
test liquidity_pool::test::test_withdraw_proportional ... ok
test liquidity_pool::test::test_swap_slippage_protection ... ok

# PoolFactory (4)
test pool_factory::test::test_factory_creates_pool ... ok
test pool_factory::test::test_factory_registry ... ok
test pool_factory::test::test_factory_prevents_duplicate_pairs ... ok
test pool_factory::test::test_factory_multiple_pools ... ok

# StrategyVault (5)
test strategy_vault::test::test_vault_deposit_splits_allocation ... ok
test strategy_vault::test::test_vault_inter_contract_calls ... ok
test strategy_vault::test::test_vault_yield_distribution ... ok
test strategy_vault::test::test_vault_withdraw ... ok
test strategy_vault::test::test_vault_allocation_config ... ok

# YieldToken (4)
test yield_token::test::test_yield_mint_by_authorized_minter ... ok
test yield_token::test::test_yield_max_supply_cap ... ok
test yield_token::test::test_yield_sep41_compliance ... ok
test yield_token::test::test_yield_unauthorized_mint_fails ... ok

test result: ok. 18 passed; 0 failed; 0 ignored
```

---

## 🏗️ Architecture

```
┌───────────────────────────────────────────────────┐
│              User Wallet (Freighter)              │
└────────────────────┬──────────────────────────────┘
                     │
┌────────────────────▼──────────────────────────────┐
│              Next.js Frontend                     │
│  ┌──────────┬──────────┬──────────┬─────────────┐ │
│  │Multi-pool│  Vault   │  Swap /  │  $YIELD     │ │
│  │Dashboard │ Deposit  │   LP     │  Claim      │ │
│  └──────────┴──────────┴──────────┴─────────────┘ │
│   React Query · Tailwind · Event Streaming        │
└────────────────────┬──────────────────────────────┘
                     │
┌────────────────────▼──────────────────────────────┐
│            Soroban RPC (Testnet)                  │
└────────────────────┬──────────────────────────────┘
                     │
┌────────────────────▼──────────────────────────────┐
│          Soroban Smart Contracts (Rust)           │
│                                                   │
│  ┌─────────────────────────────────────────────┐  │
│  │            StrategyVault                    │  │
│  │   Single-asset deposit → auto-allocation    │  │
│  │   60/40 split across pools + $YIELD mint    │  │
│  └──────┬───────────────────────────┬──────────┘  │
│         │                           │             │
│  ┌──────▼──────────┐   ┌───────────▼──────────┐  │
│  │  PoolFactory    │   │  YieldToken ($YIELD)  │  │
│  │  Deploy + track │   │  SEP-41 reward token  │  │
│  │  all pools      │   │  Mint to depositors   │  │
│  └──────┬──────────┘   └──────────────────────┘  │
│         │                                         │
│  ┌──────▼──────────┐   ┌──────────────────────┐  │
│  │ LiquidityPool   │   │  LPToken (SEP-41)    │  │
│  │ x * y = k AMM   │◄──┤  Mint/burn per pool  │  │
│  │ Per token pair   │   │                      │  │
│  └─────────────────┘   └──────────────────────┘  │
└───────────────────────────────────────────────────┘
```

### Inter-Contract Call Chain

```
User → StrategyVault.deposit(1000 USDC)
         │
         ├→ PoolFactory.get_pool(USDC, XLM) → pool address
         │    └→ LiquidityPool_A.deposit(600 USDC)
         │
         ├→ PoolFactory.get_pool(USDC, BTC) → pool address
         │    └→ LiquidityPool_B.deposit(400 USDC)
         │
         └→ YieldToken.mint(user, reward_amount)
```

---

## 📋 Deployed Contracts (Soroban Testnet)

| Contract | Address |
|----------|---------|
| **PoolFactory** | `CA6SFZF57U66VEWVXFZBSEULMPTPA5PCAX7ETCKGROOWSRB2VBSQEMSY` |
| **StrategyVault** | `CCFTQBHS7PHZREFVQ73AHEJ2N4RVJMECOBBS5CA5GSIT54QSU2MU6WMW` |
| **YieldToken ($YIELD)** | `CAWORQREDCSB6KY3XUEOPXZ5X73455XE6M26BARWOJ4ITDZC462VJF43` |
| **LiquidityPool** | `CDTCXEBBGHFPEN3S2NBHZZ2VJW4NASKERLGFSGM47NLQLXCTRYFEDLOC` |
| **LP Token** | `CCCCGE7RE2IEQ6CRVHCCENWPWKVG4U6NFCTANMLVVWWH2MJYGJOUUM5M` |
| **Token A (USDC)** | `CBVQFR5YF5KNM26JVOYIEGPC6NN3VPS2M7QS7GM2PBJ7G32DXEEKFA2V` |
| **Token B (XLM)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |

---

## ✨ Features

### Level 3 — Core AMM
- **Constant Product AMM** — `x * y = k` swap formula with 0.3% fee
- **LP Token (SEP-41)** — Minted on deposit, burned on withdraw
- **Deposit & Withdraw** — Add/remove liquidity with token pairs
- **Swap with Slippage Protection** — Real-time quotes, price impact, configurable tolerance
- **Live Pool Dashboard** — TVL, reserves, price ratio, your share (auto-refreshing)
- **Freighter Wallet Integration** — Connect, sign, auto-reconnect

### Level 4 — Multi-Pool Vault + $YIELD
- **PoolFactory** — Deploy new liquidity pools for any token pair, on-chain registry
- **StrategyVault** — Single-asset deposit with configurable allocation (60/40 split across pools)
- **Inter-Contract Calls** — 4-contract deep call chain: Vault → Factory → Pool → YieldToken
- **$YIELD Reward Token** — SEP-41 token minted to vault depositors proportional to their share
- **Multi-Pool Dashboard** — View all factory-deployed pools with TVL and stats
- **Real-Time Event Streaming** — Live Soroban event polling for deposits, swaps, withdrawals
- **$YIELD Claim Interface** — View pending rewards, claim with one click
- **Mobile Responsive** — Full functionality at all Tailwind breakpoints
- **CI/CD Pipeline** — GitHub Actions: `cargo test` + `next build` + auto-deploy to Vercel

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Rust, `soroban-sdk 21.7.1`, `soroban-token-sdk 21.7.1` |
| Frontend | Next.js 14, TypeScript, Tailwind CSS 3 |
| Blockchain SDK | `@stellar/stellar-sdk`, `@stellar/freighter-api` |
| State Management | `@tanstack/react-query` (caching, polling, invalidation) |
| Event Streaming | Soroban RPC `getEvents` polling |
| CI/CD | GitHub Actions → Vercel auto-deploy |
| Deployment | Soroban Testnet (contracts), Vercel (frontend) |
| Testing | `soroban-sdk::testutils`, `#[test]` (18 tests) |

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
rustup target add wasm32-unknown-unknown
cargo build --release --target wasm32-unknown-unknown
```

### 3. Run tests

```bash
cargo test
```

Expected: 18 tests passing across 5 contracts.

### 4. Deploy all contracts

```bash
chmod +x scripts/deploy-all.sh
# Edit the script: fill in your secret key and public key
./scripts/deploy-all.sh
```

### 5. Run frontend locally

```bash
cd frontend
npm install
cp .env.local.example .env.local  # Edit with contract addresses
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Connect wallet

1. Install [Freighter](https://www.freighter.app/)
2. Switch to **Testnet** in Freighter settings
3. Fund via [Stellar Friendbot](https://friendbot.stellar.org)
4. Click **Connect Freighter**

---

## 📁 Project Structure

```
stellaryield/
├── Cargo.toml                          # Workspace (5 contracts)
├── contracts/
│   ├── liquidity-pool/src/
│   │   ├── lib.rs                      # x*y=k AMM
│   │   └── test.rs                     # 5 tests
│   ├── lp-token/src/
│   │   └── lib.rs                      # SEP-41 LP token
│   ├── pool-factory/src/
│   │   ├── lib.rs                      # Deploy + register pools
│   │   └── test.rs                     # 4 tests
│   ├── strategy-vault/src/
│   │   ├── lib.rs                      # Single-asset vault + allocation
│   │   └── test.rs                     # 5 tests
│   └── yield-token/src/
│       ├── lib.rs                      # $YIELD reward token
│       └── test.rs                     # 4 tests
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx                # Multi-pool overview
│       │   ├── vault/page.tsx          # Vault deposit/withdraw/$YIELD
│       │   └── pool/[id]/page.tsx      # Individual pool detail
│       ├── components/
│       │   ├── ConnectWallet.tsx
│       │   ├── PoolDashboard.tsx
│       │   ├── MultiPoolDashboard.tsx
│       │   ├── DepositForm.tsx
│       │   ├── WithdrawForm.tsx
│       │   ├── SwapForm.tsx
│       │   ├── VaultDeposit.tsx
│       │   ├── VaultWithdraw.tsx
│       │   ├── YieldClaimCard.tsx
│       │   ├── EventStream.tsx
│       │   ├── PoolCard.tsx
│       │   ├── AllocationBar.tsx
│       │   └── TransactionStatus.tsx
│       ├── hooks/
│       │   ├── useWallet.ts
│       │   ├── usePoolState.ts
│       │   ├── useContractCall.ts
│       │   ├── useAllPools.ts
│       │   ├── useVaultState.ts
│       │   ├── useYieldBalance.ts
│       │   └── useEventStream.ts
│       └── lib/
│           ├── stellar.ts
│           ├── contracts.ts
│           ├── constants.ts
│           └── events.ts
├── .github/workflows/
│   └── ci.yml                          # cargo test + next build + deploy
├── scripts/
│   └── deploy-all.sh
├── docs/
│   ├── test-results.png
│   └── mobile-screenshot.png
└── README.md
```

---

## 🔧 How It Works

### AMM Formula

The pool uses the constant product formula `x × y = k`. When a user swaps, the output is calculated as: `out = reserve_out × in_after_fee / (reserve_in + in_after_fee)`. A 0.3% fee (30 bps) is deducted from every swap and stays in the pool, benefiting LP holders.

### Strategy Vault

Users deposit a single asset (USDC). The vault splits it across multiple pools using a configurable allocation vector (e.g., 60% USDC/XLM, 40% USDC/BTC). The vault calls the PoolFactory to resolve pool addresses, deposits into each pool, and mints $YIELD rewards proportional to the user's share.

### $YIELD Tokenomics

- Minted per-ledger to vault depositors proportional to their share
- Supply cap: 1,000,000,000 YIELD
- Only the StrategyVault contract can mint
- Claimable anytime via the vault

### LP Share Calculation

- First deposit: `shares = √(amount_A × amount_B)` (geometric mean)
- Subsequent deposits: `shares = min(amtA × total / resA, amtB × total / resB)`

---

## 📝 Contract Interfaces

### PoolFactory

| Function | Description |
|----------|-------------|
| `create_pool(token_a, token_b, fee_bps) → address` | Deploy a new pool |
| `get_pool(token_a, token_b) → address` | Lookup pool by pair |
| `get_all_pools() → Vec<PoolInfo>` | List all registered pools |
| `get_pool_count() → u32` | Total pools created |

### StrategyVault

| Function | Description |
|----------|-------------|
| `deposit(user, amount) → shares` | Deposit + auto-allocate + mint $YIELD |
| `withdraw(user, amount) → tokens` | Withdraw from all pools proportionally |
| `claim_yield(user) → yield_amount` | Claim pending $YIELD rewards |
| `set_allocation(allocations)` | Configure pool allocation weights |
| `get_pending_yield(user) → amount` | View unclaimed rewards |

### YieldToken ($YIELD)

| Function | Description |
|----------|-------------|
| `mint(to, amount)` | Mint (vault only) |
| `transfer(from, to, amount)` | Standard SEP-41 transfer |
| `balance(address) → amount` | Check balance |
| `get_max_supply() → amount` | Supply cap |

### LiquidityPool

| Function | Description |
|----------|-------------|
| `deposit(depositor, amount_a, amount_b) → shares` | Add liquidity |
| `withdraw(withdrawer, shares) → (amount_a, amount_b)` | Remove liquidity |
| `swap(user, sell_a, amount_in, min_out) → amount_out` | Execute swap |
| `get_reserves() → (reserve_a, reserve_b)` | View reserves |
| `quote_swap(sell_a, amount_in) → amount_out` | Preview swap |

---

## 🧪 Test Coverage (18 tests)

| Contract | Tests | What's Covered |
|----------|-------|---------------|
| LiquidityPool | 5 | Init, deposit, swap+fee, withdraw, slippage |
| PoolFactory | 4 | Create pool, registry, duplicate prevention, multiple pools |
| StrategyVault | 5 | Allocation split, inter-contract calls, yield distribution, withdraw, config |
| YieldToken | 4 | Authorized mint, supply cap, SEP-41 compliance, unauthorized reject |

---

## 🔄 CI/CD

GitHub Actions runs on every push to `main`:

1. **Build contracts** — `cargo build --release --target wasm32-unknown-unknown`
2. **Run tests** — `cargo test --verbose` (18 tests)
3. **Lint frontend** — `npm run lint`
4. **Build frontend** — `npm run build`
5. **Deploy** — Auto-deploy to Vercel on success

---

## 📱 Mobile Responsive

Tested at all Tailwind breakpoints (sm/md/lg):

![Mobile Screenshot](./frontend/docs/mobile-screenshot.PNG)

---

## 👤 Author

**priaaa29** — [GitHub](https://github.com/priaaa29)

---

## 📄 License

This project is licensed under the MIT License.
