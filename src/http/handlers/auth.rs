use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::http::handlers::{dashboard, onboarding};
use crate::models::{User, UserRole};

#[laravel::input]
#[validate(anyone)]
pub struct RegisterInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(190), unique(User::email))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

pub async fn show_register() -> Page {
    inertia::render("Auth/Register", props! {})
}

pub async fn register(auth: Auth<User>, Valid(input): Valid<RegisterInput>) -> laravel::Result<Redirect> {
    let user = create!(User {
        name: &input.name,
        email: &input.email,
        password: &input.password,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    auth.login(&user).await?;

    Ok(redirect!(onboarding::create))
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {})
}

pub async fn login(auth: Auth<User>, input: ValidRequest<LoginInput>) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("login:{}", input.request().ip());

    rate_limit::check(&key, limit).await??;

    let Some(mut user) = auth.validate(&input.email, &input.password).await? else {
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "Email atau kata sandi tidak sesuai.");
    };

    if !user.is_active {
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "Akun Anda sedang dinonaktifkan. Hubungi pemilik bisnis.");
    }

    rate_limit::clear(&key).await?;

    update!(user {
        last_login_at: laravel::now().timestamp(),
    })
    .await?;

    auth.login(&user).remember(input.remember).await?;

    if user.business_id.is_none() {
        return Ok(redirect!(onboarding::create));
    }

    Ok(Redirect::intended(dashboard::index, ()))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/auth/login"))
}
