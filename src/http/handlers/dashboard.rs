use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{Booking, Service, Staff, User};
use crate::services::TenantContext;

#[laravel::auth::page(home)]
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let ctx = TenantContext::resolve(&user).await?;

    let services_count = Service::query()
        .filter(Service::business_id.eq(ctx.business.id) & Service::is_active.eq(true))
        .count()
        .await?;

    let staff_count = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id) & Staff::is_active.eq(true))
        .count()
        .await?;

    let bookings_count = Booking::query()
        .filter(Booking::business_id.eq(ctx.business.id))
        .count()
        .await?;

    Ok(inertia::render(
        "Dashboard/Index",
        props! {
            business => ctx.business,
            metrics => serde_json::json!({
                "activeServices": services_count,
                "activeStaff": staff_count,
                "totalBookings": bookings_count,
            }),
        },
    ))
}
