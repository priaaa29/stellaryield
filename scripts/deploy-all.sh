#!/bin/bash
set -e

NETWORK="testnet"

if [ -z "$SOURCE_ACCOUNT" ]; then
  echo "Error: SOURCE_ACCOUNT environment variable not set"
  echo "Usage: SOURCE_ACCOUNT=<testnet-secret-key> bash scripts/deploy-all.sh"
  exit 1
fi

ADMIN_PUBLIC=$(stellar keys show "$SOURCE_ACCOUNT" --public-key 2>/dev/null || \
  soroban keys show "$SOURCE_ACCOUNT" --public-key 2>/dev/null || \
  echo "$SOURCE_ACCOUNT")

echo "=== Building all contracts ==="
cargo build --release --target wasm32-unknown-unknown

echo "=== Installing WASM bytecodes ==="
POOL_WASM_HASH=$(stellar contract install \
  --wasm target/wasm32-unknown-unknown/release/liquidity_pool.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" 2>/dev/null || \
  soroban contract install \
  --wasm target/wasm32-unknown-unknown/release/liquidity_pool.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "Pool WASM hash: $POOL_WASM_HASH"

LP_TOKEN_WASM_HASH=$(stellar contract install \
  --wasm target/wasm32-unknown-unknown/release/lp_token.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" 2>/dev/null || \
  soroban contract install \
  --wasm target/wasm32-unknown-unknown/release/lp_token.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "LP Token WASM hash: $LP_TOKEN_WASM_HASH"

echo "=== Deploying YieldToken ==="
YIELD_TOKEN_ID=$(stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/yield_token.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" 2>/dev/null || \
  soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/yield_token.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "YieldToken: $YIELD_TOKEN_ID"

echo "=== Deploying PoolFactory ==="
FACTORY_ID=$(stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/pool_factory.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" 2>/dev/null || \
  soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/pool_factory.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "PoolFactory: $FACTORY_ID"

echo "=== Deploying StrategyVault ==="
VAULT_ID=$(stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/strategy_vault.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" 2>/dev/null || \
  soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/strategy_vault.wasm \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "StrategyVault: $VAULT_ID"

echo "=== Initializing YieldToken ==="
stellar contract invoke \
  --id "$YIELD_TOKEN_ID" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- initialize \
  --admin "$VAULT_ID" \
  --name "StellarYield Token" \
  --symbol "YIELD" \
  --decimals 7 \
  --max_supply 10000000000000000

echo "=== Initializing PoolFactory ==="
stellar contract invoke \
  --id "$FACTORY_ID" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- initialize \
  --admin "$ADMIN_PUBLIC" \
  --pool_wasm_hash "$POOL_WASM_HASH" \
  --lp_token_wasm_hash "$LP_TOKEN_WASM_HASH"

if [ -n "$TOKEN_A_CONTRACT_ID" ] && [ -n "$TOKEN_B_CONTRACT_ID" ]; then
  echo "=== Creating USDC/XLM pool via factory ==="
  stellar contract invoke \
    --id "$FACTORY_ID" \
    --network $NETWORK \
    --source "$SOURCE_ACCOUNT" \
    -- create_pool \
    --token_a "$TOKEN_A_CONTRACT_ID" \
    --token_b "$TOKEN_B_CONTRACT_ID" \
    --fee_bps 30
fi

echo "=== Initializing StrategyVault ==="
stellar contract invoke \
  --id "$VAULT_ID" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- initialize \
  --admin "$ADMIN_PUBLIC" \
  --deposit_token "${TOKEN_A_CONTRACT_ID:-placeholder}" \
  --factory "$FACTORY_ID" \
  --yield_token "$YIELD_TOKEN_ID" \
  --reward_rate 1000000

echo ""
echo "=== All Contracts Deployed ==="
echo ""
echo "Add these to frontend/.env.local:"
echo "NEXT_PUBLIC_FACTORY_CONTRACT_ID=$FACTORY_ID"
echo "NEXT_PUBLIC_VAULT_CONTRACT_ID=$VAULT_ID"
echo "NEXT_PUBLIC_YIELD_TOKEN_CONTRACT_ID=$YIELD_TOKEN_ID"
