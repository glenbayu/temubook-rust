use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::{User, UserRole};

#[model(table = "merchants")]
pub struct Merchant {
    pub id: i64,
    pub public_id: String,
    pub business_id: Option<i64>,
    pub name: String,
    #[default]
    pub provider: String,
    #[default]
    pub status: String,
    #[default]
    pub collection_mode: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct MerchantPolicy;

#[policy]
impl MerchantPolicy {
    pub fn manage(user: &User) -> Access {
        if !user.is_active || user.business_id.is_none() || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat mengelola metode pembayaran.");
        }

        Access::allow()
    }
}

#[model(table = "merchant_qris")]
pub struct MerchantQris {
    pub id: i64,
    pub merchant_id: i64,
    pub static_qris: String,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "payments")]
pub struct Payment {
    pub id: i64,
    pub public_id: String,
    pub merchant_id: i64,
    pub business_id: i64,
    pub booking_id: Option<i64>,
    pub order_id: String,
    pub base_amount: i64,
    pub unique_amount: i64,
    #[default]
    pub status: String,
    pub qr_payload: String,
    pub idempotency_key: String,
    pub expires_at: Timestamp,
    pub paid_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "payment_transactions")]
pub struct PaymentTransaction {
    pub id: i64,
    pub merchant_id: i64,
    pub payment_id: Option<i64>,
    pub provider: String,
    pub provider_transaction_id: String,
    pub amount: i64,
    pub transaction_time: Timestamp,
    #[default]
    pub status: String,
    pub raw_data: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "provider_configs")]
pub struct ProviderConfig {
    pub id: i64,
    pub merchant_id: i64,
    pub provider: String,
    #[default]
    pub is_enabled: bool,
    pub cooldown_until: Option<Timestamp>,
    pub last_error: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "provider_credentials")]
pub struct ProviderCredential {
    pub id: i64,
    pub merchant_id: i64,
    pub provider: String,
    pub client_id: Option<String>,
    pub public_key_pem: Option<String>,
    pub secret_ref: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "worker_heartbeats")]
pub struct WorkerHeartbeat {
    pub id: i64,
    pub worker_name: String,
    pub status: String,
    pub last_seen_at: Timestamp,
    pub details: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "audit_logs")]
pub struct AuditLog {
    pub id: i64,
    pub business_id: Option<i64>,
    pub actor_user_id: Option<i64>,
    pub action: String,
    pub entity_type: String,
    pub entity_id: String,
    pub details: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
