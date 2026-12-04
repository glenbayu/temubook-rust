use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::services;
use crate::models::{Service, ServicePolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, mut service: Service) -> laravel::Result<Redirect> {
    user.authorize(ServicePolicy::update, &service).await?;

    update!(service { is_active: true }).await?;

    inertia::flash("toast", "Layanan berhasil diaktifkan.")?;

    Ok(redirect!(services::index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut service: Service) -> laravel::Result<Redirect> {
    user.authorize(ServicePolicy::update, &service).await?;

    update!(service { is_active: false }).await?;

    inertia::flash("toast", "Layanan berhasil dinonaktifkan.")?;

    Ok(redirect!(services::index))
}
