use laravel::db;
use laravel::inertia::{self, props};
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::dashboard;
use crate::models::{Business, DpType, User, UserRole};
use crate::services::TenantContext;

#[laravel::input]
#[validate(authenticated)]
pub struct StoreBusinessOnboarding {
    #[validate(required, max_length(150))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(max_length(160), regex(r"\A[a-z0-9]+(?:-[a-z0-9]+)*\z"))]
    pub slug: Option<String>,
    #[validate(max_length(30))]
    pub phone: Option<String>,
    #[validate(max_length(500))]
    pub address: Option<String>,
    #[validate(max_length(500), url)]
    pub google_maps_url: Option<String>,
    #[validate(required, one_of("Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"))]
    pub timezone: String,
    #[validate(max_length(1000))]
    pub description: Option<String>,
}

pub async fn create(Authenticated(user): Authenticated<User>) -> Response {
    if user.business_id.is_some() {
        return redirect!(dashboard::index).into_response();
    }

    inertia::render(
        "Onboarding/Show",
        props! {
            defaultName => format!("Bisnis {}", user.name),
        },
    )
    .into_response()
}

pub async fn store(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<StoreBusinessOnboarding>,
) -> laravel::Result<Redirect> {
    if user.business_id.is_some() {
        return Ok(redirect!(dashboard::index));
    }

    let slug = match input.slug {
        Some(custom_slug) => {
            if Business::query()
                .filter(Business::slug.eq(&custom_slug))
                .exists()
                .await?
            {
                invalid!(slug => "Slug URL ini sudah digunakan oleh bisnis lain.");
            }
            custom_slug
        }
        None => TenantContext::generate_unique_slug(&input.name).await?,
    };

    db::transaction(async |_| {
        let business = create!(Business {
            owner_user_id: user.id,
            name: &input.name,
            slug: &slug,
            description: input.description.as_deref(),
            email: &user.email,
            phone: input.phone.as_deref(),
            address: input.address.as_deref(),
            google_maps_url: input.google_maps_url.as_deref(),
            timezone: &input.timezone,
            booking_interval: 30,
            is_active: true,
            require_dp: false,
            dp_type: DpType::Fixed,
            dp_amount: Decimal::from(0_i64),
        })
        .await?;

        update!(user {
            business_id: business.id,
            role: UserRole::Owner,
        })
        .await?;

        Ok(())
    })
    .await?;

    inertia::flash("toast", "Profil bisnis berhasil dibuat!")?;

    Ok(redirect!(dashboard::index))
}
