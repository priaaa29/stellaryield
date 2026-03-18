#!/bin/bash
set -e

NETWORK="testnet"
SOURCE_ACCOUNT="${SOURCE_ACCOUNT:-}"

if [ -z "$SOURCE_ACCOUNT" ]; then
  echo "ERROR: Set SOURCE_ACCOUNT to your testnet secret key"
  echo "  export SOURCE_ACCOUNT=S..."
  exit 1
fi

echo "=== Building contracts ==="
cd "$(dirname "$0")/.."
cargo build --release --target wasm32-unknown-unknown

echo ""
echo "=== Deploying LPToken ==="
LP_TOKEN_ID=$(soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/lp_token.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "LP Token: $LP_TOKEN_ID"

echo ""
echo "=== Deploying LiquidityPool ==="
POOL_ID=$(soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/liquidity_pool.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "Pool: $POOL_ID"

echo ""
echo "=== Initializing LPToken (admin = pool) ==="
soroban contract invoke \
  --id "$LP_TOKEN_ID" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- initialize \
  --admin "$POOL_ID" \
  --name "StellarYield LP" \
  --symbol "syLP" \
  --decimals 7

echo ""
echo "=== Initializing LiquidityPool ==="
ADMIN_PUBLIC_KEY=$(soroban keys address "$SOURCE_ACCOUNT" 2>/dev/null || echo "${ADMIN_PUBLIC_KEY:-}")
if [ -z "$ADMIN_PUBLIC_KEY" ]; then
  echo "ERROR: Could not derive admin public key. Set ADMIN_PUBLIC_KEY env var."
  exit 1
fi

soroban contract invoke \
  --id "$POOL_ID" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- initialize \
  --admin "$ADMIN_PUBLIC_KEY" \
  --token_a "${TOKEN_A_CONTRACT_ID:?Set TOKEN_A_CONTRACT_ID}" \
  --token_b "${TOKEN_B_CONTRACT_ID:?Set TOKEN_B_CONTRACT_ID}" \
  --lp_token "$LP_TOKEN_ID" \
  --fee_bps 30

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Add to frontend/.env.local:"
echo "NEXT_PUBLIC_POOL_CONTRACT_ID=$POOL_ID"
echo "NEXT_PUBLIC_LP_TOKEN_CONTRACT_ID=$LP_TOKEN_ID"
