# StellarYield — Multi-Pool Liquidity Vault Protocol on Soroban

A constant-product AMM (Automated Market Maker) and LP vault built on Stellar's Soroban smart contract platform. Users deposit token pairs into liquidity pools, receive LP tokens representing their share, and earn fees from every swap.

![Soroban](https://img.shields.io/badge/Soroban-Smart%20Contracts-blue)
![Rust](https://img.shields.io/badge/Rust-1.77+-orange)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Tests](https://img.shields.io/badge/Tests-5%20Passing-brightgreen)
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

5 tests passing:

![Test Results](./frontend/docs/test-screenshot.png)

```
running 7 tests
test test::test_pool_initialization ... ok
test test::test_deposit_mints_lp_shares ... ok
test test::test_swap_with_fee ... ok
test test::test_withdraw_proportional ... ok
test test::test_swap_slippage_protection ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────┐
│            User Wallet (Freighter)           │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│           Next.js Frontend                   │
│  ┌─────────────┬────────────┬──────────────┐ │
│  │  Deposit /  │   Pool     │    Swap      │ │
│  │  Withdraw   │  Dashboard │  Interface   │ │
│  └─────────────┴────────────┴──────────────┘ │
│       React Query Caching · Tailwind CSS     │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│          Soroban RPC (Testnet)               │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│        Soroban Smart Contracts (Rust)        │
│  ┌────────────────────┐  ┌─────────────────┐ │
│  │  LiquidityPool     │  │  LPToken        │ │
│  │  ─────────────     │  │  ────────       │ │
│  │  x * y = k AMM     │◄─┤  SEP-41 Token   │ │
│  │  deposit/withdraw  │  │  mint/burn      │ │
│  │  swap with fees    │  │  transfer       │ │
│  └────────────────────┘  └─────────────────┘ │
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

---

## ✨ Features

- **Constant Product AMM** — `x * y = k` swap formula with configurable fee (default 0.3%)
- **LP Token (SEP-41)** — Fungible token minted on deposit, burned on withdraw, representing pool share
- **Deposit & Withdraw** — Add liquidity with token pairs, remove by burning LP tokens
- **Swap with Slippage Protection** — Real-time quotes, price impact display, configurable slippage tolerance
- **Live Pool Dashboard** — TVL, reserves, price ratio, your share percentage, auto-refreshing every 10s
- **Freighter Wallet Integration** — Connect, sign transactions, auto-reconnect on page reload
- **Transaction Feedback** — Step-by-step status: signing → submitting → confirming → success/error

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

```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

This deploys both contracts and prints the contract addresses. Copy them into `frontend/.env.local`.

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
├── Cargo.toml                        # Workspace root
├── contracts/
│   ├── liquidity-pool/
│   │   ├── Cargo.toml
│   │   └── src/
│   │       ├── lib.rs                # LiquidityPool AMM contract
│   │       └── test.rs               # 5 integration tests
│   └── lp-token/
│       ├── Cargo.toml
│       └── src/
│           └── lib.rs                # SEP-41 LP token contract
├── frontend/
│   ├── package.json
│   ├── src/
│   │   ├── app/                      # Next.js pages + layout
│   │   ├── components/               # UI components
│   │   │   ├── ConnectWallet.tsx
│   │   │   ├── PoolDashboard.tsx
│   │   │   ├── DepositForm.tsx
│   │   │   ├── WithdrawForm.tsx
│   │   │   ├── SwapForm.tsx
│   │   │   └── TransactionStatus.tsx
│   │   ├── hooks/                    # React hooks
│   │   │   ├── useWallet.ts
│   │   │   ├── usePoolState.ts
│   │   │   └── useContractCall.ts
│   │   └── lib/                      # Soroban integration
│   │       ├── stellar.ts
│   │       ├── contracts.ts
│   │       └── constants.ts
├── scripts/
│   ├── deploy.sh                     # Contract deployment
│   └── setup-tokens.sh               # Test token setup
├── docs/
│   └── test-results.png              # Test output screenshot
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