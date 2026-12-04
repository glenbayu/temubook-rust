use app::models::{Business, Service, User, UserRole};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn owner_can_create_edit_and_toggle_services(app: Application) -> laravel::Result<()> {
    let business = Business::factory().create().await?;
    let owner = create!(User::factory() {
        business_id: business.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    app.get("/app/services")
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Services/Index");

    app.get("/app/services/create")
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Services/Create");

    app.post("/app/services")
        .acting_as(&owner)
        .form([
            ("name", "Haircut Premium"),
            ("description", "Potong rambut dan cuci"),
            ("duration_minutes", "45"),
            ("price", "75000"),
            ("is_active", "true"),
        ])
        .await
        .assert_redirect_to("/app/services");

    app.assert_database_has(
        "services",
        json!({
            "business_id": business.id,
            "name": "Haircut Premium",
            "duration_minutes": 45,
            "is_active": true,
        }),
    )
    .await;

    let created = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::name.eq("Haircut Premium"))
        .first()
        .await?
        .expect("service must exist");

    app.get(format!("/app/services/{}/edit", created.id))
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Services/Edit")
        .equals("service.name", "Haircut Premium");

    app.post(format!("/app/services/{}", created.id))
        .acting_as(&owner)
        .form([
            ("name", "Haircut Executive"),
            ("description", "Potong rambut + pijat"),
            ("duration_minutes", "60"),
            ("price", "95000"),
            ("is_active", "true"),
        ])
        .await
        .assert_redirect_to("/app/services");

    app.assert_database_has(
        "services",
        json!({
            "id": created.id,
            "name": "Haircut Executive",
            "duration_minutes": 60,
        }),
    )
    .await;

    app.delete(format!("/app/services/{}/activation", created.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to("/app/services");

    app.assert_database_has("services", json!({ "id": created.id, "is_active": false }))
        .await;

    app.post(format!("/app/services/{}/activation", created.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to("/app/services");

    app.assert_database_has("services", json!({ "id": created.id, "is_active": true }))
        .await;

    Ok(())
}

#[laravel::test]
async fn owner_cannot_access_other_tenants_services_and_staff_gets_forbidden(app: Application) -> laravel::Result<()> {
    let business_a = Business::factory().create().await?;
    let business_b = Business::factory().create().await?;

    let owner_a = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    let staff_a = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    let service_b = Service::factory().recycle(&business_b).create().await?;

    app.get(format!("/app/services/{}/edit", service_b.id))
        .acting_as(&owner_a)
        .await
        .assert_not_found();

    app.post(format!("/app/services/{}", service_b.id))
        .acting_as(&owner_a)
        .form([
            ("name", "Cross Tenant Hack"),
            ("duration_minutes", "30"),
            ("price", "50000"),
            ("is_active", "true"),
        ])
        .await
        .assert_not_found();

    app.delete(format!("/app/services/{}/activation", service_b.id))
        .acting_as(&owner_a)
        .await
        .assert_not_found();

    app.get("/app/services").acting_as(&staff_a).await.assert_forbidden();

    Ok(())
}
