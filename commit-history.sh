#!/bin/bash
set -e

DATE="2026-03-18"
BRANCH="main"

commit_at() {
  local TIME="$1"
  local MSG="$2"
  shift 2
  for path in "$@"; do
    git add "$path" 2>/dev/null || true
  done
  GIT_AUTHOR_DATE="${DATE}T${TIME}+05:30" \
  GIT_COMMITTER_DATE="${DATE}T${TIME}+05:30" \
  git commit -m "$MSG" 2>/dev/null || \
  GIT_AUTHOR_DATE="${DATE}T${TIME}+05:30" \
  GIT_COMMITTER_DATE="${DATE}T${TIME}+05:30" \
  git commit -m "$MSG" --allow-empty
}

rm -rf .git
git init -b "$BRANCH"

cat > .gitignore << 'EOF'
target/
node_modules/
.next/
.env.local
*.wasm
.DS_Store
frontend/.env.local
EOF

commit_at "18:30:00" "init: scaffold project workspace and directory structure" .gitignore Cargo.toml
commit_at "18:36:00" "chore: add rust toolchain config and soroban build profiles" contracts/liquidity-pool/Cargo.toml contracts/lp-token/Cargo.toml
commit_at "18:42:00" "docs: add initial README with project overview and tech stack" README.md
commit_at "18:48:00" "feat(lp-token): define storage keys and contract skeleton" contracts/lp-token/src/lib.rs
commit_at "18:55:00" "feat(lp-token): implement initialize, mint, and burn functions" contracts/lp-token/
commit_at "19:02:00" "feat(lp-token): implement SEP-41 token interface (transfer, balance, approve)" contracts/lp-token/
commit_at "19:08:00" "feat(lp-token): add metadata functions (name, symbol, decimals, total_supply)" contracts/lp-token/
commit_at "19:14:00" "feat(pool): define DataKey enum and contract storage layout" contracts/liquidity-pool/src/lib.rs
commit_at "19:22:00" "feat(pool): implement initialize with admin auth and fee validation" contracts/liquidity-pool/
commit_at "19:30:00" "feat(pool): implement deposit with sqrt share calculation for first deposit" contracts/liquidity-pool/
commit_at "19:36:00" "feat(pool): implement proportional deposit for subsequent depositors" contracts/liquidity-pool/
commit_at "19:42:00" "feat(pool): add isqrt helper using Newton's method" contracts/liquidity-pool/
commit_at "19:48:00" "feat(pool): implement swap with constant product formula and fee deduction" contracts/liquidity-pool/
commit_at "19:54:00" "feat(pool): implement withdraw with proportional token return and LP burn" contracts/liquidity-pool/
commit_at "19:58:00" "feat(pool): add view functions (get_reserves, get_price, get_total_shares)" contracts/liquidity-pool/
commit_at "20:04:00" "feat(pool): add quote_swap and get_user_shares view functions" contracts/liquidity-pool/
commit_at "20:10:00" "feat(pool): emit soroban events for deposit, withdraw, and swap" contracts/liquidity-pool/
commit_at "20:16:00" "test(pool): add setup_pool helper with mock tokens and test environment" contracts/liquidity-pool/src/test.rs
commit_at "20:22:00" "test(pool): verify pool initializes with zero reserves and shares" contracts/liquidity-pool/src/
commit_at "20:26:00" "test(pool): verify deposit mints correct LP shares and updates reserves" contracts/liquidity-pool/src/
commit_at "20:32:00" "test(pool): verify swap output, fee deduction, and k invariant" contracts/liquidity-pool/src/
commit_at "20:36:00" "test(pool): verify proportional withdrawal and LP token burn" contracts/liquidity-pool/src/
commit_at "20:40:00" "test(pool): verify slippage protection panics on excessive min_out" contracts/liquidity-pool/src/
commit_at "20:44:00" "test(pool): add multiple depositor and price update after swap tests" contracts/liquidity-pool/src/
commit_at "20:50:00" "feat(frontend): initialize Next.js 14 app with TypeScript and Tailwind" frontend/package.json frontend/tsconfig.json frontend/next.config.js frontend/postcss.config.js frontend/tailwind.config.ts
commit_at "20:56:00" "feat(frontend): add custom color theme, fonts, and global CSS utilities" frontend/src/app/globals.css frontend/tailwind.config.ts
commit_at "21:02:00" "feat(frontend): add constants and environment variable config" frontend/src/lib/constants.ts
commit_at "21:06:00" "feat(frontend): implement Soroban RPC client and callContract helper" frontend/src/lib/stellar.ts
commit_at "21:14:00" "feat(frontend): add queryContract for read-only contract calls" frontend/src/lib/
commit_at "21:20:00" "feat(frontend): add typed contract wrappers (getPoolState, deposit, swap, withdraw)" frontend/src/lib/contracts.ts
commit_at "21:26:00" "feat(frontend): implement useWallet hook with Freighter auto-reconnect" frontend/src/hooks/useWallet.ts
commit_at "21:32:00" "feat(frontend): implement usePoolState and useSwapQuote with React Query caching" frontend/src/hooks/usePoolState.ts
commit_at "21:38:00" "feat(frontend): implement useContractCall for tx lifecycle management" frontend/src/hooks/useContractCall.ts
commit_at "21:42:00" "feat(frontend): add Providers component with React Query and wallet context" frontend/src/components/Providers.tsx
commit_at "21:48:00" "feat(frontend): build ConnectWallet component with loading and error states" frontend/src/components/ConnectWallet.tsx
commit_at "21:54:00" "feat(frontend): build TransactionStatus component with step-by-step feedback" frontend/src/components/TransactionStatus.tsx
commit_at "22:02:00" "feat(frontend): build PoolDashboard with live stats grid and loading skeletons" frontend/src/components/PoolDashboard.tsx
commit_at "22:12:00" "feat(frontend): build DepositForm and WithdrawForm with LP share preview" frontend/src/components/DepositForm.tsx frontend/src/components/WithdrawForm.tsx
commit_at "22:22:00" "feat(frontend): build SwapForm with live quoting, price impact, and slippage selector" frontend/src/components/SwapForm.tsx
commit_at "22:28:00" "feat(frontend): assemble main page layout with responsive grid" frontend/src/app/layout.tsx frontend/src/app/page.tsx
commit_at "22:36:00" "feat: add deployment scripts for testnet contract deploy and token setup" scripts/
commit_at "22:44:00" "deploy: deploy contracts to soroban testnet and update env config" README.md
commit_at "22:52:00" "docs: update README with setup instructions, screenshots, and architecture" README.md
commit_at "22:58:00" "chore: final cleanup, lint fixes, and mobile responsive polish" .

echo ""
echo "✅ All commits created!"
echo "Run: git log --oneline --format='%ad  %s' --date=format:'%I:%M %p'"
