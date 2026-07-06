#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, token, Address, Env};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    WrongStatus = 4,
    InvalidAmount = 5,
    NoFunds = 6,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Status {
    Pending,
    Funded,
    Completed,
    Disputed,
    Refunded,
}

#[contracttype]
#[derive(Clone)]
pub struct EscrowAgreement {
    pub client: Address,
    pub provider: Address,
    pub arbiter: Address,
    pub token: Address,
    pub amount: i128,
    pub status: Status,
    pub current_milestone: u32,
}

#[contracttype]
pub enum DataKey {
    Agreement,
}

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    pub fn initialize(
        env: Env,
        client: Address,
        provider: Address,
        arbiter: Address,
        token: Address,
    ) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Agreement) {
            return Err(Error::AlreadyInitialized);
        }

        client.require_auth();

        let agreement = EscrowAgreement {
            client,
            provider,
            arbiter,
            token,
            amount: 0,
            status: Status::Pending,
            current_milestone: 0,
        };

        env.storage().instance().set(&DataKey::Agreement, &agreement);
        env.storage().instance().extend_ttl(5000, 10000);

        Ok(())
    }

    pub fn deposit(env: Env, amount: i128) -> Result<(), Error> {
        let mut agreement: EscrowAgreement = env
            .storage()
            .instance()
            .get(&DataKey::Agreement)
            .ok_or(Error::NotInitialized)?;

        agreement.client.require_auth();

        if agreement.status != Status::Pending {
            return Err(Error::WrongStatus);
        }
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }

        let token_client = token::Client::new(&env, &agreement.token);
        token_client.transfer(&agreement.client, &env.current_contract_address(), &amount);

        agreement.amount = amount;
        agreement.status = Status::Funded;
        env.storage().instance().set(&DataKey::Agreement, &agreement);
        env.storage().instance().extend_ttl(5000, 10000);

        Ok(())
    }

    pub fn release_milestone(env: Env) -> Result<(), Error> {
        let mut agreement: EscrowAgreement = env
            .storage()
            .instance()
            .get(&DataKey::Agreement)
            .ok_or(Error::NotInitialized)?;

        agreement.client.require_auth();

        if agreement.status != Status::Funded {
            return Err(Error::WrongStatus);
        }
        if agreement.amount <= 0 {
            return Err(Error::NoFunds);
        }

        let token_client = token::Client::new(&env, &agreement.token);
        token_client.transfer(
            &env.current_contract_address(),
            &agreement.provider,
            &agreement.amount,
        );

        agreement.current_milestone += 1;
        agreement.status = Status::Completed;
        env.storage().instance().set(&DataKey::Agreement, &agreement);
        env.storage().instance().extend_ttl(5000, 10000);

        Ok(())
    }

    pub fn raise_dispute(env: Env, from: Address) -> Result<(), Error> {
        let mut agreement: EscrowAgreement = env
            .storage()
            .instance()
            .get(&DataKey::Agreement)
            .ok_or(Error::NotInitialized)?;

        if agreement.status != Status::Funded {
            return Err(Error::WrongStatus);
        }

        if from != agreement.client && from != agreement.provider {
            return Err(Error::Unauthorized);
        }
        from.require_auth();

        agreement.status = Status::Disputed;
        env.storage().instance().set(&DataKey::Agreement, &agreement);
        env.storage().instance().extend_ttl(5000, 10000);

        Ok(())
    }

    pub fn resolve_dispute(env: Env, allocation_to_provider: i128) -> Result<(), Error> {
        let mut agreement: EscrowAgreement = env
            .storage()
            .instance()
            .get(&DataKey::Agreement)
            .ok_or(Error::NotInitialized)?;

        agreement.arbiter.require_auth();

        if agreement.status != Status::Disputed {
            return Err(Error::WrongStatus);
        }
        if allocation_to_provider < 0 || allocation_to_provider > agreement.amount {
            return Err(Error::InvalidAmount);
        }

        let token_client = token::Client::new(&env, &agreement.token);

        if allocation_to_provider > 0 {
            token_client.transfer(
                &env.current_contract_address(),
                &agreement.provider,
                &allocation_to_provider,
            );
        }

        let refund = agreement.amount - allocation_to_provider;
        if refund > 0 {
            token_client.transfer(
                &env.current_contract_address(),
                &agreement.client,
                &refund,
            );
        }

        agreement.status = Status::Completed;
        env.storage().instance().set(&DataKey::Agreement, &agreement);
        env.storage().instance().extend_ttl(5000, 10000);

        Ok(())
    }

    pub fn get_agreement(env: Env) -> Result<EscrowAgreement, Error> {
        env.storage()
            .instance()
            .get(&DataKey::Agreement)
            .ok_or(Error::NotInitialized)
    }
}

#[cfg(test)]
mod test;
