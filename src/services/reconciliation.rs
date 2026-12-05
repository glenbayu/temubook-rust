use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::Dates;
use laravel::time::{Timestamp, ToSpan};

use crate::models::{AuditLog, Booking, BookingStatus, DpStatus, Payment, ProcessedWebhookEvent, ProviderConfig};

pub async fn reconcile_payment_event(
    event_id: &str,
    event_type: &str,
    payment_id: i64,
    payload_hash: &str,
    now: Option<Timestamp>,
) -> laravel::Result<bool> {
    let ts = now.unwrap_or_else(|| laravel::now().timestamp());

    db::transaction(async |_| {
        let already_processed = ProcessedWebhookEvent::query()
            .filter(ProcessedWebhookEvent::event_id.eq(event_id))
            .exists()
            .await?;
        if already_processed {
            return Ok(false);
        }

        let Some(mut payment) = Payment::query()
            .filter(Payment::id.eq(payment_id))
            .lock_for_update()
            .first()
            .await?
        else {
            return Ok(false);
        };

        create!(ProcessedWebhookEvent {
            event_id,
            event_type,
            payload_hash,
            status: "processed",
            received_at: ts,
            processed_at: Some(ts),
        })
        .await?;

        if payment.status != "PAID" {
            update!(payment {
                status: "PAID",
                paid_at: Some(ts),
            })
            .await?;
        }

        if let Some(booking_id) = payment.booking_id
            && let Some(mut booking) = Booking::query()
                .filter(Booking::id.eq(booking_id) & Booking::business_id.eq(payment.business_id))
                .lock_for_update()
                .first()
                .await?
        {
            let next_status = if booking.status == BookingStatus::Pending {
                BookingStatus::Confirmed
            } else {
                booking.status
            };

            update!(booking {
                dp_status: DpStatus::Paid,
                status: next_status,
                payment_status: Some("PAID"),
                paid_at: Some(booking.paid_at.unwrap_or(ts)),
            })
            .await?;

            create!(AuditLog {
                business_id: Some(payment.business_id),
                actor_user_id: None,
                action: "payment.reconciled",
                entity_type: "booking",
                entity_id: booking.id.to_string(),
                details: Some(event_id),
            })
            .await?;
        }

        Ok(true)
    })
    .await
}

pub async fn expire_overdue_payments(current_time: Option<Timestamp>) -> laravel::Result<u64> {
    let now = current_time.unwrap_or_else(|| laravel::now().timestamp());
    let overdue = Payment::query()
        .filter(Payment::status.eq("PENDING") & Payment::expires_at.le(now))
        .get()
        .await?;

    let mut expired_count = 0_u64;
    for item in overdue {
        let payment_id = item.id;
        let updated = db::transaction(async |_| {
            let Some(mut payment) = Payment::query()
                .filter(Payment::id.eq(payment_id) & Payment::status.eq("PENDING"))
                .lock_for_update()
                .first()
                .await?
            else {
                return Ok(false);
            };

            update!(payment { status: "EXPIRED" }).await?;

            if let Some(booking_id) = payment.booking_id
                && let Some(mut booking) = Booking::query()
                    .filter(Booking::id.eq(booking_id) & Booking::business_id.eq(payment.business_id))
                    .lock_for_update()
                    .first()
                    .await?
                && booking.status == BookingStatus::Pending
                && booking.dp_status == DpStatus::Unpaid
            {
                update!(booking {
                    status: BookingStatus::Cancelled,
                    payment_status: Some("EXPIRED"),
                })
                .await?;
            }

            Ok(true)
        })
        .await?;

        if updated {
            expired_count += 1;
        }
    }

    Ok(expired_count)
}

pub async fn record_provider_auth_expired(
    mut config: ProviderConfig,
    current_time: Option<Timestamp>,
) -> laravel::Result<ProviderConfig> {
    let now = current_time.unwrap_or_else(|| laravel::now().timestamp());
    let cooldown_until = now.plus(15.minutes());

    update!(config {
        cooldown_until: Some(cooldown_until),
        last_error: Some("AUTH_EXPIRED"),
    })
    .await?;

    Ok(config)
}
