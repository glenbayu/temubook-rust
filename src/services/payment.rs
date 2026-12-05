use std::collections::HashSet;
use std::sync::atomic::{AtomicU64, Ordering};

use laravel::db;
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::Dates;
use laravel::time::{Timestamp, ToSpan};
use laravel::validation::invalid;

use crate::models::{Booking, DpStatus, Merchant, MerchantQris, Payment};

static PAY_COUNTER: AtomicU64 = AtomicU64::new(1);

pub fn is_provider_allowed(collection_mode: &str, app_env: &str, allow_unofficial_in_prod: bool) -> bool {
    let is_prod = app_env.trim().eq_ignore_ascii_case("production");
    if !is_prod {
        return true;
    }

    let unofficial = matches!(collection_mode.trim(), "PRIVATE_WEB_DASHBOARD_API" | "MOCK");
    !unofficial || allow_unofficial_in_prod
}

pub fn crc16_ccitt(data: &[u8]) -> u16 {
    let mut crc: u16 = 0xFFFF;
    for &byte in data {
        crc ^= u16::from(byte) << 8;
        for _ in 0..8 {
            if (crc & 0x8000) != 0 {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc <<= 1;
            }
        }
    }
    crc
}

pub fn generate_dynamic_qris_payload(static_qris: &str, amount: i64) -> String {
    let trimmed = static_qris.trim();
    if trimmed.len() < 8 {
        return String::new();
    }

    let mut tlvs: Vec<(String, String)> = Vec::new();
    let mut idx = 0;
    let bytes = trimmed.as_bytes();
    while idx + 4 <= bytes.len() {
        let Ok(tag) = std::str::from_utf8(&bytes[idx..idx + 2]) else {
            break;
        };
        let Ok(len_str) = std::str::from_utf8(&bytes[idx + 2..idx + 4]) else {
            break;
        };
        let Ok(len) = len_str.parse::<usize>() else {
            break;
        };
        if idx + 4 + len > bytes.len() {
            break;
        }
        let Ok(val) = std::str::from_utf8(&bytes[idx + 4..idx + 4 + len]) else {
            break;
        };

        if tag != "54" && tag != "63" {
            let value = if tag == "01" && val == "11" {
                "12".to_owned()
            } else {
                val.to_owned()
            };
            tlvs.push((tag.to_owned(), value));
        }
        idx += 4 + len;
    }

    if tlvs.is_empty() {
        return String::new();
    }

    let amount_str = amount.max(1).to_string();
    let mut payload = String::new();
    let mut inserted_amount = false;

    for (tag, val) in tlvs {
        if !inserted_amount && tag.as_str() > "54" {
            payload.push_str(&format!("54{:02}{}", amount_str.len(), amount_str));
            inserted_amount = true;
        }
        payload.push_str(&format!("{tag}{:02}{val}", val.len()));
    }

    if !inserted_amount {
        payload.push_str(&format!("54{:02}{}", amount_str.len(), amount_str));
    }

    payload.push_str("6304");
    let crc = crc16_ccitt(payload.as_bytes());
    payload.push_str(&format!("{crc:04X}"));
    payload
}

pub async fn allocate_unique_amount(merchant_id: i64, base_amount: i64, now: Timestamp) -> laravel::Result<i64> {
    if base_amount <= 0 {
        invalid!(amount => "Nominal dasar pembayaran harus lebih dari 0.");
    }

    let Some(_locked) = Merchant::query()
        .filter(Merchant::id.eq(merchant_id))
        .lock_for_update()
        .first()
        .await?
    else {
        invalid!(merchant_id => "Merchant tidak ditemukan.");
    };

    let active_pending = Payment::query()
        .filter(Payment::merchant_id.eq(merchant_id) & Payment::status.eq("PENDING") & Payment::expires_at.gt(now))
        .get()
        .await?;

    let used_amounts: HashSet<i64> = active_pending.into_iter().map(|p| p.unique_amount).collect();

    for offset in 1..=500_i64 {
        let candidate = base_amount + offset;
        if !used_amounts.contains(&candidate) {
            return Ok(candidate);
        }
    }

    invalid!(amount => "Antrean nominal unik QRIS sedang penuh. Silakan coba beberapa menit lagi.")
}

pub async fn initiate_payment_for_booking(
    booking: &Booking,
    current_time: Option<Timestamp>,
) -> laravel::Result<Option<Payment>> {
    if booking.dp_amount_required <= Decimal::from(0_i64) || booking.dp_status != DpStatus::Unpaid {
        return Ok(None);
    }

    if let Some(ref existing_public_id) = booking.payment_id
        && booking.payment_status.as_deref() == Some("PENDING")
        && let Some(existing) = Payment::query()
            .filter(Payment::public_id.eq(existing_public_id.as_str()))
            .first()
            .await?
    {
        return Ok(Some(existing));
    }

    let Some(merchant) = Merchant::query()
        .filter(Merchant::business_id.eq(Some(booking.business_id)) & Merchant::status.eq("ACTIVE"))
        .first()
        .await?
    else {
        return Ok(None);
    };

    let qris = MerchantQris::query()
        .filter(MerchantQris::merchant_id.eq(merchant.id) & MerchantQris::is_active.eq(true))
        .first()
        .await?;

    let base_amount = decimal_to_rupiah_i64(&booking.dp_amount_required);
    if base_amount <= 0 {
        return Ok(None);
    }

    let now = current_time.unwrap_or_else(|| laravel::now().timestamp());
    let expires_at = now.plus(15.minutes());
    let seq = PAY_COUNTER.fetch_add(1, Ordering::Relaxed);
    let nanos = now.as_nanosecond().unsigned_abs() as u64;
    let public_id = format!("pay_{:012x}_{:04x}", nanos & 0xFFFF_FFFF_FFFF, seq & 0xFFFF);
    let idempotency_key = format!("bk-pay-{}-{}", booking.id, booking.booking_reference);
    let inv_ref = format!("INV-{}", booking.booking_reference);
    let booking_id = booking.id;
    let business_id = booking.business_id;
    let order_id = booking.booking_reference.clone();

    db::transaction(async |_| {
        if let Some(existing) = Payment::query()
            .filter(Payment::idempotency_key.eq(&idempotency_key))
            .first()
            .await?
        {
            return Ok(Some(existing));
        }

        let unique_amount = allocate_unique_amount(merchant.id, base_amount, now).await?;
        let qr_payload = qris
            .as_ref()
            .map(|q| generate_dynamic_qris_payload(&q.static_qris, unique_amount))
            .unwrap_or_default();

        let payment = create!(Payment {
            public_id: &public_id,
            merchant_id: merchant.id,
            business_id,
            booking_id: Some(booking_id),
            order_id: &order_id,
            base_amount,
            unique_amount,
            status: "PENDING",
            qr_payload: &qr_payload,
            idempotency_key: &idempotency_key,
            expires_at,
        })
        .await?;

        if let Some(mut booking_row) = Booking::query()
            .filter(Booking::id.eq(booking_id) & Booking::business_id.eq(business_id))
            .first()
            .await?
        {
            update!(booking_row {
                payment_id: Some(payment.public_id.as_str()),
                payment_reference: Some(inv_ref.as_str()),
                payment_status: Some("PENDING"),
                payment_qris_payload: Some(qr_payload.as_str()),
            })
            .await?;
        }

        Ok(Some(payment))
    })
    .await
}

fn decimal_to_rupiah_i64(amount: &Decimal) -> i64 {
    let rounded = amount.round(0).to_string();
    let integer_part = rounded.split('.').next().unwrap_or("0");
    integer_part.parse::<i64>().unwrap_or(0)
}
