#![no_std]

mod test;

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env,
};

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    TokenA,
    TokenB,
    ReserveA,
    ReserveB,
    TotalShares,
    SharesOf(Address),
    LPToken,
    FeeBps,
    Admin,
    Initialized,
}

fn assert_initialized(env: &Env) {
    if !env
        .storage()
        .persistent()
        .get::<_, bool>(&DataKey::Initialized)
        .unwrap_or(false)
    {
        panic!("pool not initialized");
    }
}

fn get_reserve_a(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::ReserveA)
        .unwrap_or(0)
}

fn get_reserve_b(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::ReserveB)
        .unwrap_or(0)
}

fn get_total_shares(env: &Env) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::TotalShares)
        .unwrap_or(0)
}

fn get_user_shares_internal(env: &Env, user: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::SharesOf(user.clone()))
        .unwrap_or(0)
}

fn get_fee_bps(env: &Env) -> u32 {
    env.storage()
        .persistent()
        .get(&DataKey::FeeBps)
        .unwrap_or(30)
}

/// Integer square root via Newton's method.
fn isqrt(n: i128) -> i128 {
    if n < 0 {
        panic!("cannot sqrt negative");
    }
    if n == 0 {
        return 0;
    }
    let mut x = n;
    let mut y = (x + 1) / 2;
    while y < x {
        x = y;
        y = (x + n / x) / 2;
    }
    x
}

#[contract]
pub struct LiquidityPool;

#[contractimpl]
impl LiquidityPool {
    pub fn initialize(
        env: Env,
        admin: Address,
        token_a: Address,
        token_b: Address,
        lp_token: Address,
        fee_bps: u32,
    ) {
        if env
            .storage()
            .persistent()
            .get::<_, bool>(&DataKey::Initialized)
            .unwrap_or(false)
        {
            panic!("already initialized");
        }
        if fee_bps > 1000 {
            panic!("fee too high");
        }

        admin.require_auth();

        env.storage().persistent().set(&DataKey::Admin, &admin);
        env.storage().persistent().set(&DataKey::TokenA, &token_a);
        env.storage().persistent().set(&DataKey::TokenB, &token_b);
        env.storage().persistent().set(&DataKey::LPToken, &lp_token);
        env.storage().persistent().set(&DataKey::FeeBps, &fee_bps);
        env.storage().persistent().set(&DataKey::ReserveA, &0_i128);
        env.storage().persistent().set(&DataKey::ReserveB, &0_i128);
        env.storage().persistent().set(&DataKey::TotalShares, &0_i128);
        env.storage()
            .persistent()
            .set(&DataKey::Initialized, &true);
    }

    pub fn deposit(env: Env, depositor: Address, amount_a: i128, amount_b: i128) -> i128 {
        assert_initialized(&env);
        depositor.require_auth();

        if amount_a <= 0 || amount_b <= 0 {
            panic!("amounts must be positive");
        }

        let token_a: Address = env.storage().persistent().get(&DataKey::TokenA).unwrap();
        let token_b: Address = env.storage().persistent().get(&DataKey::TokenB).unwrap();
        let lp_token: Address = env.storage().persistent().get(&DataKey::LPToken).unwrap();

        let reserve_a = get_reserve_a(&env);
        let reserve_b = get_reserve_b(&env);
        let total_shares = get_total_shares(&env);

        // Transfer tokens from depositor to pool
        let token_a_client = token::Client::new(&env, &token_a);
        let token_b_client = token::Client::new(&env, &token_b);
        token_a_client.transfer(&depositor, &env.current_contract_address(), &amount_a);
        token_b_client.transfer(&depositor, &env.current_contract_address(), &amount_b);

        // Calculate shares
        let shares = if total_shares == 0 {
            // First deposit: geometric mean
            isqrt(amount_a * amount_b)
        } else {
            // Subsequent deposits: proportional
            let shares_a = amount_a * total_shares / reserve_a;
            let shares_b = amount_b * total_shares / reserve_b;
            shares_a.min(shares_b)
        };

        if shares <= 0 {
            panic!("insufficient liquidity minted");
        }

        // Update state
        let new_reserve_a = reserve_a + amount_a;
        let new_reserve_b = reserve_b + amount_b;
        let new_total_shares = total_shares + shares;
        let user_shares = get_user_shares_internal(&env, &depositor);

        env.storage()
            .persistent()
            .set(&DataKey::ReserveA, &new_reserve_a);
        env.storage()
            .persistent()
            .set(&DataKey::ReserveB, &new_reserve_b);
        env.storage()
            .persistent()
            .set(&DataKey::TotalShares, &new_total_shares);
        env.storage()
            .persistent()
            .set(&DataKey::SharesOf(depositor.clone()), &(user_shares + shares));

        // Mint LP tokens
        let lp_client = token::StellarAssetClient::new(&env, &lp_token);
        lp_client.mint(&depositor, &shares);

        env.events().publish(
            (soroban_sdk::symbol_short!("deposit"), depositor.clone()),
            (amount_a, amount_b, shares),
        );

        shares
    }

