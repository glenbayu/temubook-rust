use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::staff;
use crate::models::{Staff, StaffPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, mut staff: Staff) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;

    update!(staff { is_active: true }).await?;

    inertia::flash("toast", "Staff berhasil diaktifkan.")?;

    Ok(redirect!(staff::index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut staff: Staff) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;

    update!(staff { is_active: false }).await?;

    inertia::flash("toast", "Staff berhasil dinonaktifkan.")?;

    Ok(redirect!(staff::index))
}
