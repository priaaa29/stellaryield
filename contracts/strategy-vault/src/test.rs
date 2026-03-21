#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::StellarAssetClient,
    Address, Env, String,
};

// ---------------------------------------------------------------------------
// WASM imports for contracts deployed during tests
// ---------------------------------------------------------------------------

mod lp_token {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/lp_token.wasm"
    );
}

mod liquidity_pool {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/liquidity_pool.wasm"
    );
}

mod pool_factory {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/pool_factory.wasm"
    );
}

mod yield_token {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/yield_token.wasm"
    );
}

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

struct VaultSetup {
    env: Env,
    vault_id: Address,
    admin: Address,
    deposit_token: Address,
    factory_id: Address,
    yield_token_id: Address,
    user: Address,
    reward_rate: i128,
}

/// Deploy and wire up the full contract stack:
///   deposit_token (SAC) → yield_token → pool_factory → strategy_vault
fn setup_vault() -> VaultSetup {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);

    // Deposit token (e.g. USDC)
    let deposit_token = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    // Deploy factory
    let lp_wasm = env.deployer().upload_contract_wasm(lp_token::WASM);
    let pool_wasm = env.deployer().upload_contract_wasm(liquidity_pool::WASM);

    let factory_id = env.register_contract_wasm(None, pool_factory::WASM);
    let factory_client = pool_factory::Client::new(&env, &factory_id);
    factory_client.initialize(&admin, &pool_wasm, &lp_wasm);

    // Deploy yield token
    let yield_token_id = env.register_contract_wasm(None, yield_token::WASM);
    let yield_client = yield_token::Client::new(&env, &yield_token_id);
    let max_supply: i128 = 100_000_000_0000000; // 100M tokens
    yield_client.initialize(
        &admin,
        &String::from_str(&env, "StellarYield Token"),
        &String::from_str(&env, "YIELD"),
        &7u32,
        &max_supply,
    );

    // Deploy vault
    let vault_id = env.register_contract(None, StrategyVault);
    let vault_client = StrategyVaultClient::new(&env, &vault_id);

    let reward_rate: i128 = 10_0000000; // 10 YIELD per ledger per deposited token share
    vault_client.initialize(
        &admin,
        &deposit_token,
        &factory_id,
        &yield_token_id,
        &reward_rate,
    );

    // Grant vault minting rights on yield token
    yield_client.add_minter(&vault_id);

    // Fund user with deposit tokens
    let user = Address::generate(&env);
    let initial_balance: i128 = 10_000_0000000;
    StellarAssetClient::new(&env, &deposit_token).mint(&user, &initial_balance);

    VaultSetup {
        env,
        vault_id,
        admin,
        deposit_token,
        factory_id,
        yield_token_id,
        user,
        reward_rate,
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[test]
fn test_vault_initialize() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    assert_eq!(vault.get_total_deposited(), 0);
    assert_eq!(vault.get_user_deposit(&s.user), 0);
    assert_eq!(vault.get_allocations().len(), 0);
}

#[test]
fn test_vault_set_allocation_valid() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    let token_b = s
        .env
        .register_stellar_asset_contract_v2(Address::generate(&s.env))
        .address();
    let token_c = s
        .env
        .register_stellar_asset_contract_v2(Address::generate(&s.env))
        .address();

    let allocations = soroban_sdk::vec![
        &s.env,
        AllocationEntry {
            paired_token: token_b.clone(),
            weight_bps: 6_000,
        },
        AllocationEntry {
            paired_token: token_c.clone(),
            weight_bps: 4_000,
        },
    ];

    vault.set_allocation(&allocations);

    let stored = vault.get_allocations();
    assert_eq!(stored.len(), 2);
    assert_eq!(stored.get(0).unwrap().weight_bps, 6_000);
    assert_eq!(stored.get(1).unwrap().weight_bps, 4_000);
}

#[test]
#[should_panic(expected = "allocation weights must sum to 10000")]
fn test_vault_set_allocation_invalid() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    let token_b = s
        .env
        .register_stellar_asset_contract_v2(Address::generate(&s.env))
        .address();

    // Weight is 5000, not 10000 — must panic
    let allocations = soroban_sdk::vec![
        &s.env,
        AllocationEntry {
            paired_token: token_b,
            weight_bps: 5_000,
        },
    ];

    vault.set_allocation(&allocations);
}

#[test]
fn test_vault_deposit_tracks_state() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    let deposit_amount: i128 = 1_000_0000000;
    vault.deposit(&s.user, &deposit_amount);

    assert_eq!(vault.get_total_deposited(), deposit_amount);
    assert_eq!(vault.get_user_deposit(&s.user), deposit_amount);
}

#[test]
fn test_vault_deposit_multiple_users() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    // Fund a second user
    let user2 = Address::generate(&s.env);
    StellarAssetClient::new(&s.env, &s.deposit_token).mint(&user2, &5_000_0000000);

    let amount1: i128 = 1_000_0000000;
    let amount2: i128 = 2_000_0000000;

    vault.deposit(&s.user, &amount1);
    vault.deposit(&user2, &amount2);

    assert_eq!(vault.get_total_deposited(), amount1 + amount2);
    assert_eq!(vault.get_user_deposit(&s.user), amount1);
    assert_eq!(vault.get_user_deposit(&user2), amount2);
}

#[test]
fn test_vault_withdraw() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    let deposit_amount: i128 = 2_000_0000000;
    vault.deposit(&s.user, &deposit_amount);

    // Check vault received the tokens
    assert_eq!(vault.get_user_deposit(&s.user), deposit_amount);

    // Withdraw half
    let withdraw_amount: i128 = 1_000_0000000;
    vault.withdraw(&s.user, &withdraw_amount);

    assert_eq!(vault.get_user_deposit(&s.user), deposit_amount - withdraw_amount);
    assert_eq!(vault.get_total_deposited(), deposit_amount - withdraw_amount);
}

#[test]
#[should_panic(expected = "insufficient deposited balance")]
fn test_vault_withdraw_insufficient_balance() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    vault.deposit(&s.user, &500_0000000);
    // Try to withdraw more than deposited
    vault.withdraw(&s.user, &600_0000000);
}

#[test]
fn test_vault_pending_yield_increases_with_ledgers() {
    let s = setup_vault();
    let vault = StrategyVaultClient::new(&s.env, &s.vault_id);

    let deposit_amount: i128 = 1_000_0000000;
    vault.deposit(&s.user, &deposit_amount);

    // No time has passed — pending should be 0
    assert_eq!(vault.get_pending_yield(&s.user), 0);

    // Advance 10 ledgers
    s.env.ledger().with_mut(|li| {
        li.sequence_number += 10;
    });

    let pending = vault.get_pending_yield(&s.user);
    // pending = reward_rate(10e7) * 10 ledgers * user_share(1.0 == 1e7) / 1e7
    //         = 10_0000000 * 10 * 1_0000000 / 1_0000000 = 100_0000000
    assert_eq!(pending, s.reward_rate * 10);
}
