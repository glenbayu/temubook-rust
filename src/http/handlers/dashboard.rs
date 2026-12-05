use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::ToSpan;

use crate::models::{Booking, BookingStatus, Customer, Service, Staff, User, UserRole};
use crate::services::TenantContext;
use crate::services::availability::normalize_timezone;

#[laravel::auth::page(home)]
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let ctx = TenantContext::resolve(&user).await?;
    let tz = normalize_timezone(&ctx.business.timezone);
    let now_ts = laravel::now().timestamp();

    let (today_start, today_end, week_start, week_end) = match now_ts.in_tz(tz) {
        Ok(local) => {
            let date = local.date();
            let days_from_monday = i64::from(date.weekday().to_monday_one_offset() - 1);
            let monday = date.checked_sub(days_from_monday.days()).unwrap_or(date);
            let sunday = monday.checked_add(6.days()).unwrap_or(date);

            let t_start = date.at(0, 0, 0, 0).in_tz(tz).map(|z| z.timestamp()).unwrap_or(now_ts);
            let t_end = date
                .at(23, 59, 59, 999_999_999)
                .in_tz(tz)
                .map(|z| z.timestamp())
                .unwrap_or(now_ts);
            let w_start = monday
                .at(0, 0, 0, 0)
                .in_tz(tz)
                .map(|z| z.timestamp())
                .unwrap_or(t_start);
            let w_end = sunday
                .at(23, 59, 59, 999_999_999)
                .in_tz(tz)
                .map(|z| z.timestamp())
                .unwrap_or(t_end);

            (t_start, t_end, w_start, w_end)
        }
        Err(_) => (now_ts, now_ts, now_ts, now_ts),
    };

    let services_count = Service::query()
        .filter(Service::business_id.eq(ctx.business.id) & Service::is_active.eq(true))
        .count()
        .await?;

    let staff_list = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id))
        .get()
        .await?;
    let staff_count = staff_list.iter().filter(|s| s.is_active).count() as u64;
    let staff_names: HashMap<i64, String> = staff_list.iter().map(|s| (s.id, s.name.clone())).collect();

    let all_bookings = if ctx.user.role == UserRole::Staff {
        if let Some(staff_profile) = staff_list.iter().find(|s| s.user_id == Some(ctx.user.id)) {
            Booking::query()
                .filter(Booking::business_id.eq(ctx.business.id) & Booking::staff_id.eq(staff_profile.id))
                .order_by(Booking::start_at)
                .get()
                .await?
        } else {
            Vec::new()
        }
    } else {
        Booking::query()
            .filter(Booking::business_id.eq(ctx.business.id))
            .order_by(Booking::start_at)
            .get()
            .await?
    };

    let mut today_count: u64 = 0;
    let mut week_count: u64 = 0;
    let mut pending_count: u64 = 0;
    let mut completed_count: u64 = 0;
    let mut estimated_revenue = Decimal::from(0_i64);

    for b in &all_bookings {
        if b.start_at >= today_start && b.start_at <= today_end {
            today_count += 1;
        }
        if b.start_at >= week_start && b.start_at <= week_end {
            week_count += 1;
        }
        if b.status == BookingStatus::Pending {
            pending_count += 1;
        }
        if b.status == BookingStatus::Completed {
            completed_count += 1;
        }
        if matches!(b.status, BookingStatus::Confirmed | BookingStatus::Completed) {
            estimated_revenue += b.price_snapshot.clone();
        }
    }

    let customers = Customer::query()
        .filter(Customer::business_id.eq(ctx.business.id))
        .get()
        .await?;
    let customer_map: HashMap<i64, (String, String)> =
        customers.into_iter().map(|c| (c.id, (c.name, c.phone))).collect();

    let upcoming: Vec<serde_json::Value> = all_bookings
        .iter()
        .filter(|b| b.start_at >= today_start && matches!(b.status, BookingStatus::Pending | BookingStatus::Confirmed))
        .take(8)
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
                "status": b.status,
                "dp_status": b.dp_status,
                "dp_amount_required": b.dp_amount_required,
                "service_name_snapshot": b.service_name_snapshot,
                "price_snapshot": b.price_snapshot,
                "customer_name": customer_name,
                "customer_phone": customer_phone,
                "staff_name": staff_name,
            })
        })
        .collect();

    Ok(inertia::render(
        "Dashboard/Index",
        props! {
            business => ctx.business,
            metrics => serde_json::json!({
                "activeServices": services_count,
                "activeStaff": staff_count,
                "totalBookings": all_bookings.len(),
                "todayBookings": today_count,
                "weekBookings": week_count,
                "pendingBookings": pending_count,
                "completedBookings": completed_count,
                "estimatedRevenue": estimated_revenue.to_string(),
            }),
            upcomingBookings => upcoming,
        },
    ))
}
