#![no_std]

mod test;

use soroban_sdk::{
    contract, contractimpl, contracttype,
    symbol_short,
    Address, BytesN, Env, IntoVal, String, Symbol, Vec,
    vec as svec,
};

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Admin,
    PoolWasm,
    LpTokenWasm,
    PoolCount,
    Pool(u32),
    PoolByPair(Address, Address),
    Initialized,
}

#[contracttype]
#[derive(Clone)]
pub struct PoolInfo {
    pub pool_address: Address,
    pub lp_token: Address,
    pub token_a: Address,
    pub token_b: Address,
    pub fee_bps: u32,
    pub index: u32,
}

#[contract]
pub struct PoolFactory;

#[contractimpl]
impl PoolFactory {
    /// Initialize the factory with WASM hashes for the pool and LP token contracts.
    /// Must be called once by the admin before any pools can be created.
    pub fn initialize(
        env: Env,
        admin: Address,
        pool_wasm_hash: BytesN<32>,
        lp_token_wasm_hash: BytesN<32>,
    ) {
        if env
            .storage()
            .instance()
            .get::<_, bool>(&DataKey::Initialized)
            .unwrap_or(false)
        {
            panic!("already initialized");
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::PoolWasm, &pool_wasm_hash);
        env.storage()
            .instance()
            .set(&DataKey::LpTokenWasm, &lp_token_wasm_hash);
        env.storage().instance().set(&DataKey::PoolCount, &0u32);
        env.storage().instance().set(&DataKey::Initialized, &true);
    }

    /// Deploy a new LiquidityPool for the given token pair with the specified fee.
    /// Deploys and initializes both the LP token and pool contracts.
    /// Reverts if the pair already exists or fee_bps > 1000.
    pub fn create_pool(
        env: Env,
        token_a: Address,
        token_b: Address,
        fee_bps: u32,
    ) -> Address {
        if !env
            .storage()
            .instance()
            .get::<_, bool>(&DataKey::Initialized)
            .unwrap_or(false)
        {
            panic!("not initialized");
        }
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        assert!(token_a != token_b, "identical tokens");
        assert!(fee_bps <= 1000, "fee too high");
        assert!(
            !env.storage()
                .persistent()
                .has(&DataKey::PoolByPair(token_a.clone(), token_b.clone())),
            "pair already exists"
        );

        let pool_count: u32 = env.storage().instance().get(&DataKey::PoolCount).unwrap();
        let pool_wasm_hash: BytesN<32> =
            env.storage().instance().get(&DataKey::PoolWasm).unwrap();
        let lp_token_wasm_hash: BytesN<32> =
            env.storage().instance().get(&DataKey::LpTokenWasm).unwrap();

        // Derive deterministic salts from the pool index so each deployment is unique
        let salt_lp = BytesN::from_array(&env, &Self::index_to_salt(pool_count * 2));
        let salt_pool = BytesN::from_array(&env, &Self::index_to_salt(pool_count * 2 + 1));

        // Deploy LP token contract
        let lp_token_address = env
            .deployer()
            .with_current_contract(salt_lp)
            .deploy(lp_token_wasm_hash);

        // Deploy pool contract
        let pool_address = env
            .deployer()
            .with_current_contract(salt_pool)
            .deploy(pool_wasm_hash);

        // Initialize LP token — pool contract is the admin so it can mint/burn
        env.invoke_contract::<()>(
            &lp_token_address,
            &Symbol::new(&env, "initialize"),
            svec![
                &env,
                pool_address.into_val(&env),
                String::from_str(&env, "StellarYield LP").into_val(&env),
                String::from_str(&env, "syLP").into_val(&env),
                7u32.into_val(&env),
            ],
        );

        // Initialize pool
        env.invoke_contract::<()>(
            &pool_address,
            &Symbol::new(&env, "initialize"),
            svec![
                &env,
                admin.into_val(&env),
                token_a.into_val(&env),
                token_b.into_val(&env),
                lp_token_address.into_val(&env),
                fee_bps.into_val(&env),
            ],
        );

        let pool_info = PoolInfo {
            pool_address: pool_address.clone(),
            lp_token: lp_token_address.clone(),
            token_a: token_a.clone(),
            token_b: token_b.clone(),
            fee_bps,
            index: pool_count,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Pool(pool_count), &pool_info);
        env.storage().persistent().set(
            &DataKey::PoolByPair(token_a.clone(), token_b.clone()),
            &pool_address,
        );
        env.storage()
            .instance()
            .set(&DataKey::PoolCount, &(pool_count + 1));

        env.events().publish(
            (symbol_short!("factory"), symbol_short!("created")),
            (pool_address.clone(), token_a, token_b),
        );

        pool_address
    }

    /// Convert a u32 index into a 32-byte deterministic salt.
    fn index_to_salt(n: u32) -> [u8; 32] {
        let mut salt = [0u8; 32];
        let bytes = n.to_be_bytes();
        salt[28..32].copy_from_slice(&bytes);
        salt
    }

    /// Look up a pool by token pair. Checks both orderings (A,B) and (B,A).
    pub fn get_pool(env: Env, token_a: Address, token_b: Address) -> Address {
        if let Some(addr) = env
            .storage()
            .persistent()
            .get::<_, Address>(&DataKey::PoolByPair(token_a.clone(), token_b.clone()))
        {
            return addr;
        }
        if let Some(addr) = env
            .storage()
            .persistent()
            .get::<_, Address>(&DataKey::PoolByPair(token_b, token_a))
        {
            return addr;
        }
        panic!("pool not found");
    }

    /// Return full PoolInfo for a pool by its creation index.
    pub fn get_pool_info(env: Env, index: u32) -> PoolInfo {
        env.storage()
            .persistent()
            .get(&DataKey::Pool(index))
            .expect("pool not found")
    }

    /// Return total number of pools deployed by this factory.
    pub fn get_pool_count(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::PoolCount)
            .unwrap_or(0)
    }

    /// Return PoolInfo for every pool deployed by this factory.
    pub fn get_all_pools(env: Env) -> Vec<PoolInfo> {
        let count: u32 = env
            .storage()
            .instance()
            .get(&DataKey::PoolCount)
            .unwrap_or(0);
        let mut pools: Vec<PoolInfo> = Vec::new(&env);
        for i in 0..count {
            if let Some(info) = env
                .storage()
                .persistent()
                .get::<_, PoolInfo>(&DataKey::Pool(i))
            {
                pools.push_back(info);
            }
        }
        pools
    }
}
