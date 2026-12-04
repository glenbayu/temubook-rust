use app::models::{BlockedTime, Business, Service, Staff, StaffSchedule, StaffService, User, UserRole};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn owner_can_manage_staff_services_schedules_blocked_times_and_login(app: Application) -> laravel::Result<()> {
    let business = create!(Business::factory() {
        timezone: "Asia/Jakarta",
    })
    .await?;
    let owner = create!(User::factory() {
        business_id: business.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    let active_service = create!(Service::factory() {
        business: &business,
        name: "Haircut",
        is_active: true,
    })
    .await?;
    let inactive_assigned = create!(Service::factory() {
        business: &business,
        name: "Paket Lama Assigned",
        is_active: false,
    })
    .await?;
    let _inactive_unassigned = create!(Service::factory() {
        business: &business,
        name: "Paket Lama Hidden",
        is_active: false,
    })
    .await?;

    app.post("/app/staff")
        .acting_as(&owner)
        .form([
            ("name", "Budi Stylist"),
            ("email", "budi@salon.test"),
            ("phone", "081211112222"),
            ("is_active", "true"),
        ])
        .await
        .assert_redirect();

    let staff = Staff::query()
        .filter(Staff::business_id.eq(business.id) & Staff::name.eq("Budi Stylist"))
        .first()
        .await?
        .expect("staff must exist");

    create!(StaffService {
        business_id: business.id,
        staff_id: staff.id,
        service_id: inactive_assigned.id,
    })
    .await?;

    // Only active services plus inactive services currently assigned should appear on Staff/Edit.
    app.get(format!("/app/staff/{}/edit", staff.id))
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Staff/Edit")
        .has_count("services", 2);

    // Sync services using JSON array.
    app.put(format!("/app/staff/{}/services", staff.id))
        .acting_as(&owner)
        .json(json!({
            "service_ids": [active_service.id, inactive_assigned.id],
        }))
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.assert_database_has(
        "staff_services",
        json!({ "business_id": business.id, "staff_id": staff.id, "service_id": active_service.id }),
    )
    .await;

    // Add morning shift and afternoon split shift, then reject overlapping shift.
    app.post(format!("/app/staff/{}/schedules", staff.id))
        .acting_as(&owner)
        .form([("day_of_week", "1"), ("start_time", "09:00"), ("end_time", "12:00")])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.post(format!("/app/staff/{}/schedules", staff.id))
        .acting_as(&owner)
        .form([("day_of_week", "1"), ("start_time", "13:00"), ("end_time", "17:00")])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.post(format!("/app/staff/{}/schedules", staff.id))
        .acting_as(&owner)
        .from(&format!("/app/staff/{}/edit", staff.id))
        .form([("day_of_week", "1"), ("start_time", "11:00"), ("end_time", "14:00")])
        .await
        .assert_redirect_back_with_errors(&["start_time"]);

    let schedules = StaffSchedule::query()
        .filter(StaffSchedule::staff_id.eq(staff.id))
        .get()
        .await?;
    assert_eq!(schedules.len(), 2);

    app.patch(format!("/app/staff/{}/schedules/{}", staff.id, schedules[0].id))
        .acting_as(&owner)
        .form([("day_of_week", "1"), ("start_time", "08:30"), ("end_time", "12:00")])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    // Add blocked time in business timezone, then delete it.
    app.post(format!("/app/staff/{}/blocked-times", staff.id))
        .acting_as(&owner)
        .form([
            ("start_at", "2026-12-20T12:00"),
            ("end_at", "2026-12-20T13:00"),
            ("reason", "Istirahat siang"),
        ])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    let blocked = BlockedTime::query()
        .filter(BlockedTime::staff_id.eq(staff.id))
        .first()
        .await?
        .expect("blocked time must exist");

    app.delete(format!("/app/staff/{}/blocked-times/{}", staff.id, blocked.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    // Provision staff login user, reset password, and revoke login access.
    app.post(format!("/app/staff/{}/user", staff.id))
        .acting_as(&owner)
        .form([
            ("email", "Budi.Login@Salon.TEST"),
            ("password", "rahasia123"),
            ("password_confirmation", "rahasia123"),
        ])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.assert_database_has(
        "users",
        json!({
            "business_id": business.id,
            "email": "budi.login@salon.test",
            "role": "staff",
            "is_active": true,
        }),
    )
    .await;

    app.patch(format!("/app/staff/{}/user", staff.id))
        .acting_as(&owner)
        .form([
            ("password", "barubanget123"),
            ("password_confirmation", "barubanget123"),
        ])
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.delete(format!("/app/staff/{}/user", staff.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to(format!("/app/staff/{}/edit", staff.id));

    app.assert_database_has(
        "users",
        json!({
            "email": "budi.login@salon.test",
            "is_active": false,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn staff_routes_enforce_tenant_isolation_and_owner_role(app: Application) -> laravel::Result<()> {
    let business_a = Business::factory().create().await?;
    let business_b = Business::factory().create().await?;

    let owner_a = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    let staff_user_a = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    let staff_a = create!(Staff::factory() {
        business: &business_a,
    })
    .await?;
    let staff_b = create!(Staff::factory() {
        business: &business_b,
    })
    .await?;
    let service_b = Service::factory().recycle(&business_b).create().await?;

    app.get(format!("/app/staff/{}/edit", staff_b.id))
        .acting_as(&owner_a)
        .await
        .assert_not_found();

    // Owner A cannot assign Business B's service to Owner A's staff.
    app.put(format!("/app/staff/{}/services", staff_a.id))
        .acting_as(&owner_a)
        .json(json!({ "service_ids": [service_b.id] }))
        .await
        .assert_unprocessable();

    app.get("/app/staff").acting_as(&staff_user_a).await.assert_forbidden();

    Ok(())
}
