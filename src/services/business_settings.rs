use laravel::model::update;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{Business, DpType};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateBusinessSettingsInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(max_length(160))]
    pub slug: Option<String>,
    #[validate(max_length(1000))]
    pub description: Option<String>,
    #[transform(lowercase)]
    #[validate(email, max_length(150))]
    pub email: Option<String>,
    #[validate(max_length(30))]
    pub phone: Option<String>,
    #[validate(max_length(500))]
    pub address: Option<String>,
    #[validate(max_length(500), url)]
    pub google_maps_url: Option<String>,
    #[validate(required, one_of("Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"))]
    pub timezone: String,
    #[validate(required, min_value(1), max_value(1440))]
    pub booking_interval: i32,
    #[serde(default)]
    pub require_dp: bool,
    #[serde(default)]
    pub dp_type: DpType,
    pub dp_amount: Option<Decimal>,
    #[validate(max_length(2000))]
    pub payment_instructions: Option<String>,
}

pub fn normalize_slug(raw: &str) -> String {
    raw.slug()
}

pub async fn update_business(mut business: Business, input: UpdateBusinessSettingsInput) -> laravel::Result<Business> {
    let raw_slug = input.slug.as_deref().unwrap_or(&input.name);
    let slug = normalize_slug(raw_slug);

    if slug.is_empty() {
        invalid!(slug => "Slug bisnis tidak valid.");
    }

    if slug.len() > 160 {
        invalid!(slug => "Slug bisnis maksimal 160 karakter.");
    }

    let slug_taken = Business::query()
        .filter(Business::slug.eq(&slug) & Business::id.ne(business.id))
        .exists()
        .await?;

    if slug_taken {
        invalid!(slug => "Slug bisnis sudah digunakan.");
    }

    let zero = Decimal::from(0_i64);
    let dp_amount = input.dp_amount.unwrap_or_else(|| zero.clone());

    if input.require_dp {
        let hundred = Decimal::from(100_i64);
        match input.dp_type {
            DpType::Percentage => {
                if dp_amount <= zero || dp_amount > hundred {
                    invalid!(dp_amount => "Persentase DP harus antara 1% sampai 100%.");
                }
            }
            DpType::Fixed => {
                if dp_amount <= zero {
                    invalid!(dp_amount => "Nominal DP harus lebih dari 0.");
                }
            }
        }

        if input
            .payment_instructions
            .as_deref()
            .is_none_or(|text| text.trim().is_empty())
        {
            invalid!(
                payment_instructions =>
                    "Instruksi pembayaran / rekening wajib diisi saat DP diaktifkan."
            );
        }
    }

    let final_dp_amount = if input.require_dp { dp_amount } else { zero };

    update!(business {
        name: &input.name,
        slug: &slug,
        description: input.description.as_deref(),
        email: input.email.as_deref(),
        phone: input.phone.as_deref(),
        address: input.address.as_deref(),
        google_maps_url: input.google_maps_url.as_deref(),
        timezone: &input.timezone,
        booking_interval: input.booking_interval,
        require_dp: input.require_dp,
        dp_type: input.dp_type,
        dp_amount: final_dp_amount,
        payment_instructions: input.payment_instructions.as_deref(),
    })
    .await?;

    Ok(business)
}
