use laravel::model::{create, update};
use laravel::queue::{Queueable, job};

use crate::models::{ProviderConfig, WorkerHeartbeat};
use crate::services::reconciliation::expire_overdue_payments;

#[derive(Queueable)]
pub struct ExpireOverduePayments;

#[job]
impl ExpireOverduePayments {
    pub async fn handle(self) -> laravel::Result<()> {
        let expired = expire_overdue_payments(None).await?;
        upsert_heartbeat("expire_overdue_payments", "healthy", &format!("expired={expired}")).await?;
        Ok(())
    }
}

#[derive(Queueable)]
pub struct PollPaymentMutations;

#[job]
impl PollPaymentMutations {
    pub async fn handle(self) -> laravel::Result<()> {
        let now = laravel::now().timestamp();
        let configs = ProviderConfig::query()
            .filter(ProviderConfig::is_enabled.eq(true))
            .get()
            .await?;

        let mut active_count = 0_u64;
        let mut cooldown_count = 0_u64;

        for cfg in configs {
            if cfg.cooldown_until.is_some_and(|until| until > now) {
                cooldown_count += 1;
                continue;
            }
            active_count += 1;
        }

        upsert_heartbeat(
            "poll_payment_mutations",
            "healthy",
            &format!("active={active_count},cooldown={cooldown_count}"),
        )
        .await?;

        Ok(())
    }
}

async fn upsert_heartbeat(worker_name: &str, status: &str, details: &str) -> laravel::Result<()> {
    let now = laravel::now().timestamp();
    if let Some(mut existing) = WorkerHeartbeat::query()
        .filter(WorkerHeartbeat::worker_name.eq(worker_name))
        .first()
        .await?
    {
        update!(existing {
            status: status,
            last_seen_at: now,
            details: Some(details),
        })
        .await?;
    } else {
        create!(WorkerHeartbeat {
            worker_name,
            status,
            last_seen_at: now,
            details: Some(details),
        })
        .await?;
    }

    Ok(())
}
