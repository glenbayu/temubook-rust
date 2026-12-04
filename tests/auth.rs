use app::models::{Business, User, UserRole};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn owners_can_register_and_are_redirected_to_onboarding(app: Application) -> laravel::Result<()> {
    let response = app
        .post("/auth/register")
        .form([
            ("name", "Raka Pratama"),
            ("email", "Raka@Example.COM"),
            ("password", "rahasia123"),
            ("password_confirmation", "rahasia123"),
        ])
        .await;

    response.assert_redirect_to("/app/onboarding").assert_authenticated();

    app.assert_database_has(
        "users",
        json!({
            "email": "raka@example.com",
            "role": "owner",
            "is_active": true,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn registration_validates_duplicate_email_and_password_confirmation(app: Application) -> laravel::Result<()> {
    let existing = User::factory().create().await?;

    app.post("/auth/register")
        .from("/auth/register")
        .form([
            ("name", "Test"),
            ("email", existing.email.as_str()),
            ("password", "rahasia123"),
            ("password_confirmation", "tidak-cocok"),
        ])
        .await
        .assert_redirect_back_with_errors(&["email", "password"]);

    Ok(())
}

#[laravel::test]
async fn active_user_with_business_can_login_and_logout(app: Application) -> laravel::Result<()> {
    let business = Business::factory().create().await?;
    let user = create!(User::factory() {
        business_id: business.id,
        email: "owner@toko.test",
        password: "password123",
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    let login = app
        .post("/auth/login")
        .form([("email", "owner@toko.test"), ("password", "password123")])
        .await;

    login
        .assert_redirect_to("/app/dashboard")
        .assert_authenticated_as(&user);

    app.get("/app/dashboard")
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Dashboard/Index")
        .equals("business.id", business.id)
        .missing("auth.user.password");

    app.post("/auth/logout")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/auth/login")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn inactive_user_cannot_login(app: Application) -> laravel::Result<()> {
    let business = Business::factory().create().await?;
    create!(User::factory() {
        business_id: business.id,
        email: "nonaktif@toko.test",
        password: "password123",
        is_active: false,
    })
    .await?;

    app.post("/auth/login")
        .from("/auth/login")
        .form([("email", "nonaktif@toko.test"), ("password", "password123")])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn login_is_rate_limited_to_five_failed_attempts_per_minute(app: Application) -> laravel::Result<()> {
    create!(User::factory() {
        email: "owner@limit.test",
        password: "password123",
    })
    .await?;

    for _ in 0..5 {
        app.post("/auth/login")
            .with_ip([203, 0, 113, 10])
            .from("/auth/login")
            .form([("email", "owner@limit.test"), ("password", "salah123")])
            .await
            .assert_redirect_back_with_errors(&["email"]);
    }

    app.post("/auth/login")
        .with_ip([203, 0, 113, 10])
        .from("/auth/login")
        .form([("email", "owner@limit.test"), ("password", "salah123")])
        .await
        .assert_too_many_requests();

    Ok(())
}

#[laravel::test]
async fn guests_accessing_app_routes_are_redirected_to_login(app: Application) {
    app.get("/app/dashboard").await.assert_redirect_to("/auth/login");

    app.get("/app/onboarding").await.assert_redirect_to("/auth/login");
}
