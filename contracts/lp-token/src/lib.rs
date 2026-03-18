#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, Address, Env, String,
};
use soroban_token_sdk::metadata::TokenMetadata;
use soroban_token_sdk::TokenUtils;

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Admin,
    Balance(Address),
    Allowance(Address, Address),
    TotalSupply,
    Decimals,
    Initialized,
}

fn get_balance(env: &Env, id: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Balance(id.clone()))
        .unwrap_or(0)
}

fn set_balance(env: &Env, id: &Address, amount: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::Balance(id.clone()), &amount);
}

fn get_total_supply(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::TotalSupply)
        .unwrap_or(0)
}

fn set_total_supply(env: &Env, supply: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::TotalSupply, &supply);
}

fn get_allowance(env: &Env, from: &Address, spender: &Address) -> i128 {
    env.storage()
        .temporary()
        .get(&DataKey::Allowance(from.clone(), spender.clone()))
        .unwrap_or(0)
}

fn get_admin(env: &Env) -> Address {
    env.storage()
        .persistent()
        .get(&DataKey::Admin)
        .expect("not initialized")
}

fn check_initialized(env: &Env) {
    if !env
        .storage()
        .persistent()
        .get::<_, bool>(&DataKey::Initialized)
        .unwrap_or(false)
    {
        panic!("not initialized");
    }
}

#[contract]
pub struct LPToken;

#[contractimpl]
impl LPToken {
    pub fn initialize(
        env: Env,
        admin: Address,
        name: String,
        symbol: String,
        decimals: u32,
    ) {
        if env
            .storage()
            .persistent()
            .get::<_, bool>(&DataKey::Initialized)
            .unwrap_or(false)
        {
            panic!("already initialized");
        }
        env.storage().persistent().set(&DataKey::Admin, &admin);
        env.storage().persistent().set(&DataKey::Decimals, &decimals);
        env.storage()
            .persistent()
            .set(&DataKey::Initialized, &true);

        TokenUtils::new(&env).metadata().set_metadata(&TokenMetadata {
            name,
            symbol,
            decimal: decimals,
        });
    }

    pub fn mint(env: Env, to: Address, amount: i128) {
        check_initialized(&env);
        let admin = get_admin(&env);
        admin.require_auth();

        let balance = get_balance(&env, &to);
        set_balance(&env, &to, balance + amount);

        let supply = get_total_supply(&env);
        set_total_supply(&env, supply + amount);

        TokenUtils::new(&env).events().mint(admin, to, amount);
    }

    pub fn burn(env: Env, from: Address, amount: i128) {
        check_initialized(&env);
        from.require_auth();

        let balance = get_balance(&env, &from);
        if balance < amount {
            panic!("insufficient balance");
        }
        set_balance(&env, &from, balance - amount);

        let supply = get_total_supply(&env);
        set_total_supply(&env, supply - amount);

        TokenUtils::new(&env).events().burn(from, amount);
    }

    // SEP-41 interface

    pub fn balance(env: Env, id: Address) -> i128 {
        get_balance(&env, &id)
    }

    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        check_initialized(&env);
        from.require_auth();

        let from_balance = get_balance(&env, &from);
        if from_balance < amount {
            panic!("insufficient balance");
        }
        set_balance(&env, &from, from_balance - amount);
        let to_balance = get_balance(&env, &to);
        set_balance(&env, &to, to_balance + amount);

        TokenUtils::new(&env).events().transfer(from, to, amount);
    }

    pub fn allowance(env: Env, from: Address, spender: Address) -> i128 {
        get_allowance(&env, &from, &spender)
    }

    pub fn approve(
        env: Env,
        from: Address,
        spender: Address,
        amount: i128,
        expiration_ledger: u32,
    ) {
        check_initialized(&env);
        from.require_auth();
        env.storage().temporary().set(
            &DataKey::Allowance(from.clone(), spender.clone()),
            &amount,
        );
        env.storage()
            .temporary()
            .extend_ttl(
                &DataKey::Allowance(from.clone(), spender.clone()),
                expiration_ledger,
                expiration_ledger,
            );
        TokenUtils::new(&env)
            .events()
            .approve(from, spender, amount, expiration_ledger);
    }

    pub fn decimals(env: Env) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::Decimals)
            .unwrap_or(7)
    }

    pub fn name(env: Env) -> String {
        TokenUtils::new(&env).metadata().get_metadata().name
    }

    pub fn symbol(env: Env) -> String {
        TokenUtils::new(&env).metadata().get_metadata().symbol
    }

    pub fn total_supply(env: Env) -> i128 {
        get_total_supply(&env)
    }
}
