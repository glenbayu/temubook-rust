use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::User;

#[middleware]
pub async fn require_business(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Ok(next.run(request).await);
    };

    if !user.is_active {
        auth.logout().await?;
        return Ok(Redirect::to("/auth/login").into_response());
    }

    if user.business_id.is_none() {
        return Ok(Redirect::to("/app/onboarding").into_response());
    }

    Ok(next.run(request).await)
}

#[middleware]
pub async fn require_owner(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let user = auth.user().await?;

    if !user.is_some_and(|u| u.is_active && u.is_owner()) {
        laravel::abort!(403, "Hanya pemilik bisnis yang dapat mengakses halaman ini.");
    }

    Ok(next.run(request).await)
}
