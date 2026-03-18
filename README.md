# StellarYield — A Constant-Product AMM and LP Vault on Soroban

A vault-based Automated Market Maker (AMM) built on Soroban, Stellar's smart contract platform. Implements a single-pair constant-product AMM pool (`x * y = k`) with LP tokens, a live dashboard, and a full frontend.

---

## Architecture

```
stellaryield/
├── contracts/
│   ├── liquidity-pool/     # Core AMM contract (x*y=k, deposit/withdraw/swap)
│   └── lp-token/           # SEP-41 fungible LP token contract
├── frontend/               # Next.js 14 app (wallet, dashboard, forms)
└── scripts/                # Testnet deploy + token setup
```

**Contract flow**:
1. Users deposit token A + token B → receive LP shares
2. Swaps rebalance reserves via constant-product formula with 0.3% fee
3. Withdrawals burn LP shares → return proportional reserves

---

## Features

- **AMM Swap** — constant-product formula with configurable fee (default 0.3%)
- **Deposit Liquidity** — geometric mean share minting on first deposit, proportional thereafter
- **Withdraw Liquidity** — burn LP shares to reclaim proportional reserves
- **LP Tokens** — SEP-41 compliant fungible token representing pool shares
- **Live Dashboard** — TVL, reserves, price, user share — auto-refreshes every 10s
- **Real-time Swap Quotes** — debounced quote with price impact indicator
- **Slippage Protection** — configurable slippage tolerance (0.5%, 1%, 3%)
- **Transaction Status** — granular states: signing → submitting → confirming → success/error

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | Rust, `soroban-sdk 21.7.1`, `soroban-token-sdk 21.7.1` |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS 3 |
| Stellar SDK | `@stellar/stellar-sdk ^11.3.0` |
| Wallet | `@stellar/freighter-api ^2.0.0` |
| Data Fetching | `@tanstack/react-query ^5.17.0` |

---

## Prerequisites

- **Rust** with `wasm32-unknown-unknown` target: `rustup target add wasm32-unknown-unknown`
- **soroban-cli**: `cargo install --locked soroban-cli`
- **Node.js** 18+
- **Freighter Wallet** browser extension (for frontend interaction)

---

## Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd stellaryield
```

### 2. Build contracts

```bash
cargo build --release --target wasm32-unknown-unknown
```

### 3. Run tests

```bash
cargo test
```

Expected: 7 tests passing (initialization, deposit, swap, withdraw, slippage, multiple deposits, price update).

### 4. Deploy to testnet

```bash
# Set up test tokens first
export SOURCE_ACCOUNT=S...  # your testnet secret key
./scripts/setup-tokens.sh

# Deploy and initialize contracts
export TOKEN_A_CONTRACT_ID=C...
export TOKEN_B_CONTRACT_ID=C...
./scripts/deploy.sh
```

### 5. Configure frontend

```bash
cd frontend
cp .env.local .env.local.bak  # already exists with placeholders
# Edit .env.local with the contract IDs output by deploy.sh
```

```env
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_POOL_CONTRACT_ID=C...
NEXT_PUBLIC_LP_TOKEN_CONTRACT_ID=C...
NEXT_PUBLIC_TOKEN_A_CONTRACT_ID=C...
NEXT_PUBLIC_TOKEN_B_CONTRACT_ID=C...
NEXT_PUBLIC_TOKEN_A_SYMBOL=USDC
NEXT_PUBLIC_TOKEN_B_SYMBOL=XLM
```

### 6. Run frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:3000
```

---

## Contract Addresses (Testnet)

| Contract | Address | Deploy Tx |
|----------|---------|-----------|
| LiquidityPool | `CDTCXEBBGHFPEN3S2NBHZZ2VJW4NASKERLGFSGM47NLQLXCTRYFEDLOC` | [e8bc2a8b](https://stellar.expert/explorer/testnet/tx/e8bc2a8bba92114615700968bb525acaa1a5ffed82e0d803831a1f7038f1fb04) |
| LPToken (syLP) | `CCCCGE7RE2IEQ6CRVHCCENWPWKVG4U6NFCTANMLVVWWH2MJYGJOUUM5M` | [ad246992](https://stellar.expert/explorer/testnet/tx/ad2469924e2781fce1f8dc8488ea48740503ae26fe9d108815bdb5f599950720) |
| Token A (USDC) | `CBVQFR5YF5KNM26JVOYIEGPC6NN3VPS2M7QS7GM2PBJ7G32DXEEKFA2V` | [97b222c7](https://stellar.expert/explorer/testnet/tx/97b222c7ad4a93a409e99b0a9cdeedb8e2bdf2a937300c14b9d7d8f9aca51c95) |
| Token B (XLM) | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | (pre-existing SAC) |

---

## Testing

```bash
# Run all contract tests
cargo test

# Run a specific test
cargo test test_swap_with_fee -- --nocapture
```

### Test coverage

| Test | Description |
|------|-------------|
| `test_pool_initialization` | Reserves = 0, total shares = 0 after init |
| `test_deposit_mints_lp_shares` | First deposit mints `sqrt(a*b)` shares |
| `test_swap_with_fee` | Output matches quote, k doesn't decrease |
| `test_withdraw_proportional` | Half shares → half reserves |
| `test_swap_slippage_protection` | Panics when min_out unachievable |
| `test_multiple_deposits` | Second depositor gets proportional shares |
| `test_swap_updates_price` | Price changes after large swap |

---

## AMM Math

**Constant product**: `reserve_a × reserve_b = k`

**Swap formula** (selling A for B):
```
amount_in_after_fee = amount_in × (10000 - fee_bps) / 10000
amount_out = reserve_b × amount_in_after_fee / (reserve_a + amount_in_after_fee)
```

**LP share minting**:
- First deposit: `shares = sqrt(amount_a × amount_b)`
- Subsequent: `shares = min(amount_a × total / reserve_a, amount_b × total / reserve_b)`

---

## License

MIT
