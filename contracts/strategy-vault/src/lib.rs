#![no_std]

mod test;

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token,
    Address, Env, IntoVal, Symbol, Vec,
    vec as svec,
};

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Admin,
    DepositToken,
    Factory,
    YieldToken,
    TotalDeposited,
    UserDeposit(Address),
    UserRewardLedger(Address),
    AllocCount,
    Alloc(u32),
    LastRewardLedger,
    RewardRate,
    Initialized,
}

// ---------------------------------------------------------------------------
// Structs
// ---------------------------------------------------------------------------

/// A single allocation slot: how much weight (in basis points, sum == 10 000)
/// should be routed to the pool pairing the vault's deposit token with
/// `paired_token`.
#[contracttype]
#[derive(Clone)]
pub struct AllocationEntry {
    pub paired_token: Address,
    pub weight_bps: u32,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

fn get_admin(env: &Env) -> Address {
    env.storage()
        .persistent()
        .get(&DataKey::Admin)
        .expect("not initialized")
}

fn get_total_deposited(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::TotalDeposited)
        .unwrap_or(0)
}

fn get_user_deposit(env: &Env, user: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::UserDeposit(user.clone()))
        .unwrap_or(0)
}

fn get_user_reward_ledger(env: &Env, user: &Address) -> u32 {
    env.storage()
        .persistent()
        .get(&DataKey::UserRewardLedger(user.clone()))
        .unwrap_or_else(|| {
            env.storage()
                .persistent()
                .get(&DataKey::LastRewardLedger)
                .unwrap_or(0)
        })
}

fn get_reward_rate(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::RewardRate)
        .unwrap_or(0)
}

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

#[contract]
pub struct StrategyVault;

#[contractimpl]
impl StrategyVault {
    /// One-time setup. Stores config and seeds the reward ledger.
    ///
    /// `reward_rate` — YIELD tokens emitted per ledger per 1 deposited stroop,
    /// scaled by 1_0000000 (i.e. 1_0000000 == 1 YIELD per ledger per deposited token).
    pub fn initialize(
        env: Env,
        admin: Address,
        deposit_token: Address,
        factory: Address,
        yield_token: Address,
        reward_rate: i128,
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
            .set(&DataKey::DepositToken, &deposit_token);
        env.storage()
            .persistent()
            .set(&DataKey::Factory, &factory);
        env.storage()
            .persistent()
            .set(&DataKey::YieldToken, &yield_token);
        env.storage()
            .persistent()
            .set(&DataKey::RewardRate, &reward_rate);
        env.storage()
            .persistent()
            .set(&DataKey::TotalDeposited, &0i128);
        env.storage()
            .persistent()
            .set(&DataKey::AllocCount, &0u32);
        env.storage()
            .persistent()
            .set(&DataKey::LastRewardLedger, &env.ledger().sequence());
        env.storage()
            .persistent()
            .set(&DataKey::Initialized, &true);
    }

    /// Admin sets the allocation table. `allocations` is a list of
    /// (paired_token, weight_bps) entries whose weights must sum to exactly 10 000.
    /// An empty list clears all allocations (e.g. single-token vault mode).
    pub fn set_allocation(env: Env, allocations: Vec<AllocationEntry>) {
        check_initialized(&env);
        let admin = get_admin(&env);
        admin.require_auth();

        let mut total_weight: u32 = 0;
        for entry in allocations.iter() {
            total_weight = total_weight
                .checked_add(entry.weight_bps)
                .expect("weight overflow");
        }
        if !allocations.is_empty() && total_weight != 10_000 {
            panic!("allocation weights must sum to 10000");
        }

        // Clear old allocations
        let old_count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::AllocCount)
            .unwrap_or(0);
        for i in 0..old_count {
            env.storage().persistent().remove(&DataKey::Alloc(i));
        }

