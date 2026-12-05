use std::collections::HashMap;

use laravel::http::{Json, StatusCode};
use laravel::inertia::{self, Page, props};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::routing::Params;
use laravel::validation::{ValidRequest, invalid};

use crate::models::{
    Booking, BookingSource, BookingStatus, Business, Customer, DpStatus, Service, Staff, StaffService,
};
use crate::services::availability::{get_available_slots, normalize_timezone};
use crate::services::booking::{CreateBookingInput, calculate_dp, create_booking};
use crate::services::payment::initiate_payment_for_booking;

#[laravel::query]
pub struct AvailabilityQuery {
    #[default = 0]
    pub service_id: i64,
    #[default]
    pub date: String,
    pub staff_id: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct PublicBookingInput {
    #[validate(required, min_value(1))]
    pub service_id: i64,
    pub staff_id: Option<String>,
    #[validate(required, regex(r"\A\d{4}-\d{2}-\d{2}\z"))]
    pub date: String,
    #[validate(required, max_length(64))]
    pub start_at: String,
    pub end_at: Option<String>,
    #[validate(required, min_length(2), max_length(150), regex(r"\A[a-zA-Z\s]+\z"))]
    pub customer_name: String,
    #[validate(required, regex(r"\A(\+?62|08)[0-9]{8,13}\z"))]
    pub customer_phone: String,
    #[validate(email, max_length(190))]
    pub customer_email: Option<String>,
    #[validate(max_length(1000))]
    pub customer_notes: Option<String>,
}

pub async fn index(Params(slug): Params<String>) -> laravel::Result<Page> {
    let business = find_active_business(&slug).await?;
    let services = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::is_active.eq(true))
        .order_by(Service::name)
        .get()
        .await?;

    let staff = Staff::query()
        .filter(Staff::business_id.eq(business.id) & Staff::is_active.eq(true))
        .order_by(Staff::name)
        .get()
        .await?;

    let links = StaffService::query()
        .filter(StaffService::business_id.eq(business.id))
        .get()
        .await?;

    let staff_map: HashMap<i64, &Staff> = staff.iter().map(|s| (s.id, s)).collect();
    let mut staff_by_service: HashMap<i64, Vec<&Staff>> = HashMap::new();
    for svc in &services {
        let mut assigned = Vec::new();
        for link in &links {
            if link.service_id == svc.id
                && let Some(&member) = staff_map.get(&link.staff_id)
                && !assigned.iter().any(|s: &&Staff| s.id == member.id)
            {
                assigned.push(member);
            }
        }
        staff_by_service.insert(svc.id, assigned);
    }

    let tz = normalize_timezone(&business.timezone);
    let today = laravel::now()
        .timestamp()
        .in_tz(tz)
        .map(|z| z.strftime("%Y-%m-%d").to_string())
        .unwrap_or_else(|_| "2026-01-01".to_owned());

    Ok(inertia::render(
        "PublicBooking/Index",
        props! {
            business,
            services,
            staff,
            staffByService => staff_by_service,
            today,
        },
    ))
}

