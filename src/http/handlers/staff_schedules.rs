use laravel::inertia;
use laravel::prelude::*;

use crate::http::handlers::staff as staff_handlers;
use crate::models::{Staff, StaffPolicy, StaffSchedule, User};
use crate::services::TenantContext;
use crate::services::staff_management::{add_schedule_period, update_schedule_period};

#[laravel::input]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct ScheduleInput {
    #[validate(required, min_value(1), max_value(7))]
    pub day_of_week: i16,
    #[validate(required, max_length(10))]
    pub start_time: String,
    #[validate(required, max_length(10))]
    pub end_time: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    Valid(input): Valid<ScheduleInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    add_schedule_period(
        ctx.business.id,
        &staff,
        input.day_of_week,
        &input.start_time,
        &input.end_time,
    )
    .await?;

    inertia::flash("toast", "Jadwal kerja staff berhasil ditambahkan.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    schedule: StaffSchedule,
    Valid(input): Valid<ScheduleInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    if schedule.business_id != ctx.business.id || schedule.staff_id != staff.id {
        laravel::abort!(404);
    }

    update_schedule_period(
        ctx.business.id,
        schedule,
        input.day_of_week,
        &input.start_time,
        &input.end_time,
    )
    .await?;

    inertia::flash("toast", "Jadwal kerja staff berhasil diperbarui.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    schedule: StaffSchedule,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    if schedule.business_id != ctx.business.id || schedule.staff_id != staff.id {
        laravel::abort!(404);
    }

    schedule.delete().await?;

    inertia::flash("toast", "Jadwal kerja staff berhasil dihapus.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}
