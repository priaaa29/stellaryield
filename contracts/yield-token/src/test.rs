#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env, String};

fn setup_yield_token(env: &Env, max_supply: i128) -> (Address, Address) {
    let contract_id = env.register_contract(None, YieldToken);
    let client = YieldTokenClient::new(env, &contract_id);
    let admin = Address::generate(env);

    client.initialize(
        &admin,
        &String::from_str(env, "StellarYield Token"),
        &String::from_str(env, "YIELD"),
        &7u32,
        &max_supply,
    );
    (contract_id, admin)
}

#[test]
fn test_yield_initialize() {
    let env = Env::default();
    env.mock_all_auths();

    let max_supply: i128 = 1_000_000_0000000;
    let (contract_id, _admin) = setup_yield_token(&env, max_supply);
    let client = YieldTokenClient::new(&env, &contract_id);

    assert_eq!(client.get_max_supply(), max_supply);
    assert_eq!(client.get_minted_total(), 0);
    assert_eq!(client.total_supply(), 0);
    assert_eq!(client.decimals(), 7);
    assert_eq!(
        client.name(),
        String::from_str(&env, "StellarYield Token")
    );
    assert_eq!(client.symbol(), String::from_str(&env, "YIELD"));
}

#[test]
fn test_yield_add_minter_and_mint() {
    let env = Env::default();
    env.mock_all_auths();

    let max_supply: i128 = 1_000_000_0000000;
    let (contract_id, _admin) = setup_yield_token(&env, max_supply);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let recipient = Address::generate(&env);

    // Register minter
    client.add_minter(&minter);

    let mint_amount: i128 = 1_000_0000000;
    client.mint(&minter, &recipient, &mint_amount);

    assert_eq!(client.balance(&recipient), mint_amount);
    assert_eq!(client.total_supply(), mint_amount);
    assert_eq!(client.get_minted_total(), mint_amount);
}

#[test]
#[should_panic(expected = "not authorized minter")]
fn test_yield_mint_unauthorized() {
    let env = Env::default();
    env.mock_all_auths();

    let (contract_id, _admin) = setup_yield_token(&env, 1_000_000_0000000);
    let client = YieldTokenClient::new(&env, &contract_id);

    let non_minter = Address::generate(&env);
    let recipient = Address::generate(&env);

    // non_minter was never added via add_minter — must panic
    client.mint(&non_minter, &recipient, &100_0000000);
}

#[test]
#[should_panic(expected = "max supply exceeded")]
fn test_yield_max_supply_enforced() {
    let env = Env::default();
    env.mock_all_auths();

    let max_supply: i128 = 500_0000000; // 500 tokens
    let (contract_id, _admin) = setup_yield_token(&env, max_supply);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let recipient = Address::generate(&env);
    client.add_minter(&minter);

    // Mint right up to the cap
    client.mint(&minter, &recipient, &max_supply);
    assert_eq!(client.get_minted_total(), max_supply);

    // One more stroop should exceed the cap
    client.mint(&minter, &recipient, &1);
}

#[test]
fn test_yield_transfer() {
    let env = Env::default();
    env.mock_all_auths();

    let (contract_id, _admin) = setup_yield_token(&env, 1_000_000_0000000);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let user_a = Address::generate(&env);
    let user_b = Address::generate(&env);
    client.add_minter(&minter);

    let mint_amount: i128 = 10_000_0000000;
    client.mint(&minter, &user_a, &mint_amount);

    let transfer_amount: i128 = 3_000_0000000;
    client.transfer(&user_a, &user_b, &transfer_amount);

    assert_eq!(client.balance(&user_a), mint_amount - transfer_amount);
    assert_eq!(client.balance(&user_b), transfer_amount);
    // Total supply unchanged by transfer
    assert_eq!(client.total_supply(), mint_amount);
}

#[test]
fn test_yield_get_minted_total() {
    let env = Env::default();
    env.mock_all_auths();

    let (contract_id, _admin) = setup_yield_token(&env, 1_000_000_0000000);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let recipient = Address::generate(&env);
    client.add_minter(&minter);

    client.mint(&minter, &recipient, &1_000_0000000);
    client.mint(&minter, &recipient, &2_000_0000000);

    // get_minted_total tracks cumulative minted, not supply (burns don't reduce it)
    assert_eq!(client.get_minted_total(), 3_000_0000000);
    assert_eq!(client.total_supply(), 3_000_0000000);

    // Burn some and verify total_supply drops but minted_total stays
    client.burn(&recipient, &500_0000000);
    assert_eq!(client.get_minted_total(), 3_000_0000000);
    assert_eq!(client.total_supply(), 2_500_0000000);
}

#[test]
fn test_yield_remove_minter_balance_preserved() {
    let env = Env::default();
    env.mock_all_auths();

    let (contract_id, _admin) = setup_yield_token(&env, 1_000_000_0000000);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let recipient = Address::generate(&env);

    client.add_minter(&minter);
    client.mint(&minter, &recipient, &100_0000000);

    // Revoke minting rights
    client.remove_minter(&minter);

    // Verify the earlier mint's balance is preserved after revocation
    assert_eq!(client.balance(&recipient), 100_0000000);
    assert_eq!(client.get_minted_total(), 100_0000000);
}

#[test]
#[should_panic(expected = "not authorized minter")]
fn test_yield_removed_minter_cannot_mint() {
    let env = Env::default();
    env.mock_all_auths();

    let (contract_id, _admin) = setup_yield_token(&env, 1_000_000_0000000);
    let client = YieldTokenClient::new(&env, &contract_id);

    let minter = Address::generate(&env);
    let recipient = Address::generate(&env);

    client.add_minter(&minter);
    client.remove_minter(&minter);

    // Should panic: minter was revoked
    client.mint(&minter, &recipient, &100_0000000);
}
