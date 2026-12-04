use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{BusinessPolicy, User};
use crate::services::TenantContext;
use crate::services::business_settings::{UpdateBusinessSettingsInput, update_business};

pub async fn edit(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let ctx = TenantContext::resolve(&user).await?;
    user.authorize(BusinessPolicy::update, &ctx.business).await?;

    Ok(inertia::render(
        "Settings/Business",
        props! {
            business => ctx.business,
            timezones => ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"],
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UpdateBusinessSettingsInput>,
) -> laravel::Result<Redirect> {
    let ctx = TenantContext::resolve(&user).await?;
    user.authorize(BusinessPolicy::update, &ctx.business).await?;

    update_business(ctx.business, input).await?;

    inertia::flash("toast", "Pengaturan bisnis berhasil disimpan.")?;

    Ok(redirect!(edit))
}
