use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{Booking, BookingPolicy, BookingSource, BookingStatus, Customer, Service, Staff, User, UserRole};
use crate::services::TenantContext;
use crate::services::availability::normalize_timezone;
use crate::services::booking::{CreateBookingInput, create_booking};

#[laravel::query]
pub struct BookingFilters {
    pub date_from: Option<String>,
    pub date_to: Option<String>,
    pub staff_id: Option<i64>,
    pub status: Option<String>,
    pub search: Option<String>,
}

#[laravel::input]
#[validate(authorize(BookingPolicy::create))]
pub struct ManualBookingInput {
    #[validate(required, min_value(1))]
    pub service_id: i64,
    pub staff_id: Option<String>,
    #[validate(required, regex(r"\A\d{4}-\d{2}-\d{2}\z"))]
    pub date: String,
    #[validate(required, max_length(64))]
    pub start_at: String,
    #[validate(required, min_length(2), max_length(150))]
    pub customer_name: String,
    #[validate(required, regex(r"\A(\+?62|08)[0-9]{8,13}\z"))]
    pub customer_phone: String,
    #[validate(email, max_length(190))]
    pub customer_email: Option<String>,
    #[validate(max_length(1000))]
    pub customer_notes: Option<String>,
    #[validate(max_length(1000))]
    pub internal_notes: Option<String>,
    #[validate(one_of("pending", "confirmed", "completed"))]
    pub status: Option<String>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<BookingFilters>,
) -> laravel::Result<Page> {
    user.authorize(BookingPolicy::view_any, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;
    let tz = normalize_timezone(&ctx.business.timezone);

    let staff_list = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id))
        .order_by(Staff::name)
        .get()
        .await?;
    let staff_names: HashMap<i64, String> = staff_list.iter().map(|s| (s.id, s.name.clone())).collect();

    let customers = Customer::query()
        .filter(Customer::business_id.eq(ctx.business.id))
        .get()
        .await?;
    let customer_map: HashMap<i64, (String, String)> =
        customers.into_iter().map(|c| (c.id, (c.name, c.phone))).collect();

    let mut bookings = if ctx.user.role == UserRole::Staff {
        if let Some(staff_profile) = staff_list.iter().find(|s| s.user_id == Some(ctx.user.id)) {
            Booking::query()
                .filter(Booking::business_id.eq(ctx.business.id) & Booking::staff_id.eq(staff_profile.id))
                .latest(Booking::start_at)
                .get()
                .await?
        } else {
            Vec::new()
        }
    } else {
        Booking::query()
            .filter(Booking::business_id.eq(ctx.business.id))
            .latest(Booking::start_at)
            .get()
            .await?
    };

    let date_from = filters
        .date_from
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .and_then(|s| laravel::time::civil::Date::strptime("%Y-%m-%d", s).ok())
        .and_then(|d| d.at(0, 0, 0, 0).in_tz(tz).ok())
        .map(|z| z.timestamp());

    let date_to = filters
        .date_to
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .and_then(|s| laravel::time::civil::Date::strptime("%Y-%m-%d", s).ok())
        .and_then(|d| d.at(23, 59, 59, 999_999_999).in_tz(tz).ok())
        .map(|z| z.timestamp());

    let status_filter = filters.status.as_deref().map(str::trim).filter(|s| !s.is_empty());

    let search_lower = filters
        .search
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_lowercase);

    bookings.retain(|b| {
        if let Some(from) = date_from
            && b.start_at < from
        {
            return false;
        }
        if let Some(to) = date_to
            && b.start_at > to
        {
            return false;
        }
        if ctx.user.role == UserRole::Owner
            && let Some(sid) = filters.staff_id
            && b.staff_id != sid
        {
            return false;
        }
        if let Some(st) = status_filter {
            let current = match b.status {
                BookingStatus::Pending => "pending",
                BookingStatus::Confirmed => "confirmed",
                BookingStatus::Completed => "completed",
                BookingStatus::Cancelled => "cancelled",
                BookingStatus::NoShow => "no_show",
            };
            if current != st {
                return false;
            }
        }
        if let Some(ref q) = search_lower {
            let (cname, cphone) = customer_map
                .get(&b.customer_id)
                .map(|(n, p)| (n.to_lowercase(), p.to_lowercase()))
                .unwrap_or_default();
            let matches_ref = b.booking_reference.to_lowercase().contains(q);
            let matches_name = cname.contains(q);
            let matches_phone = cphone.contains(q);
            if !matches_ref && !matches_name && !matches_phone {
                return false;
            }
        }
        true
    });

    let rows: Vec<serde_json::Value> = bookings
        .into_iter()
        .map(|b| {
            let (customer_name, customer_phone) = customer_map
                .get(&b.customer_id)
                .cloned()
                .unwrap_or_else(|| ("Pelanggan".to_owned(), String::new()));
            let staff_name = staff_names.get(&b.staff_id).cloned().unwrap_or_else(|| "-".to_owned());

            serde_json::json!({
                "id": b.id,
                "booking_reference": b.booking_reference,
                "start_at": b.start_at,
                "end_at": b.end_at,
                "status": b.status,
                "dp_status": b.dp_status,
                "dp_amount_required": b.dp_amount_required,
                "price_snapshot": b.price_snapshot,
                "service_name_snapshot": b.service_name_snapshot,
                "duration_minutes_snapshot": b.duration_minutes_snapshot,
                "source": b.source,
                "customer_name": customer_name,
                "customer_phone": customer_phone,
                "staff_id": b.staff_id,
                "staff_name": staff_name,
            })
        })
        .collect();

    Ok(inertia::render(
        "Bookings/Index",
        props! {
            business => ctx.business,
            bookings => rows,
            staffList => staff_list,
            filters => serde_json::json!({
                "date_from": filters.date_from.unwrap_or_default(),
                "date_to": filters.date_to.unwrap_or_default(),
                "staff_id": filters.staff_id,
                "status": filters.status.unwrap_or_default(),
                "search": filters.search.unwrap_or_default(),
            }),
            canCreateManual => ctx.user.role == UserRole::Owner,
        },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(BookingPolicy::create, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let services = Service::query()
        .filter(Service::business_id.eq(ctx.business.id) & Service::is_active.eq(true))
        .order_by(Service::name)
        .get()
        .await?;

    let staff_list = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id) & Staff::is_active.eq(true))
        .order_by(Staff::name)
        .get()
        .await?;

    let tz = normalize_timezone(&ctx.business.timezone);
    let today = laravel::now()
        .timestamp()
        .in_tz(tz)
        .map(|z| z.strftime("%Y-%m-%d").to_string())
        .unwrap_or_else(|_| "2026-01-01".to_owned());

    Ok(inertia::render(
        "Bookings/New",
        props! {
            business => ctx.business,
            services,
            staffList => staff_list,
            today,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<ManualBookingInput>,
) -> laravel::Result<Redirect> {
    user.authorize(BookingPolicy::create, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let staff_id = match input
        .staff_id
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "any")
    {
        Some(raw) => match raw.parse::<i64>() {
            Ok(id) if id > 0 => Some(id),
            _ => invalid!(staff_id => "Staff yang dipilih tidak valid."),
        },
        None => None,
    };

    let initial_status = match input.status.as_deref() {
        Some("pending") => BookingStatus::Pending,
        Some("completed") => BookingStatus::Completed,
        _ => BookingStatus::Confirmed,
    };

    let booking = create_booking(
        CreateBookingInput {
            business: ctx.business,
            service_id: input.service_id,
            staff_id,
            date: input.date,
            start_at: input.start_at,
            customer_name: input.customer_name,
            customer_phone: input.customer_phone,
            customer_email: input.customer_email,
            customer_notes: input.customer_notes,
            internal_notes: input.internal_notes,
            source: BookingSource::Manual,
            initial_status,
        },
        None,
    )
    .await?;

    inertia::flash("toast", "Booking manual berhasil ditambahkan.")?;

    Ok(redirect!(show, &booking))
}

pub async fn show(Authenticated(user): Authenticated<User>, booking: Booking) -> laravel::Result<Page> {
    user.authorize(BookingPolicy::view, &booking).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let customer = Customer::query()
        .filter(Customer::business_id.eq(ctx.business.id) & Customer::id.eq(booking.customer_id))
        .first()
        .await?;

    let staff = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id) & Staff::id.eq(booking.staff_id))
        .first()
        .await?;

    let remaining_at_location =
        (booking.price_snapshot.clone() - booking.dp_amount_required.clone()).max(Decimal::from(0_i64));

    Ok(inertia::render(
        "Bookings/Show",
        props! {
            business => ctx.business,
            booking,
            customer,
            staff,
            remainingAtLocation => remaining_at_location,
        },
    ))
}