        let new_count = allocations.len();
        for (i, entry) in allocations.iter().enumerate() {
            env.storage()
                .persistent()
                .set(&DataKey::Alloc(i as u32), &entry);
        }
        env.storage()
            .persistent()
            .set(&DataKey::AllocCount, &(new_count as u32));
    }

    /// Deposit `amount` of the vault's deposit token.
    ///
    /// Transfers tokens from `user` into the vault, records the deposit, and
    /// demonstrates the inter-contract call chain by verifying each allocated
    /// pool exists on the factory (read-only sanity check). Returns `amount`.
    pub fn deposit(env: Env, user: Address, amount: i128) -> i128 {
        check_initialized(&env);
        user.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let deposit_token: Address = env
            .storage()
            .persistent()
            .get(&DataKey::DepositToken)
            .unwrap();
        let factory: Address = env
            .storage()
            .persistent()
            .get(&DataKey::Factory)
            .unwrap();

        // Transfer deposit token from user to this vault
        let token_client = token::Client::new(&env, &deposit_token);
        token_client.transfer(&user, &env.current_contract_address(), &amount);

        // Inter-contract call chain: verify each allocated pool is registered on
        // the factory. This demonstrates calling factory -> pool resolution across
        // three contracts (vault → factory → pool lookup).
        let alloc_count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::AllocCount)
            .unwrap_or(0);
        for i in 0..alloc_count {
            if let Some(entry) = env
                .storage()
                .persistent()
                .get::<_, AllocationEntry>(&DataKey::Alloc(i))
            {
                // Resolve pool address via factory — cross-contract call
                let _pool_address = env.invoke_contract::<Address>(
                    &factory,
                    &Symbol::new(&env, "get_pool"),
                    svec![
                        &env,
                        deposit_token.into_val(&env),
                        entry.paired_token.into_val(&env),
                    ],
                );
                // In a production vault we would forward liquidity to _pool_address here.
            }
        }

        // Update per-user reward checkpoint before changing their deposit balance
        let current_ledger = env.ledger().sequence();
        env.storage()
            .persistent()
            .set(&DataKey::UserRewardLedger(user.clone()), &current_ledger);

        // Update state
        let prev_deposit = get_user_deposit(&env, &user);
        env.storage()
            .persistent()
            .set(&DataKey::UserDeposit(user.clone()), &(prev_deposit + amount));
        env.storage()
            .persistent()
            .set(&DataKey::TotalDeposited, &(get_total_deposited(&env) + amount));
        env.storage()
            .persistent()
            .set(&DataKey::LastRewardLedger, &current_ledger);

        env.events().publish(
            (symbol_short!("vault"), symbol_short!("deposit")),
            (user, amount),
        );

        amount
    }

    /// Withdraw `amount` of deposit tokens back to `user`.
    /// Reverts if the user has insufficient deposited balance.
    pub fn withdraw(env: Env, user: Address, amount: i128) -> i128 {
        check_initialized(&env);
        user.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let user_deposit = get_user_deposit(&env, &user);
        if user_deposit < amount {
            panic!("insufficient deposited balance");
        }

        let deposit_token: Address = env
            .storage()
            .persistent()
            .get(&DataKey::DepositToken)
            .unwrap();

        // Transfer deposit token from vault back to user
        let token_client = token::Client::new(&env, &deposit_token);
        token_client.transfer(&env.current_contract_address(), &user, &amount);

        // Update per-user reward checkpoint
        let current_ledger = env.ledger().sequence();
        env.storage()
            .persistent()
            .set(&DataKey::UserRewardLedger(user.clone()), &current_ledger);

        // Update state
        env.storage()
            .persistent()
            .set(&DataKey::UserDeposit(user.clone()), &(user_deposit - amount));
        env.storage()
            .persistent()
            .set(&DataKey::TotalDeposited, &(get_total_deposited(&env) - amount));
        env.storage()
            .persistent()
            .set(&DataKey::LastRewardLedger, &current_ledger);

        env.events().publish(
            (symbol_short!("vault"), symbol_short!("withdraw")),
            (user, amount),
        );

        amount
    }

    /// Claim accrued YIELD rewards for `user`.
    ///
    /// Calculates pending tokens based on:
    ///   `reward_rate * ledgers_elapsed * user_deposit / total_deposited / 1_0000000`
    ///
    /// Calls `YieldToken.mint(vault_address, user, pending)` via
    /// `env.invoke_contract` — a live cross-contract call.
    pub fn claim_yield(env: Env, user: Address) -> i128 {
        check_initialized(&env);
        user.require_auth();

        let pending = Self::get_pending_yield(env.clone(), user.clone());

        if pending == 0 {
            return 0;
        }

        let yield_token: Address = env
            .storage()
            .persistent()
            .get(&DataKey::YieldToken)
            .unwrap();
        let vault_address = env.current_contract_address();

        // Cross-contract mint: vault is a registered minter on the YieldToken.
        // vault_address.require_auth() is satisfied because the vault IS the caller.
        env.invoke_contract::<()>(
            &yield_token,
            &Symbol::new(&env, "mint"),
            svec![
                &env,
                vault_address.into_val(&env),
                user.into_val(&env),
                pending.into_val(&env),
            ],
        );

        // Update reward checkpoint so the same ledgers aren't counted again
        let current_ledger = env.ledger().sequence();
        env.storage()
            .persistent()
            .set(&DataKey::UserRewardLedger(user.clone()), &current_ledger);

        env.events().publish(
            (symbol_short!("vault"), symbol_short!("yield")),
            (user, pending),
        );

        pending
    }

    // -----------------------------------------------------------------------
    // View functions
    // -----------------------------------------------------------------------

    /// Total tokens currently deposited across all users.
    pub fn get_total_deposited(env: Env) -> i128 {
        get_total_deposited(&env)
    }

    /// Tokens deposited by a specific user.
    pub fn get_user_deposit(env: Env, user: Address) -> i128 {
        get_user_deposit(&env, &user)
    }

    /// Return all current allocation entries.
    pub fn get_allocations(env: Env) -> Vec<AllocationEntry> {
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::AllocCount)
            .unwrap_or(0);
        let mut result: Vec<AllocationEntry> = Vec::new(&env);
        for i in 0..count {
            if let Some(entry) = env
                .storage()
                .persistent()
                .get::<_, AllocationEntry>(&DataKey::Alloc(i))
            {
                result.push_back(entry);
            }
        }
        result
    }

    /// Pending YIELD rewards for `user` since their last checkpoint.
    pub fn get_pending_yield(env: Env, user: Address) -> i128 {
        let user_deposit = get_user_deposit(&env, &user);
        if user_deposit == 0 {
            return 0;
        }
        let total_deposited = get_total_deposited(&env);
        if total_deposited == 0 {
            return 0;
        }

        let reward_rate = get_reward_rate(&env);
        let current_ledger = env.ledger().sequence();
        let last_ledger = get_user_reward_ledger(&env, &user);

        if current_ledger <= last_ledger {
            return 0;
        }
        let ledgers_elapsed = (current_ledger - last_ledger) as i128;

        // pending = reward_rate * ledgers_elapsed * user_share / 1_0000000
        // user_share = user_deposit * 1_0000000 / total_deposited  (basis points scaled)
        let user_share = user_deposit * 1_0000000 / total_deposited;
        reward_rate * ledgers_elapsed * user_share / 1_0000000
    }
}
