use laravel::prelude::*;
use laravel::str::Str;

use crate::models::{Business, User};

#[derive(Clone, Debug)]
pub struct TenantContext {
    pub user: User,
    pub business: Business,
}

impl TenantContext {
    pub async fn resolve(user: &User) -> laravel::Result<Self> {
        if !user.is_active {
            laravel::abort!(403, "Akun Anda sedang dinonaktifkan.");
        }

        let Some(business_id) = user.business_id else {
            laravel::abort!(403, "Akun Anda belum terhubung ke profil bisnis.");
        };

        let business = Business::find(business_id).await?.or_abort(404)?;

        Ok(Self {
            user: user.clone(),
            business,
        })
    }

    pub fn ensure_owner(&self) -> laravel::Result<()> {
        if !self.user.is_owner() {
            laravel::abort!(403, "Hanya pemilik bisnis yang dapat melakukan aksi ini.");
        }

        Ok(())
    }

    pub async fn generate_unique_slug(name: &str) -> laravel::Result<String> {
        let base = name.slug();
        let base = if base.is_empty() { "bisnis".to_owned() } else { base };

        if !Business::query().filter(Business::slug.eq(&base)).exists().await? {
            return Ok(base);
        }

        for suffix in 2_u32..1000 {
            let candidate = format!("{base}-{suffix}");
            if !Business::query().filter(Business::slug.eq(&candidate)).exists().await? {
                return Ok(candidate);
            }
        }

        Ok(format!("{base}-{}", laravel::str::ulid().to_string().to_lowercase()))
    }
}
