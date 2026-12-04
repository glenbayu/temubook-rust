use app::models::{Business, User, UserRole};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn owner_can_view_and_update_business_settings_and_dp_policy(app: Application) -> laravel::Result<()> {
    let business = create!(Business::factory() {
        name: "Barbershop Awal",
        slug: "barbershop-awal",
        timezone: "Asia/Jakarta",
    })
    .await?;

    let owner = create!(User::factory() {
        business_id: business.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    app.get("/app/settings/business")
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Settings/Business")
        .equals("business.slug", "barbershop-awal");

    app.post("/app/settings/business")
        .acting_as(&owner)
        .form([
            ("name", "Barbershop Alpha Updated"),
            ("slug", "Barbershop Alpha Updated"),
            ("email", "kontak@alpha.test"),
            ("phone", "08123456789"),
            ("timezone", "Asia/Makassar"),
            ("booking_interval", "45"),
            ("description", "Potong rambut modern"),
            ("address", "Jl. Merdeka No. 1"),
            ("google_maps_url", "https://maps.google.com/?q=-6.2,106.8"),
            ("require_dp", "true"),
            ("dp_type", "percentage"),
            ("dp_amount", "30"),
            ("payment_instructions", "Transfer via QRIS maksimal 15 menit."),
        ])
        .await
        .assert_redirect_to("/app/settings/business");

    app.assert_database_has(
        "businesses",
        json!({
            "id": business.id,
            "name": "Barbershop Alpha Updated",
            "slug": "barbershop-alpha-updated",
            "timezone": "Asia/Makassar",
            "booking_interval": 45,
            "require_dp": true,
            "dp_type": "percentage",
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn business_settings_validates_dp_rules_and_unique_slug(app: Application) -> laravel::Result<()> {
    let other_business = create!(Business::factory() {
        slug: "toko-sebelah",
    })
    .await?;

    let business = create!(Business::factory() {
        slug: "toko-saya",
    })
    .await?;

    let owner = create!(User::factory() {
        business_id: business.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    app.post("/app/settings/business")
        .acting_as(&owner)
        .from("/app/settings/business")
        .form([
            ("name", "Toko Saya"),
            ("slug", other_business.slug.as_str()),
            ("timezone", "Asia/Jakarta"),
            ("booking_interval", "30"),
            ("require_dp", "false"),
            ("dp_type", "fixed"),
            ("dp_amount", "0"),
        ])
        .await
        .assert_redirect_back_with_errors(&["slug"]);

    app.post("/app/settings/business")
        .acting_as(&owner)
        .from("/app/settings/business")
        .form([
            ("name", "Toko Saya"),
            ("slug", "toko-saya"),
            ("timezone", "Asia/Jakarta"),
            ("booking_interval", "30"),
            ("require_dp", "true"),
            ("dp_type", "percentage"),
            ("dp_amount", "150"),
            ("payment_instructions", ""),
        ])
        .await
        .assert_redirect_back_with_errors(&["dp_amount"]);

    app.post("/app/settings/business")
        .acting_as(&owner)
        .from("/app/settings/business")
        .form([
            ("name", "Toko Saya"),
            ("slug", "toko-saya"),
            ("timezone", "Asia/Jakarta"),
            ("booking_interval", "30"),
            ("require_dp", "true"),
            ("dp_type", "fixed"),
            ("dp_amount", "25000"),
            ("payment_instructions", ""),
        ])
        .await
        .assert_redirect_back_with_errors(&["payment_instructions"]);

    Ok(())
}

#[laravel::test]
async fn staff_role_cannot_access_business_settings(app: Application) -> laravel::Result<()> {
    let business = Business::factory().create().await?;
    let staff_user = create!(User::factory() {
        business_id: business.id,
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    app.get("/app/settings/business")
        .acting_as(&staff_user)
        .await
        .assert_forbidden();

    app.post("/app/settings/business")
        .acting_as(&staff_user)
        .form([
            ("name", "Hack"),
            ("slug", "hack"),
            ("timezone", "Asia/Jakarta"),
            ("booking_interval", "30"),
        ])
        .await
        .assert_forbidden();

    Ok(())
}
