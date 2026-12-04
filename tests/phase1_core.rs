use app::models::{
    Booking, BookingPolicy, Business, BusinessPolicy, Customer, Service, ServicePolicy, Staff, StaffPolicy, User,
    UserRole,
};
use app::seeders;
use laravel::auth::Authorizable;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn development_seeder_populates_three_tenants_idempotently(app: Application) -> laravel::Result<()> {
    app.seed(seeders::development).await;
    app.seed(seeders::development).await;

    app.assert_database_count("businesses", 3).await;
    app.assert_database_has(
        "businesses",
        json!({ "slug": "barbershop-alpha", "timezone": "Asia/Jakarta", "require_dp": true }),
    )
    .await;
    app.assert_database_has(
        "businesses",
        json!({ "slug": "salon-beta-beauty", "timezone": "Asia/Makassar", "dp_type": "percentage" }),
    )
    .await;
    app.assert_database_has(
        "businesses",
        json!({ "slug": "studio-gamma-creative", "timezone": "Asia/Jayapura", "require_dp": false }),
    )
    .await;
    app.assert_database_has(
        "users",
        json!({ "email": "owner@barbershop-alpha.test", "role": "owner", "is_active": true }),
    )
    .await;
    app.assert_database_has(
        "users",
        json!({ "email": "dimas@barbershop-alpha.test", "role": "staff", "is_active": true }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn policies_enforce_tenant_isolation_and_owner_vs_staff_rbac(_app: Application) -> laravel::Result<()> {
    let business_a = Business::factory().create().await?;
    let business_b = Business::factory().create().await?;

    let owner_a = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Owner,
    })
    .await?;
    let owner_b = create!(User::factory() {
        business_id: business_b.id,
        role: UserRole::Owner,
    })
    .await?;

    let staff_user_1 = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Staff,
    })
    .await?;
    let staff_user_2 = create!(User::factory() {
        business_id: business_a.id,
        role: UserRole::Staff,
    })
    .await?;

    let staff_1 = create!(Staff::factory() {
        business: &business_a,
        user_id: staff_user_1.id,
    })
    .await?;
    let staff_2 = create!(Staff::factory() {
        business: &business_a,
        user_id: staff_user_2.id,
    })
    .await?;

    let service_a = Service::factory().recycle(&business_a).create().await?;
    let service_b = Service::factory().recycle(&business_b).create().await?;
    let customer_a = Customer::factory().recycle(&business_a).create().await?;

    let booking_staff_1 = create!(Booking::factory() {
        business: &business_a,
        customer: &customer_a,
        service: &service_a,
        staff: &staff_1,
    })
    .await?;
    let booking_staff_2 = create!(Booking::factory() {
        business: &business_a,
        customer: &customer_a,
        service: &service_a,
        staff: &staff_2,
    })
    .await?;

    // Cross-tenant isolation: Owner A cannot access Business B resources
    assert!(!owner_a.can(BusinessPolicy::view, &business_b).await?);
    assert!(!owner_a.can(ServicePolicy::view, &service_b).await?);
    assert!(!owner_b.can(StaffPolicy::view, &staff_1).await?);
    assert!(!owner_b.can(BookingPolicy::view, &booking_staff_1).await?);

    // Owner vs Staff RBAC: Staff cannot manage business, services, or staff
    assert!(!staff_user_1.can(BusinessPolicy::update, &business_a).await?);
    assert!(!staff_user_1.can(ServicePolicy::create, ()).await?);
    assert!(!staff_user_1.can(StaffPolicy::view_any, ()).await?);

    // Granular Staff Booking access: Staff 1 can view/update own booking, denied for Staff 2's booking
    assert!(staff_user_1.can(BookingPolicy::view, &booking_staff_1).await?);
    assert!(staff_user_1.can(BookingPolicy::update, &booking_staff_1).await?);
    assert!(!staff_user_1.can(BookingPolicy::view, &booking_staff_2).await?);
    assert!(!staff_user_1.can(BookingPolicy::update, &booking_staff_2).await?);

    // Owner can view/update all bookings in their own business
    assert!(owner_a.can(BookingPolicy::view, &booking_staff_1).await?);
    assert!(owner_a.can(BookingPolicy::view, &booking_staff_2).await?);

    Ok(())
}
