use laravel::inertia;
use laravel::prelude::*;

use crate::http::handlers::staff as staff_handlers;
use crate::models::{Staff, StaffPolicy, User};
use crate::services::TenantContext;
use crate::services::staff_management::sync_staff_services;

#[laravel::input]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct SyncStaffServicesInput {
    #[serde(default)]
    pub service_ids: Vec<i64>,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    Valid(input): Valid<SyncStaffServicesInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    sync_staff_services(ctx.business.id, &staff, &input.service_ids).await?;

    inertia::flash("toast", "Penugasan layanan staff berhasil disimpan.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}
