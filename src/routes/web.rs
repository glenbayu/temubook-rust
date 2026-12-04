use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{
    auth, business_settings, dashboard, home, onboarding, service_activations, services, staff, staff_activations,
    staff_blocked_times, staff_schedules, staff_services, staff_users,
};
use crate::http::middleware::{require_business, require_owner};

pub fn routes(route: &mut Router) {
    route.get("/", home::index);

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

            route.middleware(require_owner).group(|route| {
                route.get("/settings/business", business_settings::edit);
                route.post("/settings/business", business_settings::update);

                route.get("/services", services::index);
                route.get("/services/create", services::create);
                route.post("/services", services::store);
                route.get("/services/{service}/edit", services::edit);
                route.post("/services/{service}", services::update);
                route.post("/services/{service}/activation", service_activations::store);
                route.delete("/services/{service}/activation", service_activations::destroy);

                route.get("/staff", staff::index);
                route.get("/staff/create", staff::create);
                route.post("/staff", staff::store);
                route.get("/staff/{staff}/edit", staff::edit);
                route.post("/staff/{staff}", staff::update);
                route.post("/staff/{staff}/activation", staff_activations::store);
                route.delete("/staff/{staff}/activation", staff_activations::destroy);
                route.put("/staff/{staff}/services", staff_services::update);
                route.post("/staff/{staff}/schedules", staff_schedules::store);
                route.patch("/staff/{staff}/schedules/{schedule}", staff_schedules::update);
                route.delete("/staff/{staff}/schedules/{schedule}", staff_schedules::destroy);
                route.post("/staff/{staff}/blocked-times", staff_blocked_times::store);
                route.delete(
                    "/staff/{staff}/blocked-times/{blocked_time}",
                    staff_blocked_times::destroy,
                );
                route.post("/staff/{staff}/user", staff_users::store);
                route.patch("/staff/{staff}/user", staff_users::update);
                route.delete("/staff/{staff}/user", staff_users::destroy);
            });
        });
    });

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
