use std::env;

use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{
    AuditLog, Merchant, MerchantPolicy, MerchantQris, Payment, ProviderConfig, ProviderCredential, User,
    WorkerHeartbeat,
};
use crate::services::TenantContext;
use crate::services::payment::is_provider_allowed;

#[laravel::input]
#[validate(authorize(MerchantPolicy::manage))]
pub struct StoreQrisInput {
    #[validate(required, min_length(20), max_length(2000))]
    pub static_qris: String,
}

#[laravel::input]
#[validate(authorize(MerchantPolicy::manage))]
pub struct StoreProviderInput {
    #[validate(required, one_of("STATIC_QRIS", "DANA_SNAP", "GOPAY_FEED"))]
    pub provider: String,
    #[validate(
        required,
        one_of(
            "MANUAL_TRANSFER",
            "STATIC_QRIS_RECONCILIATION",
            "OFFICIAL_PARTNER_API",
            "PRIVATE_WEB_DASHBOARD_API"
        )
    )]
    pub collection_mode: String,
    #[validate(max_length(190))]
    pub client_id: Option<String>,
    #[validate(max_length(4000))]
    pub public_key_pem: Option<String>,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(MerchantPolicy::manage, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let merchant = ensure_merchant(ctx.business.id, &ctx.business.name).await?;

    let active_qris = MerchantQris::query()
        .filter(MerchantQris::merchant_id.eq(merchant.id) & MerchantQris::is_active.eq(true))
        .first()
        .await?;

    let provider_configs = ProviderConfig::query()
        .filter(ProviderConfig::merchant_id.eq(merchant.id))
        .get()
        .await?;

    let provider_credentials = ProviderCredential::query()
        .filter(ProviderCredential::merchant_id.eq(merchant.id))
        .get()
        .await?;

    let recent_payments = Payment::query()
        .filter(Payment::business_id.eq(ctx.business.id))
        .latest(Payment::created_at)
        .limit(15)
        .get()
        .await?;

    let heartbeats = WorkerHeartbeat::query().get().await?;
    let audit_logs = AuditLog::query()
        .filter(AuditLog::business_id.eq(Some(ctx.business.id)))
        .latest(AuditLog::created_at)
        .limit(15)
        .get()
        .await?;

    Ok(inertia::render(
        "Payments/Index",
        props! {
            business => ctx.business,
            merchant,
            activeQris => active_qris,
            providerConfigs => provider_configs,
            providerCredentials => provider_credentials,
            recentPayments => recent_payments,
            heartbeats,
            auditLogs => audit_logs,
        },
    ))
}

pub async fn store_qris(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StoreQrisInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MerchantPolicy::manage, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;
    let merchant = ensure_merchant(ctx.business.id, &ctx.business.name).await?;

    let existing = MerchantQris::query()
        .filter(MerchantQris::merchant_id.eq(merchant.id) & MerchantQris::is_active.eq(true))
        .get()
        .await?;

    for mut row in existing {
        update!(row { is_active: false }).await?;
    }

    let qris = create!(MerchantQris {
        merchant_id: merchant.id,
        static_qris: input.static_qris.trim(),
        is_active: true,
    })
    .await?;

    create!(AuditLog {
        business_id: Some(ctx.business.id),
        actor_user_id: Some(user.id),
        action: "merchant.qris_updated",
        entity_type: "merchant_qris",
        entity_id: qris.id.to_string(),
        details: Some("Static QRIS diperbarui"),
    })
    .await?;

    inertia::flash("toast", "QRIS statis toko berhasil disimpan.")?;

    Ok(redirect!(index))
}

pub async fn store_provider(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StoreProviderInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MerchantPolicy::manage, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let app_env = env::var("APP_ENV").unwrap_or_else(|_| "local".to_owned());
    let allow_unofficial = env::var("ALLOW_UNOFFICIAL_PROVIDER_IN_PRODUCTION")
        .map(|v| v.eq_ignore_ascii_case("true") || v == "1")
        .unwrap_or(false);

    if !is_provider_allowed(&input.collection_mode, &app_env, allow_unofficial) {
        invalid!(
            collection_mode => "Provider non-resmi dilarang aktif di mode production tanpa opt-in eksplisit."
        );
    }

    let mut merchant = ensure_merchant(ctx.business.id, &ctx.business.name).await?;
    update!(merchant {
        provider: input.provider.as_str(),
        collection_mode: input.collection_mode.as_str(),
    })
    .await?;

    if let Some(mut cfg) = ProviderConfig::query()
        .filter(ProviderConfig::merchant_id.eq(merchant.id) & ProviderConfig::provider.eq(&input.provider))
        .first()
        .await?
    {
        update!(cfg { is_enabled: true }).await?;
    } else {
        create!(ProviderConfig {
            merchant_id: merchant.id,
            provider: &input.provider,
            is_enabled: true,
        })
        .await?;
    }

    let client_id = input.client_id.as_deref().map(str::trim).filter(|s| !s.is_empty());
    let public_key_pem = input.public_key_pem.as_deref().map(str::trim).filter(|s| !s.is_empty());

    if client_id.is_some() || public_key_pem.is_some() {
        if let Some(mut cred) = ProviderCredential::query()
            .filter(ProviderCredential::merchant_id.eq(merchant.id) & ProviderCredential::provider.eq(&input.provider))
            .first()
            .await?
        {
            update!(cred {
                client_id: client_id,
                public_key_pem: public_key_pem,
            })
            .await?;
        } else {
            create!(ProviderCredential {
                merchant_id: merchant.id,
                provider: &input.provider,
                client_id,
                public_key_pem,
            })
            .await?;
        }
    }

    create!(AuditLog {
        business_id: Some(ctx.business.id),
        actor_user_id: Some(user.id),
        action: "merchant.provider_updated",
        entity_type: "merchant",
        entity_id: merchant.id.to_string(),
        details: Some(&input.provider),
    })
    .await?;

    inertia::flash("toast", "Konfigurasi metode pembayaran berhasil diperbarui.")?;

    Ok(redirect!(index))
}

async fn ensure_merchant(business_id: i64, business_name: &str) -> laravel::Result<Merchant> {
    if let Some(existing) = Merchant::query()
        .filter(Merchant::business_id.eq(Some(business_id)))
        .first()
        .await?
    {
        return Ok(existing);
    }

    let public_id = format!("mrc_{business_id}");
    create!(Merchant {
        public_id: &public_id,
        business_id: Some(business_id),
        name: business_name,
        provider: "STATIC_QRIS",
        status: "ACTIVE",
        collection_mode: "STATIC_QRIS_RECONCILIATION",
    })
    .await
}
