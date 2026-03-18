#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::Address as _,
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env,
};

mod lp_token {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/lp_token.wasm"
    );
}

struct TestSetup {
    env: Env,
    pool_id: Address,
    token_a: Address,
    token_b: Address,
    lp_token: Address,
    user: Address,
}

fn setup_pool() -> TestSetup {
    let env = Env::default();
    env.mock_all_auths();

    // Register token A (USDC)
    let token_a = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    // Register token B (XLM)
    let token_b = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
    // Register LP token using the SAC
    let lp_token = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();

    // Register pool contract
    let pool_id = env.register_contract(None, LiquidityPool);
    let pool_client = LiquidityPoolClient::new(&env, &pool_id);

    let admin = Address::generate(&env);
    pool_client.initialize(&admin, &token_a, &token_b, &lp_token, &30_u32);

    // Set pool as admin of LP token so it can mint/burn
    let lp_sac = StellarAssetClient::new(&env, &lp_token);
    lp_sac.set_admin(&pool_id);

    // Mint tokens to user
    let user = Address::generate(&env);
    let initial_balance: i128 = 100_000_0000000;

    StellarAssetClient::new(&env, &token_a).mint(&user, &initial_balance);
    StellarAssetClient::new(&env, &token_b).mint(&user, &initial_balance);

    TestSetup {
        env,
        pool_id,
        token_a,
        token_b,
        lp_token,
        user,
    }
}

#[test]
fn test_pool_initialization() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    let (reserve_a, reserve_b) = pool.get_reserves();
    assert_eq!(reserve_a, 0);
    assert_eq!(reserve_b, 0);
    assert_eq!(pool.get_total_shares(), 0);
}

#[test]
fn test_deposit_mints_lp_shares() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    // 1000 token A, 4000 token B (with 7 decimals)
    let amount_a: i128 = 1_000_0000000;
    let amount_b: i128 = 4_000_0000000;

    let shares = pool.deposit(&setup.user, &amount_a, &amount_b);

    // Expected shares = sqrt(1000e7 * 4000e7) = sqrt(4e21) = 2000e7 (approx)
    // isqrt(10_000_0000000 * 40_000_0000000) = isqrt(4 * 10^21)
    let expected_shares = {
        let n: i128 = amount_a * amount_b;
        // simple isqrt for verification
        let mut x = n;
        let mut y = (x + 1) / 2;
        while y < x {
            x = y;
            y = (x + n / x) / 2;
        }
        x
    };
    assert_eq!(shares, expected_shares);

    let (reserve_a, reserve_b) = pool.get_reserves();
    assert_eq!(reserve_a, amount_a);
    assert_eq!(reserve_b, amount_b);
    assert_eq!(pool.get_total_shares(), shares);
    assert_eq!(pool.get_user_shares(&setup.user), shares);

    // LP token balance should match
    let lp_balance = TokenClient::new(&setup.env, &setup.lp_token).balance(&setup.user);
    assert_eq!(lp_balance, shares);
}

#[test]
fn test_swap_with_fee() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    // Deposit initial liquidity
    let amount_a: i128 = 10_000_0000000;
    let amount_b: i128 = 10_000_0000000;
    pool.deposit(&setup.user, &amount_a, &amount_b);

    let swap_amount: i128 = 100_0000000; // 100 token A
    let quote = pool.quote_swap(&true, &swap_amount);

    // Execute swap with min_out = quote (exact slippage)
    let actual_out = pool.swap(&setup.user, &true, &swap_amount, &quote);

    assert_eq!(actual_out, quote);

    // Output must be less than input (fee + price impact)
    assert!(actual_out < swap_amount);

    // Verify constant product k doesn't decrease
    let (new_reserve_a, new_reserve_b) = pool.get_reserves();
    let old_k = amount_a * amount_b;
    let new_k = new_reserve_a * new_reserve_b;
    assert!(new_k >= old_k, "constant product k must not decrease");
}

