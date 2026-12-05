use app::models::{
    Booking, BookingSource, BookingStatus, Business, Customer, DpStatus, Service, Staff, StaffSchedule, StaffService,
    User, UserRole,
};
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use laravel::time::civil;

async fn setup_tenant_with_two_staff(slug: &str) -> laravel::Result<(Business, User, User, Staff, Staff, Service)> {
    let business = create!(Business {
        name: format!("Bisnis {slug}"),
        slug,
        timezone: "Asia/Jakarta",
        booking_interval: 30,
        is_active: true,
    })
    .await?;

    let owner = create!(User {
        business_id: Some(business.id),
        name: "Owner",
        email: format!("owner@{slug}.test"),
        password: "password123",
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    let staff1_user = create!(User {
        business_id: Some(business.id),
        name: "Staff Satu",
        email: format!("staff1@{slug}.test"),
        password: "password123",
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    let staff1 = create!(Staff {
        business_id: business.id,
        user_id: Some(staff1_user.id),
        name: "Staff Satu",
        is_active: true,
    })
    .await?;

    let staff2 = create!(Staff {
        business_id: business.id,
        name: "Staff Dua",
        is_active: true,
    })
    .await?;

    let service = create!(Service {
        business_id: business.id,
        name: "Creambath",
        duration_minutes: 30,
        price: Decimal::from(80_000_i64),
        is_active: true,
    })
    .await?;

    for staff_id in [staff1.id, staff2.id] {
        create!(StaffService {
            business_id: business.id,
            staff_id,
            service_id: service.id,
        })
        .await?;

        let target_date = civil::Date::strptime("%Y-%m-%d", "2030-06-10").expect("valid date");
        create!(StaffSchedule {
            business_id: business.id,
            staff_id,
            day_of_week: target_date.weekday().to_monday_one_offset() as i16,
            start_time: civil::Time::constant(9, 0, 0, 0),
            end_time: civil::Time::constant(17, 0, 0, 0),
            is_active: true,
        })
        .await?;
    }

    Ok((business, owner, staff1_user, staff1, staff2, service))
}

#[laravel::test]
async fn dashboard_and_bookings_enforce_tenant_isolation_and_staff_scoping(app: Application) -> laravel::Result<()> {
    let (biz_a, _owner_a, staff1_user, staff1, staff2, service_a) = setup_tenant_with_two_staff("tenant-a").await?;
    let (_biz_b, owner_b, _s_b_u, _s_b1, _s_b2, _svc_b) = setup_tenant_with_two_staff("tenant-b").await?;

    let customer = create!(Customer {
        business_id: biz_a.id,
        name: "Siti Aminah",
        phone: "081234567890",
    })
    .await?;

    let date = civil::Date::strptime("%Y-%m-%d", "2030-06-10").expect("valid date");
    let start1 = date.at(10, 0, 0, 0).in_tz("Asia/Jakarta").expect("tz").timestamp();
    let end1 = date.at(10, 30, 0, 0).in_tz("Asia/Jakarta").expect("tz").timestamp();
    let start2 = date.at(11, 0, 0, 0).in_tz("Asia/Jakarta").expect("tz").timestamp();
    let end2 = date.at(11, 30, 0, 0).in_tz("Asia/Jakarta").expect("tz").timestamp();

    let booking1 = create!(Booking {
        business_id: biz_a.id,
        customer_id: customer.id,
        service_id: service_a.id,
        staff_id: staff1.id,
        booking_reference: "TB-STAFF-1",
        start_at: start1,
        end_at: end1,
        status: BookingStatus::Confirmed,
        service_name_snapshot: &service_a.name,
        duration_minutes_snapshot: 30,
        price_snapshot: Decimal::from(80_000_i64),
        dp_amount_required: Decimal::from(0_i64),
        dp_status: DpStatus::Waived,
        source: BookingSource::Public,
    })
    .await?;

    let booking2 = create!(Booking {
        business_id: biz_a.id,
        customer_id: customer.id,
        service_id: service_a.id,
        staff_id: staff2.id,
        booking_reference: "TB-STAFF-2",
        start_at: start2,
        end_at: end2,
        status: BookingStatus::Confirmed,
        service_name_snapshot: &service_a.name,
        duration_minutes_snapshot: 30,
        price_snapshot: Decimal::from(80_000_i64),
        dp_amount_required: Decimal::from(0_i64),
        dp_status: DpStatus::Waived,
        source: BookingSource::Public,
    })
    .await?;

    // Owner B cannot view Tenant A's booking (404).
    app.get(format!("/app/bookings/{}", booking1.id))
        .acting_as(&owner_b)
        .await
        .assert_not_found();

    // Staff 1 can access dashboard, bookings list, and their own booking, but not Staff 2's booking or manual creation.
    app.get("/app/dashboard").acting_as(&staff1_user).await.assert_ok();
    app.get("/app/bookings").acting_as(&staff1_user).await.assert_ok();
    app.get(format!("/app/bookings/{}", booking1.id))
        .acting_as(&staff1_user)
        .await
        .assert_ok();
    app.get(format!("/app/bookings/{}", booking2.id))
        .acting_as(&staff1_user)
        .await
        .assert_forbidden();
    app.get("/app/bookings/new")
        .acting_as(&staff1_user)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn owner_can_create_manual_booking_update_status_and_mark_dp_paid(app: Application) -> laravel::Result<()> {
    let (biz, owner, _s1u, staff1, _staff2, service) = setup_tenant_with_two_staff("manual-biz").await?;

    // Owner creates manual booking.
    app.post("/app/bookings")
        .acting_as(&owner)
        .form([
            ("service_id", service.id.to_string()),
            ("staff_id", staff1.id.to_string()),
            ("date", "2030-06-10".to_owned()),
            ("start_at", "10:00".to_owned()),
            ("status", "pending".to_owned()),
            ("customer_name", "Rina Wijaya".to_owned()),
            ("customer_phone", "081298765432".to_owned()),
        ])
        .await
        .assert_redirect();

    let mut booking = Booking::query()
        .filter(Booking::business_id.eq(biz.id))
        .first()
        .await?
        .expect("manual booking must exist");
    assert_eq!(booking.source, BookingSource::Manual);
    assert_eq!(booking.status, BookingStatus::Pending);

    // Simulate unpaid DP and verify marking DP paid promotes status to confirmed.
    laravel::model::update!(booking {
        dp_amount_required: Decimal::from(20_000_i64),
        dp_status: DpStatus::Unpaid,
    })
    .await?;

    app.patch(format!("/app/bookings/{}/dp-status", booking.id))
        .acting_as(&owner)
        .form([("dp_status", "paid")])
        .await
        .assert_redirect_to(format!("/app/bookings/{}", booking.id));

    let refreshed = Booking::find_or_fail(booking.id).await?;
    assert_eq!(refreshed.dp_status, DpStatus::Paid);
    assert_eq!(refreshed.status, BookingStatus::Confirmed);
    assert!(refreshed.paid_at.is_some());

    // Update booking status to completed.
    app.patch(format!("/app/bookings/{}/status", booking.id))
        .acting_as(&owner)
        .form([
            ("status", "completed"),
            ("internal_notes", "Pelanggan datang tepat waktu"),
        ])
        .await
        .assert_redirect_to(format!("/app/bookings/{}", booking.id));

    let completed = Booking::find_or_fail(booking.id).await?;
    assert_eq!(completed.status, BookingStatus::Completed);
    assert_eq!(
        completed.internal_notes.as_deref(),
        Some("Pelanggan datang tepat waktu")
    );

    Ok(())
}