pub async fn availability(
    Params(slug): Params<String>,
    Query(query): Query<AvailabilityQuery>,
) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    let Some(business) = Business::query()
        .filter(Business::slug.eq(slug) & Business::is_active.eq(true))
        .first()
        .await?
    else {
        return Ok((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "ok": false,
                "success": false,
                "error": "Bisnis tidak ditemukan.",
                "slots": [],
            })),
        ));
    };

    if query.service_id <= 0 {
        return Ok((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({
                "ok": false,
                "success": false,
                "error": "Parameter service_id tidak valid.",
                "slots": [],
            })),
        ));
    }

    let date = query.date.trim();
    if laravel::time::civil::Date::strptime("%Y-%m-%d", date).is_err() {
        return Ok((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({
                "ok": false,
                "success": false,
                "error": "Format tanggal tidak valid.",
                "slots": [],
            })),
        ));
    }

    let Some(_service) = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::id.eq(query.service_id) & Service::is_active.eq(true))
        .first()
        .await?
    else {
        return Ok((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({
                "ok": false,
                "success": false,
                "error": "Layanan yang dipilih tidak valid atau tidak aktif.",
                "slots": [],
            })),
        ));
    };

    let staff_id = match parse_optional_staff_id(query.staff_id.as_deref()) {
        Ok(id) => id,
        Err(msg) => {
            return Ok((
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(serde_json::json!({
                    "ok": false,
                    "success": false,
                    "error": msg,
                    "slots": [],
                })),
            ));
        }
    };

    if let Some(sid) = staff_id {
        let valid_staff = Staff::query()
            .filter(Staff::business_id.eq(business.id) & Staff::id.eq(sid) & Staff::is_active.eq(true))
            .exists()
            .await?;

        if !valid_staff {
            return Ok((
                StatusCode::UNPROCESSABLE_ENTITY,
                Json(serde_json::json!({
                    "ok": false,
                    "success": false,
                    "error": "Staff yang dipilih tidak valid atau tidak aktif.",
                    "slots": [],
                })),
            ));
        }
    }

    let slots = get_available_slots(&business, query.service_id, date, staff_id, None).await?;

    Ok((
        StatusCode::OK,
        Json(serde_json::json!({
            "ok": true,
            "success": true,
            "date": date,
            "timezone": normalize_timezone(&business.timezone),
            "slots": slots,
        })),
    ))
}

pub async fn review(Params(slug): Params<String>, input: ValidRequest<PublicBookingInput>) -> laravel::Result<Page> {
    let limit = Limit::per_minute(15);
    let key = format!("booking-review:{}", input.request().ip());
    rate_limit::hit(&key, limit).await?;
    rate_limit::check(&key, limit).await??;

    let business = find_active_business(&slug).await?;
    let Some(service) = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::id.eq(input.service_id) & Service::is_active.eq(true))
        .first()
        .await?
    else {
        invalid!(service_id => "Layanan yang dipilih tidak valid atau tidak aktif.");
    };

    let staff_id = match parse_optional_staff_id(input.staff_id.as_deref()) {
        Ok(id) => id,
        Err(msg) => invalid!(staff_id => msg),
    };

    let selected_staff = if let Some(sid) = staff_id {
        let Some(member) = Staff::query()
            .filter(Staff::business_id.eq(business.id) & Staff::id.eq(sid) & Staff::is_active.eq(true))
            .first()
            .await?
        else {
            invalid!(staff_id => "Staff yang dipilih tidak valid.");
        };
        Some(member)
    } else {
        None
    };

    let slots = get_available_slots(&business, service.id, &input.date, staff_id, None).await?;
    let Some(matching_slot) = slots.into_iter().find(|s| s.start_at == input.start_at.trim()) else {
        invalid!(start_at => "Slot waktu yang Anda pilih sudah tidak tersedia. Silakan pilih waktu lain.");
    };

    let (dp_amount_required, dp_status) = calculate_dp(&business, &service.price, BookingSource::Public);
    let remaining_at_location = (service.price.clone() - dp_amount_required.clone()).max(Decimal::from(0_i64));

    Ok(inertia::render(
        "PublicBooking/Review",
        props! {
            business,
            bookingIntent => serde_json::json!({
                "service": service,
                "staff": selected_staff,
                "is_any_staff": staff_id.is_none(),
                "staff_id": staff_id,
                "date": input.date.trim(),
                "start_at": matching_slot.start_at,
                "end_at": matching_slot.end_at,
                "formatted_time": matching_slot.formatted_time,
                "dp_amount_required": dp_amount_required,
                "dp_status": dp_status,
                "remaining_at_location": remaining_at_location,
                "customer": {
                    "name": input.customer_name.trim(),
                    "phone": input.customer_phone.trim(),
                    "email": input.customer_email.as_deref().map(str::trim).unwrap_or(""),
                    "notes": input.customer_notes.as_deref().map(str::trim).unwrap_or(""),
                },
            }),
        },
    ))
}

