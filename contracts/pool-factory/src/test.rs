#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env};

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

/// Deploy and initialize a PoolFactory, returning (env, factory_id, admin).
fn setup_factory() -> (Env, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let lp_wasm_hash = env.deployer().upload_contract_wasm(lp_token::WASM);
    let pool_wasm_hash = env.deployer().upload_contract_wasm(liquidity_pool::WASM);

    let factory_id = env.register_contract(None, PoolFactory);
    let factory = PoolFactoryClient::new(&env, &factory_id);
    let admin = Address::generate(&env);

    factory.initialize(&admin, &pool_wasm_hash, &lp_wasm_hash);
    (env, factory_id, admin)
}

#[test]
fn test_factory_initialize() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);
    assert_eq!(factory.get_pool_count(), 0);
}

#[test]
fn test_factory_pool_count_starts_zero() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);
    assert_eq!(factory.get_pool_count(), 0);
    let all = factory.get_all_pools();
    assert_eq!(all.len(), 0);
}

#[test]
fn test_factory_creates_pool() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_b = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    let pool_address = factory.create_pool(&token_a, &token_b, &30u32);

    assert_eq!(factory.get_pool_count(), 1);
    let retrieved = factory.get_pool(&token_a, &token_b);
    assert_eq!(pool_address, retrieved);
}

#[test]
fn test_factory_creates_pool_reverse_lookup() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_b = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    let pool_address = factory.create_pool(&token_a, &token_b, &30u32);

    // Lookup with reversed token order must still find the pool
    let retrieved = factory.get_pool(&token_b, &token_a);
    assert_eq!(pool_address, retrieved);
}

#[test]
fn test_factory_registry_get_all_pools() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_b = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_c = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    factory.create_pool(&token_a, &token_b, &30u32);
    factory.create_pool(&token_a, &token_c, &50u32);

    assert_eq!(factory.get_pool_count(), 2);
    let all = factory.get_all_pools();
    assert_eq!(all.len(), 2);

    let info0 = factory.get_pool_info(&0u32);
    assert_eq!(info0.token_a, token_a);
    assert_eq!(info0.token_b, token_b);
    assert_eq!(info0.fee_bps, 30);
    assert_eq!(info0.index, 0);

    let info1 = factory.get_pool_info(&1u32);
    assert_eq!(info1.token_a, token_a);
    assert_eq!(info1.token_b, token_c);
    assert_eq!(info1.fee_bps, 50);
    assert_eq!(info1.index, 1);
}

#[test]
#[should_panic(expected = "pair already exists")]
fn test_factory_prevents_duplicate_pairs() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_b = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    factory.create_pool(&token_a, &token_b, &30u32);
    factory.create_pool(&token_a, &token_b, &30u32); // should panic
}

#[test]
#[should_panic(expected = "identical tokens")]
fn test_factory_rejects_identical_tokens() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    factory.create_pool(&token_a, &token_a, &30u32); // should panic
}

#[test]
#[should_panic(expected = "fee too high")]
fn test_factory_rejects_excessive_fee() {
    let (env, factory_id, _admin) = setup_factory();
    let factory = PoolFactoryClient::new(&env, &factory_id);

    let token_a = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let token_b = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();

    factory.create_pool(&token_a, &token_b, &1001u32); // should panic
}
