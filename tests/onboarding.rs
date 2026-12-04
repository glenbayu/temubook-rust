use app::models::{Business, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn user_without_business_is_redirected_to_onboarding(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/app/dashboard")
        .acting_as(&user)
        .await
        .assert_redirect_to("/app/onboarding");

    app.get("/app/onboarding")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Onboarding/Show");

    Ok(())
}

#[laravel::test]
async fn owner_can_complete_business_onboarding(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/app/onboarding")
        .acting_as(&user)
        .form([
            ("name", "Barbershop Nusantara"),
            ("slug", "barbershop-nusantara"),
            ("phone", "081299998888"),
            ("timezone", "Asia/Jakarta"),
            ("address", "Jl. Sudirman No. 10"),
        ])
        .await
        .assert_redirect_to("/app/dashboard");

    let updated = User::find_or_fail(user.id).await?;
    assert!(updated.business_id.is_some());

    app.assert_database_has(
        "businesses",
        json!({
            "owner_user_id": user.id,
            "slug": "barbershop-nusantara",
            "timezone": "Asia/Jakarta",
            "booking_interval": 30,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn onboarding_rejects_duplicate_slug_and_invalid_timezone(app: Application) -> laravel::Result<()> {
    let taken = create!(Business::factory() {
        slug: "toko-sudah-ada",
    })
    .await?;
    let user = User::factory().create().await?;

    app.post("/app/onboarding")
        .acting_as(&user)
        .from("/app/onboarding")
        .form([
            ("name", "Toko Baru"),
            ("slug", taken.slug.as_str()),
            ("timezone", "Asia/Jakarta"),
        ])
        .await
        .assert_redirect_back_with_errors(&["slug"]);

    app.post("/app/onboarding")
        .acting_as(&user)
        .from("/app/onboarding")
        .form([
            ("name", "Toko Baru"),
            ("slug", "toko-baru-unik"),
            ("timezone", "America/New_York"),
        ])
        .await
        .assert_redirect_back_with_errors(&["timezone"]);

    Ok(())
}