#[test]
fn test_withdraw_proportional() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    let amount_a: i128 = 2_000_0000000;
    let amount_b: i128 = 2_000_0000000;
    let shares = pool.deposit(&setup.user, &amount_a, &amount_b);

    let token_a_before = TokenClient::new(&setup.env, &setup.token_a).balance(&setup.user);
    let token_b_before = TokenClient::new(&setup.env, &setup.token_b).balance(&setup.user);

    // Withdraw half the shares
    let withdraw_shares = shares / 2;
    let (out_a, out_b) = pool.withdraw(&setup.user, &withdraw_shares);

    // Should get roughly half the reserves back
    assert_eq!(out_a, amount_a / 2);
    assert_eq!(out_b, amount_b / 2);

    // Token balances should increase
    let token_a_after = TokenClient::new(&setup.env, &setup.token_a).balance(&setup.user);
    let token_b_after = TokenClient::new(&setup.env, &setup.token_b).balance(&setup.user);
    assert_eq!(token_a_after - token_a_before, out_a);
    assert_eq!(token_b_after - token_b_before, out_b);

    // LP tokens should be burned
    let lp_balance = TokenClient::new(&setup.env, &setup.lp_token).balance(&setup.user);
    assert_eq!(lp_balance, shares - withdraw_shares);

    // Pool state should update
    assert_eq!(pool.get_total_shares(), shares - withdraw_shares);
    let (res_a, res_b) = pool.get_reserves();
    assert_eq!(res_a, amount_a - out_a);
    assert_eq!(res_b, amount_b - out_b);
}

#[test]
#[should_panic(expected = "Slippage exceeded")]
fn test_swap_slippage_protection() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    let amount_a: i128 = 10_000_0000000;
    let amount_b: i128 = 10_000_0000000;
    pool.deposit(&setup.user, &amount_a, &amount_b);

    let swap_amount: i128 = 100_0000000;
    let quote = pool.quote_swap(&true, &swap_amount);

    // Set min_out higher than what's achievable
    let impossible_min_out = quote + 1_0000000;
    pool.swap(&setup.user, &true, &swap_amount, &impossible_min_out);
}

#[test]
fn test_multiple_deposits() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    // Second user
    let user2 = Address::generate(&setup.env);
    let initial_balance: i128 = 100_000_0000000;
    StellarAssetClient::new(&setup.env, &setup.token_a).mint(&user2, &initial_balance);
    StellarAssetClient::new(&setup.env, &setup.token_b).mint(&user2, &initial_balance);

    let amount_a: i128 = 1_000_0000000;
    let amount_b: i128 = 1_000_0000000;

    let shares1 = pool.deposit(&setup.user, &amount_a, &amount_b);

    // Second deposit (equal amounts, equal ratio)
    let shares2 = pool.deposit(&user2, &amount_a, &amount_b);

    // Second depositor should get proportional shares (equal ratio = same shares)
    assert_eq!(shares2, shares1);

    let total = pool.get_total_shares();
    assert_eq!(total, shares1 + shares2);
    assert_eq!(pool.get_user_shares(&setup.user), shares1);
    assert_eq!(pool.get_user_shares(&user2), shares2);
}

#[test]
fn test_swap_updates_price() {
    let setup = setup_pool();
    let pool = LiquidityPoolClient::new(&setup.env, &setup.pool_id);

    let amount_a: i128 = 10_000_0000000;
    let amount_b: i128 = 10_000_0000000;
    pool.deposit(&setup.user, &amount_a, &amount_b);

    let price_before = pool.get_price();

    // Swap a significant amount of A for B
    let swap_amount: i128 = 1_000_0000000;
    let quote = pool.quote_swap(&true, &swap_amount);
    pool.swap(&setup.user, &true, &swap_amount, &quote);

    let price_after = pool.get_price();

    // Price of A in B should have decreased (more A in pool, less B)
    assert!(
        price_after < price_before,
        "price should change after swap: before={}, after={}",
        price_before,
        price_after
    );
}
