use std::sync::atomic::{AtomicU64, Ordering};

use laravel::db;
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::Dates;
use laravel::time::{Timestamp, ToSpan};
use laravel::validation::invalid;

use crate::models::{
    BlockedTime, Booking, BookingSource, BookingStatus, Business, Customer, DpStatus, DpType, Service, Staff,
    StaffSchedule, StaffService,
};
use crate::services::availability::normalize_timezone;
use crate::services::staff_management::parse_business_datetime;

static REF_COUNTER: AtomicU64 = AtomicU64::new(1);

pub struct CreateBookingInput {
    pub business: Business,
    pub service_id: i64,
    pub staff_id: Option<i64>,
    pub date: String,
    pub start_at: String,
    pub customer_name: String,
    pub customer_phone: String,
    pub customer_email: Option<String>,
    pub customer_notes: Option<String>,
    pub internal_notes: Option<String>,
    pub source: BookingSource,
    pub initial_status: BookingStatus,
}

pub fn calculate_dp(business: &Business, service_price: &Decimal, source: BookingSource) -> (Decimal, DpStatus) {
    if !business.require_dp || source != BookingSource::Public {
        return (Decimal::from(0_i64), DpStatus::Waived);
    }

    let raw_dp = match business.dp_type {
        DpType::Percentage => ((business.dp_amount.clone() / Decimal::from(100_i64)) * service_price.clone()).round(2),
        DpType::Fixed => business.dp_amount.clone(),
    };

    let zero = Decimal::from(0_i64);
    let dp_amount_required = raw_dp.max(zero.clone()).min(service_price.clone());
    if dp_amount_required > zero {
        (dp_amount_required, DpStatus::Unpaid)
    } else {
        (zero, DpStatus::Waived)
    }
}

