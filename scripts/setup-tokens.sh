#!/bin/bash
set -e

NETWORK="testnet"
SOURCE_ACCOUNT="${SOURCE_ACCOUNT:-}"

if [ -z "$SOURCE_ACCOUNT" ]; then
  echo "ERROR: Set SOURCE_ACCOUNT to your testnet secret key"
  exit 1
fi

echo "=== Wrapping native XLM as Soroban token ==="
XLM_TOKEN=$(soroban contract asset deploy \
  --asset native \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "TOKEN_B (XLM): $XLM_TOKEN"

echo ""
echo "=== Deploying USDC test token ==="
ISSUER_PUBLIC_KEY=$(soroban keys address "$SOURCE_ACCOUNT" 2>/dev/null || echo "${ISSUER_PUBLIC_KEY:-}")
if [ -z "$ISSUER_PUBLIC_KEY" ]; then
  echo "ERROR: Could not derive issuer public key. Set ISSUER_PUBLIC_KEY env var."
  exit 1
fi

USDC_TOKEN=$(soroban contract asset deploy \
  --asset "USDC:$ISSUER_PUBLIC_KEY" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT")
echo "TOKEN_A (USDC): $USDC_TOKEN"

echo ""
echo "=== Funding test account with USDC ==="
FUND_ACCOUNT="${FUND_ACCOUNT:-$ISSUER_PUBLIC_KEY}"
soroban contract invoke \
  --id "$USDC_TOKEN" \
  --network $NETWORK \
  --source "$SOURCE_ACCOUNT" \
  -- mint \
  --to "$FUND_ACCOUNT" \
  --amount 1000000000000000

echo ""
echo "Add to frontend/.env.local:"
echo "NEXT_PUBLIC_TOKEN_A_CONTRACT_ID=$USDC_TOKEN"
echo "NEXT_PUBLIC_TOKEN_B_CONTRACT_ID=$XLM_TOKEN"
