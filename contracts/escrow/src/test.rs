#![cfg(test)]

use crate::{EscrowContract, EscrowContractClient, Status};
use soroban_sdk::{testutils::Address as _, token, Address, Env};

#[allow(deprecated)]
fn create_mintable_token<'a>(
    env: &'a Env,
    admin: &Address,
) -> (Address, token::StellarAssetClient<'a>) {
    let asset = env.register_stellar_asset_contract(admin.clone());
    let client = token::StellarAssetClient::new(env, &asset);
    (asset, client)
}

fn install_escrow(env: &Env) -> Address {
    env.register_contract(None, EscrowContract {})
}

#[test]
fn test_initialize() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, _) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let agreement = escrow.get_agreement();
    assert_eq!(agreement.client, client);
    assert_eq!(agreement.provider, provider);
    assert_eq!(agreement.arbiter, arbiter);
    assert_eq!(agreement.token, token);
    assert_eq!(agreement.amount, 0);
    assert_eq!(agreement.status, Status::Pending);
    assert_eq!(agreement.current_milestone, 0);
}

#[test]
#[should_panic(expected = "Error(Contract, #1)")]
fn test_initialize_twice() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, _) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);
    escrow.initialize(&client, &provider, &arbiter, &token);
}

#[test]
fn test_deposit() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    token_admin.mint(&client, &deposit_amount);
    escrow.deposit(&deposit_amount);

    let agreement = escrow.get_agreement();
    assert_eq!(agreement.amount, deposit_amount);
    assert_eq!(agreement.status, Status::Funded);

    let contract_balance = token::Client::new(&env, &token).balance(&contract_id);
    assert_eq!(contract_balance, deposit_amount);
}

#[test]
fn test_release_milestone() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    token_admin.mint(&client, &deposit_amount);

    escrow.deposit(&deposit_amount);
    escrow.release_milestone();

    let agreement = escrow.get_agreement();
    assert_eq!(agreement.status, Status::Completed);
    assert_eq!(agreement.current_milestone, 1);

    let provider_balance = token::Client::new(&env, &token).balance(&provider);
    assert_eq!(provider_balance, deposit_amount);
}

#[test]
fn test_raise_dispute() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    token_admin.mint(&client, &deposit_amount);

    escrow.deposit(&deposit_amount);
    escrow.raise_dispute(&client);

    let agreement = escrow.get_agreement();
    assert_eq!(agreement.status, Status::Disputed);
}

#[test]
fn test_provider_raise_dispute() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    token_admin.mint(&client, &deposit_amount);

    escrow.deposit(&deposit_amount);
    escrow.raise_dispute(&provider);

    let agreement = escrow.get_agreement();
    assert_eq!(agreement.status, Status::Disputed);
}

#[test]
fn test_resolve_dispute_full_to_provider() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    token_admin.mint(&client, &deposit_amount);

    escrow.deposit(&deposit_amount);
    escrow.raise_dispute(&client);
    escrow.resolve_dispute(&deposit_amount);

    let provider_balance = token::Client::new(&env, &token).balance(&provider);
    let client_balance = token::Client::new(&env, &token).balance(&client);
    assert_eq!(provider_balance, deposit_amount);
    assert_eq!(client_balance, 0);
}

#[test]
fn test_resolve_dispute_split() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, token_admin) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);

    let deposit_amount: i128 = 1000_000000;
    let allocation: i128 = 600_000000;
    let refund = deposit_amount - allocation;

    token_admin.mint(&client, &deposit_amount);

    escrow.deposit(&deposit_amount);
    escrow.raise_dispute(&client);
    escrow.resolve_dispute(&allocation);

    let provider_balance = token::Client::new(&env, &token).balance(&provider);
    let client_balance = token::Client::new(&env, &token).balance(&client);
    assert_eq!(provider_balance, allocation);
    assert_eq!(client_balance, refund);
}

#[test]
#[should_panic(expected = "HostError")]
fn test_wrong_status_release() {
    let env = Env::default();
    env.mock_all_auths();

    let client = Address::generate(&env);
    let provider = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let (token, _) = create_mintable_token(&env, &arbiter);
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    escrow.initialize(&client, &provider, &arbiter, &token);
    escrow.release_milestone();
}

#[test]
fn test_get_agreement_not_initialized() {
    let env = Env::default();
    let contract_id = install_escrow(&env);
    let escrow = EscrowContractClient::new(&env, &contract_id);

    let result = escrow.try_get_agreement();
    assert!(result.is_err());
}