    pub fn withdraw(env: Env, withdrawer: Address, shares: i128) -> (i128, i128) {
        assert_initialized(&env);
        withdrawer.require_auth();

        if shares <= 0 {
            panic!("shares must be positive");
        }

        let user_shares = get_user_shares_internal(&env, &withdrawer);
        if user_shares < shares {
            panic!("insufficient shares");
        }

        let reserve_a = get_reserve_a(&env);
        let reserve_b = get_reserve_b(&env);
        let total_shares = get_total_shares(&env);

        let amount_a = shares * reserve_a / total_shares;
        let amount_b = shares * reserve_b / total_shares;

        if amount_a == 0 || amount_b == 0 {
            panic!("insufficient liquidity burned");
        }

        let token_a: Address = env.storage().persistent().get(&DataKey::TokenA).unwrap();
        let token_b: Address = env.storage().persistent().get(&DataKey::TokenB).unwrap();
        let lp_token: Address = env.storage().persistent().get(&DataKey::LPToken).unwrap();

        // Burn LP tokens (SEP-41 burn — withdrawer authorizes via outer require_auth)
        let lp_client = token::Client::new(&env, &lp_token);
        lp_client.burn(&withdrawer, &shares);

        // Transfer tokens back to user
        let token_a_client = token::Client::new(&env, &token_a);
        let token_b_client = token::Client::new(&env, &token_b);
        token_a_client.transfer(&env.current_contract_address(), &withdrawer, &amount_a);
        token_b_client.transfer(&env.current_contract_address(), &withdrawer, &amount_b);

        // Update state
        env.storage()
            .persistent()
            .set(&DataKey::ReserveA, &(reserve_a - amount_a));
        env.storage()
            .persistent()
            .set(&DataKey::ReserveB, &(reserve_b - amount_b));
        env.storage()
            .persistent()
            .set(&DataKey::TotalShares, &(total_shares - shares));
        env.storage()
            .persistent()
            .set(&DataKey::SharesOf(withdrawer.clone()), &(user_shares - shares));

        env.events().publish(
            (soroban_sdk::symbol_short!("withdraw"), withdrawer.clone()),
            (amount_a, amount_b, shares),
        );

        (amount_a, amount_b)
    }

    pub fn swap(env: Env, user: Address, sell_a: bool, amount_in: i128, min_out: i128) -> i128 {
        assert_initialized(&env);
        user.require_auth();

        if amount_in <= 0 {
            panic!("amount_in must be positive");
        }

        let token_a: Address = env.storage().persistent().get(&DataKey::TokenA).unwrap();
        let token_b: Address = env.storage().persistent().get(&DataKey::TokenB).unwrap();

        let reserve_a = get_reserve_a(&env);
        let reserve_b = get_reserve_b(&env);
        let fee_bps = get_fee_bps(&env);

        let (reserve_in, reserve_out) = if sell_a {
            (reserve_a, reserve_b)
        } else {
            (reserve_b, reserve_a)
        };

        // Apply fee to input
        let amount_in_after_fee = amount_in * (10000 - fee_bps as i128) / 10000;

        // Constant product formula
        let amount_out = reserve_out * amount_in_after_fee / (reserve_in + amount_in_after_fee);

        if amount_out < min_out {
            panic!("Slippage exceeded");
        }
        if amount_out >= reserve_out {
            panic!("insufficient liquidity");
        }

        let (token_in, token_out) = if sell_a {
            (token_a.clone(), token_b.clone())
        } else {
            (token_b.clone(), token_a.clone())
        };

        // Transfer input token from user to pool
        let token_in_client = token::Client::new(&env, &token_in);
        token_in_client.transfer(&user, &env.current_contract_address(), &amount_in);

        // Transfer output token from pool to user
        let token_out_client = token::Client::new(&env, &token_out);
        token_out_client.transfer(&env.current_contract_address(), &user, &amount_out);

        // Update reserves
        if sell_a {
            env.storage()
                .persistent()
                .set(&DataKey::ReserveA, &(reserve_a + amount_in));
            env.storage()
                .persistent()
                .set(&DataKey::ReserveB, &(reserve_b - amount_out));
        } else {
            env.storage()
                .persistent()
                .set(&DataKey::ReserveA, &(reserve_a - amount_out));
            env.storage()
                .persistent()
                .set(&DataKey::ReserveB, &(reserve_b + amount_in));
        }

        env.events().publish(
            (soroban_sdk::symbol_short!("swap"), user.clone()),
            (sell_a, amount_in, amount_out),
        );

        amount_out
    }

    // View functions

    pub fn get_reserves(env: Env) -> (i128, i128) {
        assert_initialized(&env);
        (get_reserve_a(&env), get_reserve_b(&env))
    }

    pub fn get_price(env: Env) -> i128 {
        assert_initialized(&env);
        let reserve_a = get_reserve_a(&env);
        let reserve_b = get_reserve_b(&env);
        if reserve_a == 0 {
            return 0;
        }
        // Price of A in B, scaled by 1_000_000
        reserve_b * 1_000_000 / reserve_a
    }

    pub fn get_total_shares(env: Env) -> i128 {
        get_total_shares(&env)
    }

    pub fn get_user_shares(env: Env, user: Address) -> i128 {
        get_user_shares_internal(&env, &user)
    }

    pub fn quote_swap(env: Env, sell_a: bool, amount_in: i128) -> i128 {
        assert_initialized(&env);
        if amount_in <= 0 {
            return 0;
        }

        let reserve_a = get_reserve_a(&env);
        let reserve_b = get_reserve_b(&env);
        let fee_bps = get_fee_bps(&env);

        let (reserve_in, reserve_out) = if sell_a {
            (reserve_a, reserve_b)
        } else {
            (reserve_b, reserve_a)
        };

        if reserve_in == 0 || reserve_out == 0 {
            return 0;
        }

        let amount_in_after_fee = amount_in * (10000 - fee_bps as i128) / 10000;
        reserve_out * amount_in_after_fee / (reserve_in + amount_in_after_fee)
    }
}
