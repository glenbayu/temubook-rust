use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::*;

use crate::models::{Service, ServicePolicy, User};
use crate::services::TenantContext;

#[laravel::input(fills = Service)]
#[validate(authorize(ServicePolicy::create))]
pub struct ServiceInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[validate(max_length(1000))]
    pub description: Option<String>,
    #[validate(required, min_value(1), max_value(1440))]
    pub duration_minutes: i32,
    #[validate(required, min_value(0))]
    pub price: Decimal,
    #[serde(default)]
    pub is_active: bool,
}

#[laravel::input(fills = Service)]
#[validate(authorize(ServicePolicy::update, route("service")))]
pub struct UpdateServiceInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[validate(max_length(1000))]
    pub description: Option<String>,
    #[validate(required, min_value(1), max_value(1440))]
    pub duration_minutes: i32,
    #[validate(required, min_value(0))]
    pub price: Decimal,
    #[serde(default)]
    pub is_active: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ServicePolicy::view_any, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let services = Service::query()
        .filter(Service::business_id.eq(ctx.business.id))
        .order_by(Service::is_active.desc())
        .order_by(Service::name)
        .get()
        .await?;

    Ok(inertia::render("Services/Index", props! { services }))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ServicePolicy::create, ()).await?;

    Ok(inertia::render("Services/Create", props! {}))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<ServiceInput>,
) -> laravel::Result<Redirect> {
    let ctx = TenantContext::resolve(&user).await?;

    create!(Service {
        business_id: ctx.business.id,
        ..input
    })
    .await?;

    inertia::flash("toast", "Layanan berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(Authenticated(user): Authenticated<User>, service: Service) -> laravel::Result<Page> {
    user.authorize(ServicePolicy::update, &service).await?;

    Ok(inertia::render("Services/Edit", props! { service }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut service: Service,
    Valid(input): Valid<UpdateServiceInput>,
) -> laravel::Result<Redirect> {
    user.authorize(ServicePolicy::update, &service).await?;

    update!(service { ..input }).await?;

    inertia::flash("toast", "Layanan berhasil diperbarui.")?;

    Ok(redirect!(index))
}
