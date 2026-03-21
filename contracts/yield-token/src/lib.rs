#![no_std]

mod test;

use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String};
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
    Minter(Address),
    MaxSupply,
    MintedTotal,
}

// ---------------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------------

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

fn is_minter(env: &Env, addr: &Address) -> bool {
    env.storage()
        .persistent()
        .get::<_, bool>(&DataKey::Minter(addr.clone()))
        .unwrap_or(false)
}

fn get_max_supply_internal(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::MaxSupply)
        .unwrap_or(i128::MAX)
}

fn get_minted_total_internal(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::MintedTotal)
        .unwrap_or(0)
}

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

#[contract]
pub struct YieldToken;

#[contractimpl]
impl YieldToken {
    /// One-time initialization. Sets admin, metadata, decimals, and supply cap.
    /// `max_supply` of 0 means unlimited.
    pub fn initialize(
        env: Env,
        admin: Address,
        name: String,
        symbol: String,
        decimals: u32,
        max_supply: i128,
    ) {
        if env
            .storage()
            .persistent()
            .get::<_, bool>(&DataKey::Initialized)
            .unwrap_or(false)
        {
            panic!("already initialized");
        }
        admin.require_auth();
        env.storage().persistent().set(&DataKey::Admin, &admin);
        env.storage()
            .persistent()
            .set(&DataKey::Decimals, &decimals);
        // Store 0 as "no cap" sentinel — callers should use get_max_supply
        let cap = if max_supply == 0 { i128::MAX } else { max_supply };
        env.storage().persistent().set(&DataKey::MaxSupply, &cap);
        env.storage()
            .persistent()
            .set(&DataKey::MintedTotal, &0i128);
        env.storage()
            .persistent()
            .set(&DataKey::TotalSupply, &0i128);
        env.storage()
            .persistent()
            .set(&DataKey::Initialized, &true);
        TokenUtils::new(&env).metadata().set_metadata(&TokenMetadata {
            name,
            symbol,
            decimal: decimals,
        });
    }

    /// Admin grants minting rights to an address (e.g. the strategy-vault contract).
    pub fn add_minter(env: Env, minter: Address) {
        check_initialized(&env);
        let admin = get_admin(&env);
        admin.require_auth();
        env.storage()
            .persistent()
            .set(&DataKey::Minter(minter), &true);
    }

    /// Admin revokes minting rights from an address.
    pub fn remove_minter(env: Env, minter: Address) {
        check_initialized(&env);
        let admin = get_admin(&env);
        admin.require_auth();
        env.storage()
            .persistent()
            .set(&DataKey::Minter(minter), &false);
    }

    /// Mint `amount` tokens to `to`.
    ///
    /// `minter` must be a registered minter (added via `add_minter`) and must
    /// authorize this call. This is the standard cross-contract pattern: the
    /// calling contract (e.g. StrategyVault) passes its own address as `minter`
    /// and `minter.require_auth()` is satisfied because the vault IS the invoker.
    pub fn mint(env: Env, minter: Address, to: Address, amount: i128) {
        check_initialized(&env);
        minter.require_auth();

        if !is_minter(&env, &minter) {
            panic!("not authorized minter");
        }

        let minted_total = get_minted_total_internal(&env);
        let max_supply = get_max_supply_internal(&env);

        if amount <= 0 {
            panic!("amount must be positive");
        }
        if minted_total + amount > max_supply {
            panic!("max supply exceeded");
        }

        let balance = get_balance(&env, &to);
        set_balance(&env, &to, balance + amount);
        set_total_supply(&env, get_total_supply(&env) + amount);
        env.storage()
            .persistent()
            .set(&DataKey::MintedTotal, &(minted_total + amount));

        let admin = get_admin(&env);
        TokenUtils::new(&env).events().mint(admin, to, amount);
    }

    /// Burn `amount` tokens from `from`. The token holder must authorize.
    pub fn burn(env: Env, from: Address, amount: i128) {
        check_initialized(&env);
        from.require_auth();
        let balance = get_balance(&env, &from);
        if balance < amount {
            panic!("insufficient balance");
        }
        set_balance(&env, &from, balance - amount);
        set_total_supply(&env, get_total_supply(&env) - amount);
        TokenUtils::new(&env).events().burn(from, amount);
    }

    // -----------------------------------------------------------------------
    // SEP-41 read interface
    // -----------------------------------------------------------------------

    pub fn balance(env: Env, id: Address) -> i128 {
        get_balance(&env, &id)
    }

    pub fn allowance(env: Env, from: Address, spender: Address) -> i128 {
        get_allowance(&env, &from, &spender)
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

    // -----------------------------------------------------------------------
    // SEP-41 write interface
    // -----------------------------------------------------------------------

    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        check_initialized(&env);
        from.require_auth();
        let from_balance = get_balance(&env, &from);
        if from_balance < amount {
            panic!("insufficient balance");
        }
        set_balance(&env, &from, from_balance - amount);
        set_balance(&env, &to, get_balance(&env, &to) + amount);
        TokenUtils::new(&env).events().transfer(from, to, amount);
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
        env.storage().temporary().extend_ttl(
            &DataKey::Allowance(from.clone(), spender.clone()),
            expiration_ledger,
            expiration_ledger,
        );
        TokenUtils::new(&env)
            .events()
            .approve(from, spender, amount, expiration_ledger);
    }

    // -----------------------------------------------------------------------
    // Extra view functions
    // -----------------------------------------------------------------------

    /// Return the hard cap on total mintable supply.
    pub fn get_max_supply(env: Env) -> i128 {
        get_max_supply_internal(&env)
    }

    /// Return how many tokens have been minted in total (excluding burns).
    pub fn get_minted_total(env: Env) -> i128 {
        get_minted_total_internal(&env)
    }
}