pub async fn create_booking(input: CreateBookingInput, current_time: Option<Timestamp>) -> laravel::Result<Booking> {
    let business = input.business;
    if !business.is_active {
        invalid!(service_id => "Bisnis tidak ditemukan atau sedang nonaktif.");
    }

    let tz = normalize_timezone(&business.timezone);

    let Some(service) = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::id.eq(input.service_id) & Service::is_active.eq(true))
        .first()
        .await?
    else {
        invalid!(service_id => "Layanan yang dipilih tidak valid atau tidak aktif.");
    };

    if service.duration_minutes <= 0 {
        invalid!(service_id => "Durasi layanan tidak valid.");
    }

    let combined = if input.start_at.contains('T') {
        input.start_at.trim().to_owned()
    } else {
        format!("{} {}", input.date.trim(), input.start_at.trim())
    };

    let Some(start_at) = parse_business_datetime(&combined, tz) else {
        invalid!(start_at => "Format waktu mulai tidak valid.");
    };

    let now = current_time.unwrap_or_else(|| laravel::now().timestamp());
    if start_at < now {
        invalid!(start_at => "Waktu booking yang dipilih sudah berlalu.");
    }

    let end_at = start_at.plus(i64::from(service.duration_minutes).minutes());
    let Ok(start_local) = start_at.in_tz(tz) else {
        invalid!(start_at => "Zona waktu bisnis tidak valid.");
    };
    let Ok(end_local) = end_at.in_tz(tz) else {
        invalid!(start_at => "Zona waktu bisnis tidak valid.");
    };

    if start_local.date() != end_local.date() {
        invalid!(start_at => "Jadwal layanan tidak boleh melewati tengah malam.");
    }

    let day_of_week = start_local.weekday().to_monday_one_offset() as i16;
    let start_clock = start_local.time();
    let end_clock = end_local.time();

    let candidate_staff_ids: Vec<i64> = if let Some(requested_staff_id) = input.staff_id {
        let Some(staff) = Staff::query()
            .filter(Staff::business_id.eq(business.id) & Staff::id.eq(requested_staff_id) & Staff::is_active.eq(true))
            .first()
            .await?
        else {
            invalid!(staff_id => "Staff yang dipilih tidak ditemukan atau tidak aktif.");
        };

        let assigned = StaffService::query()
            .filter(
                StaffService::business_id.eq(business.id)
                    & StaffService::staff_id.eq(staff.id)
                    & StaffService::service_id.eq(service.id),
            )
            .exists()
            .await?;

        if !assigned {
            invalid!(staff_id => "Staff yang dipilih tidak melayani layanan tersebut.");
        }

        vec![staff.id]
    } else {
        let links = StaffService::query()
            .filter(StaffService::business_id.eq(business.id) & StaffService::service_id.eq(service.id))
            .get()
            .await?;

        let assigned_ids: Vec<i64> = links.into_iter().map(|l| l.staff_id).collect();
        if assigned_ids.is_empty() {
            invalid!(staff_id => "Tidak ada staff yang tersedia untuk layanan ini.");
        }

        Staff::query()
            .filter(Staff::business_id.eq(business.id) & Staff::is_active.eq(true) & Staff::id.is_in(&assigned_ids))
            .order_by(Staff::id)
            .get()
            .await?
            .into_iter()
            .map(|s| s.id)
            .collect()
    };

    if candidate_staff_ids.is_empty() {
        invalid!(staff_id => "Tidak ada staff yang tersedia untuk layanan ini.");
    }

    let (dp_amount_required, dp_status) = calculate_dp(&business, &service.price, input.source);
    let booking_reference = generate_booking_reference(now, tz);
    let customer_name = input.customer_name.trim().to_owned();
    let customer_phone = input.customer_phone.trim().to_owned();
    let customer_email = input
        .customer_email
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_owned);
    let customer_notes = input
        .customer_notes
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_owned);
    let internal_notes = input
        .internal_notes
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_owned);

    let active_statuses = [
        BookingStatus::Pending,
        BookingStatus::Confirmed,
        BookingStatus::Completed,
        BookingStatus::NoShow,
    ];

    db::transaction(async |_| {
        let mut chosen_staff_id = None;

        for candidate_id in &candidate_staff_ids {
            // Row-level lock on candidate staff prevents concurrent double-booking of the same slot.
            let Some(_locked_staff) = Staff::query()
                .filter(Staff::business_id.eq(business.id) & Staff::id.eq(*candidate_id) & Staff::is_active.eq(true))
                .lock_for_update()
                .first()
                .await?
            else {
                continue;
            };

            let schedules = StaffSchedule::query()
                .filter(
                    StaffSchedule::business_id.eq(business.id)
                        & StaffSchedule::staff_id.eq(*candidate_id)
                        & StaffSchedule::day_of_week.eq(day_of_week)
                        & StaffSchedule::is_active.eq(true),
                )
                .get()
                .await?;

            let fits_schedule = schedules
                .iter()
                .any(|s| start_clock >= s.start_time && end_clock <= s.end_time);
            if !fits_schedule {
                continue;
            }

            let has_blocked_time = BlockedTime::query()
                .filter(
                    BlockedTime::business_id.eq(business.id)
                        & BlockedTime::start_at.lt(end_at)
                        & BlockedTime::end_at.gt(start_at)
                        & (BlockedTime::staff_id.is_null() | BlockedTime::staff_id.eq(*candidate_id)),
                )
                .exists()
                .await?;
            if has_blocked_time {
                continue;
            }

            let has_conflict = Booking::query()
                .filter(
                    Booking::business_id.eq(business.id)
                        & Booking::staff_id.eq(*candidate_id)
                        & Booking::status.is_in(active_statuses)
                        & Booking::start_at.lt(end_at)
                        & Booking::end_at.gt(start_at),
                )
                .exists()
                .await?;
            if has_conflict {
                continue;
            }

            chosen_staff_id = Some(*candidate_id);
            break;
        }

        let Some(staff_id) = chosen_staff_id else {
            invalid!(start_at => "Maaf, jadwal tersebut baru saja diambil. Silakan pilih waktu lain.");
        };

        let customer =
            find_or_create_customer(business.id, &customer_name, &customer_phone, customer_email.as_deref()).await?;

        create!(Booking {
            business_id: business.id,
            customer_id: customer.id,
            service_id: service.id,
            staff_id,
            booking_reference: &booking_reference,
            start_at,
            end_at,
            status: input.initial_status,
            service_name_snapshot: &service.name,
            duration_minutes_snapshot: service.duration_minutes,
            price_snapshot: service.price,
            dp_amount_required,
            dp_status,
            customer_notes: customer_notes.as_deref(),
            internal_notes: internal_notes.as_deref(),
            source: input.source,
        })
        .await
    })
    .await
}

async fn find_or_create_customer(
    business_id: i64,
    name: &str,
    phone: &str,
    email: Option<&str>,
) -> laravel::Result<Customer> {
    if let Some(mut existing) = Customer::query()
        .filter(Customer::business_id.eq(business_id) & Customer::phone.eq(phone))
        .first()
        .await?
    {
        if existing.name != name || (email.is_some() && existing.email.as_deref() != email) {
            let next_email = email.map(str::to_owned).or_else(|| existing.email.clone());
            update!(existing {
                name: name,
                email: next_email.as_deref(),
            })
            .await?;
        }
        return Ok(existing);
    }

    create!(Customer {
        business_id,
        name,
        phone,
        email,
    })
    .await
}

fn generate_booking_reference(now: Timestamp, tz: &str) -> String {
    let date_part = now
        .in_tz(tz)
        .map(|z| z.strftime("%Y%m%d").to_string())
        .unwrap_or_else(|_| "00000000".to_owned());
    let seq = REF_COUNTER.fetch_add(1, Ordering::Relaxed);
    let nanos = now.as_nanosecond().unsigned_abs() as u64;
    let code = (nanos ^ seq.wrapping_mul(0x9E37_79B9_7F4A_7C15)) % 0xFF_FFFF;
    format!("TB-{date_part}-{code:06X}")
}
