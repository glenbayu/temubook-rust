use laravel::inertia;
use laravel::prelude::*;

use crate::http::handlers::staff as staff_handlers;
use crate::models::{BlockedTime, Staff, StaffPolicy, User};
use crate::services::TenantContext;
use crate::services::staff_management::add_blocked_time;

#[laravel::input]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct BlockedTimeInput {
    #[validate(required, max_length(40))]
    pub start_at: String,
    #[validate(required, max_length(40))]
    pub end_at: String,
    #[validate(max_length(255))]
    pub reason: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    Valid(input): Valid<BlockedTimeInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    add_blocked_time(
        ctx.business.id,
        &staff,
        &ctx.business.timezone,
        &input.start_at,
        &input.end_at,
        input.reason.as_deref(),
    )
    .await?;

    inertia::flash("toast", "Waktu libur / istirahat berhasil ditambahkan.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    blocked_time: BlockedTime,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    if blocked_time.business_id != ctx.business.id || blocked_time.staff_id != Some(staff.id) {
        laravel::abort!(404);
    }

    blocked_time.delete().await?;

    inertia::flash("toast", "Waktu libur berhasil dihapus.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}
