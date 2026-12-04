use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{auth, dashboard, onboarding, welcome};
use crate::http::middleware::{require_business, require_owner};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route
        .prefix("/auth")
        .middleware(RedirectIfAuthenticated)
        .group(|route| {
            route.get("/register", auth::show_register);
            route.post("/register", auth::register);
            route.get("/login", auth::show_login);
            route.post("/login", auth::login);
        });

    route.post("/auth/logout", auth::logout).middleware(Authenticate);

    route.prefix("/app").middleware(Authenticate).group(|route| {
        route.get("/onboarding", onboarding::create);
        route.post("/onboarding", onboarding::store);

        route.middleware(require_business).group(|route| {
            route.get("/dashboard", dashboard::index);

            route.middleware(require_owner).group(|_route| {
                // Owner-only management routes (services, staff, settings, payments) added in Phases 2 & 5...
            });
        });
    });

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