pub async fn store(Params(slug): Params<String>, input: ValidRequest<PublicBookingInput>) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(6);
    let key = format!("booking-book:{}", input.request().ip());
    rate_limit::hit(&key, limit).await?;
    rate_limit::check(&key, limit).await??;

    let business = find_active_business(&slug).await?;
    let staff_id = match parse_optional_staff_id(input.staff_id.as_deref()) {
        Ok(id) => id,
        Err(msg) => invalid!(staff_id => msg),
    };

    let booking = create_booking(
        CreateBookingInput {
            business,
            service_id: input.service_id,
            staff_id,
            date: input.date.clone(),
            start_at: input.start_at.clone(),
            customer_name: input.customer_name.clone(),
            customer_phone: input.customer_phone.clone(),
            customer_email: input.customer_email.clone(),
            customer_notes: input.customer_notes.clone(),
            internal_notes: None,
            source: BookingSource::Public,
            initial_status: BookingStatus::Pending,
        },
        None,
    )
    .await?;

    if booking.dp_amount_required > Decimal::from(0_i64) && booking.dp_status == DpStatus::Unpaid {
        let _ = initiate_payment_for_booking(&booking, None).await;
    }

    inertia::flash("toast", "Booking berhasil dibuat!")?;

    Ok(Redirect::to(format!(
        "/b/{slug}/confirmation/{}",
        booking.booking_reference
    )))
}

pub async fn confirmation(Params((slug, reference)): Params<(String, String)>) -> laravel::Result<Page> {
    let business = find_active_business(&slug).await?;
    let Some(booking) = Booking::query()
        .filter(Booking::business_id.eq(business.id) & Booking::booking_reference.eq(reference.trim()))
        .first()
        .await?
    else {
        laravel::abort!(404);
    };

    let customer = Customer::query()
        .filter(Customer::business_id.eq(business.id) & Customer::id.eq(booking.customer_id))
        .first()
        .await?;

    let staff = Staff::query()
        .filter(Staff::business_id.eq(business.id) & Staff::id.eq(booking.staff_id))
        .first()
        .await?;

    let remaining_at_location =
        (booking.price_snapshot.clone() - booking.dp_amount_required.clone()).max(Decimal::from(0_i64));

    Ok(inertia::render(
        "PublicBooking/Confirmation",
        props! {
            business,
            booking,
            customer,
            staff,
            remainingAtLocation => remaining_at_location,
        },
    ))
}

pub async fn payment_status(
    Params((slug, reference)): Params<(String, String)>,
) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    let Some(business) = Business::query()
        .filter(Business::slug.eq(slug) & Business::is_active.eq(true))
        .first()
        .await?
    else {
        return Ok((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "success": false,
                "message": "Bisnis tidak ditemukan.",
            })),
        ));
    };

    let Some(booking) = Booking::query()
        .filter(Booking::business_id.eq(business.id) & Booking::booking_reference.eq(reference.trim()))
        .first()
        .await?
    else {
        return Ok((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "success": false,
                "message": "Booking tidak ditemukan.",
            })),
        ));
    };

    let is_paid = booking.dp_status == DpStatus::Paid
        || booking
            .payment_status
            .as_deref()
            .is_some_and(|s| s.eq_ignore_ascii_case("PAID"));
    let is_confirmed = matches!(booking.status, BookingStatus::Confirmed | BookingStatus::Completed);

    Ok((
        StatusCode::OK,
        Json(serde_json::json!({
            "success": true,
            "booking_status": booking.status,
            "dp_status": booking.dp_status,
            "payment_status": booking.payment_status.unwrap_or_else(|| "PENDING".to_owned()),
            "is_paid": is_paid,
            "is_confirmed": is_confirmed,
        })),
    ))
}

async fn find_active_business(slug: &str) -> laravel::Result<Business> {
    let Some(business) = Business::query()
        .filter(Business::slug.eq(slug.trim()) & Business::is_active.eq(true))
        .first()
        .await?
    else {
        laravel::abort!(404);
    };

    Ok(business)
}

fn parse_optional_staff_id(raw: Option<&str>) -> Result<Option<i64>, &'static str> {
    let Some(raw) = raw.map(str::trim).filter(|s| !s.is_empty() && *s != "any") else {
        return Ok(None);
    };

    match raw.parse::<i64>() {
        Ok(id) if id > 0 => Ok(Some(id)),
        _ => Err("Staff yang dipilih tidak valid."),
    }
}
