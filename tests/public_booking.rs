use app::models::{
    BlockedTime, Booking, BookingStatus, Business, DpStatus, DpType, Service, Staff, StaffSchedule, StaffService,
};
use app::services::availability::get_available_slots;
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use laravel::time::civil;

async fn setup_bookable_business(
    slug: &str,
    timezone: &str,
    require_dp: bool,
    dp_type: DpType,
    dp_amount: i64,
) -> laravel::Result<(Business, Service, Staff)> {
    let business = create!(Business {
        name: format!("Bisnis {slug}"),
        slug,
        timezone,
        booking_interval: 30,
        is_active: true,
        require_dp,
        dp_type,
        dp_amount: Decimal::from(dp_amount),
        payment_instructions: Some("BCA 1234567890 a/n TemuBook".to_owned()),
    })
    .await?;

    let service = create!(Service {
        business_id: business.id,
        name: "Potong Rambut Premium",
        duration_minutes: 30,
        price: Decimal::from(100_000_i64),
        is_active: true,
    })
    .await?;

    let staff = create!(Staff {
        business_id: business.id,
        name: "Andi Barber",
        is_active: true,
    })
    .await?;

    create!(StaffService {
        business_id: business.id,
        staff_id: staff.id,
        service_id: service.id,
    })
    .await?;

    let target_date = civil::Date::strptime("%Y-%m-%d", "2030-05-15").expect("valid date");
    let day_of_week = target_date.weekday().to_monday_one_offset() as i16;

    create!(StaffSchedule {
        business_id: business.id,
        staff_id: staff.id,
        day_of_week,
        start_time: civil::Time::constant(9, 0, 0, 0),
        end_time: civil::Time::constant(11, 0, 0, 0),
        is_active: true,
    })
    .await?;

    create!(StaffSchedule {
        business_id: business.id,
        staff_id: staff.id,
        day_of_week,
        start_time: civil::Time::constant(13, 0, 0, 0),
        end_time: civil::Time::constant(14, 0, 0, 0),
        is_active: true,
    })
    .await?;

    Ok((business, service, staff))
}

#[laravel::test]
async fn deterministic_availability_respects_timezone_split_shifts_blocked_times_and_same_day_buffer(
    _app: Application,
) -> laravel::Result<()> {
    let (business, service, staff) =
        setup_bookable_business("wit-studio", "Asia/Jayapura", false, DpType::Fixed, 0).await?;

    let date = civil::Date::strptime("%Y-%m-%d", "2030-05-15").expect("valid date");
    let block_start = date.at(10, 0, 0, 0).in_tz("Asia/Jayapura").expect("tz").timestamp();
    let block_end = date.at(10, 30, 0, 0).in_tz("Asia/Jayapura").expect("tz").timestamp();

    create!(BlockedTime {
        business_id: business.id,
        staff_id: Some(staff.id),
        start_at: block_start,
        end_at: block_end,
        reason: Some("Istirahat".to_owned()),
    })
    .await?;

    // Simulated current time: 09:15 WIT -> 09:00 slot must be pruned, 09:30 kept, 10:00 blocked, 10:30 kept, 13:00 & 13:30 kept.
    let now_wit = date.at(9, 15, 0, 0).in_tz("Asia/Jayapura").expect("tz").timestamp();
    let slots = get_available_slots(&business, service.id, "2030-05-15", Some(staff.id), Some(now_wit)).await?;

    let times: Vec<&str> = slots.iter().map(|s| s.formatted_time.as_str()).collect();
    assert_eq!(times, vec!["09:30", "10:30", "13:00", "13:30"]);
    assert!(slots[0].start_at.ends_with("+09:00"));

    Ok(())
}

#[laravel::test]
async fn public_booking_flow_validates_cross_tenant_resources_calculates_dp_and_renders_confirmation(
    app: Application,
) -> laravel::Result<()> {
    let (business_a, service_a, staff_a) =
        setup_bookable_business("salon-alpha", "Asia/Jakarta", true, DpType::Percentage, 25).await?;

    let (_business_b, service_b, staff_b) =
        setup_bookable_business("salon-beta", "Asia/Jakarta", false, DpType::Fixed, 0).await?;

    app.get("/b/salon-alpha").await.assert_ok();

    let availability_res = app
        .get(format!(
            "/b/salon-alpha/availability?service_id={}&date=2030-05-15&staff_id={}",
            service_a.id, staff_a.id
        ))
        .await;
    availability_res.assert_ok();

    let body: serde_json::Value = availability_res.json();
    assert_eq!(body["ok"], true);
    let first_start = body["slots"][0]["start_at"].as_str().expect("slot start_at").to_owned();

    // Cross-tenant service_id & staff_id must be rejected.
    app.post("/b/salon-alpha/book")
        .from("/b/salon-alpha")
        .form([
            ("service_id", service_b.id.to_string()),
            ("staff_id", staff_b.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", first_start.clone()),
            ("customer_name", "Budi Santoso".to_owned()),
            ("customer_phone", "081234567890".to_owned()),
        ])
        .await
        .assert_redirect_back_with_errors(&["service_id"]);

    // Invalid Indonesian WA phone must be rejected.
    app.post("/b/salon-alpha/review")
        .from("/b/salon-alpha")
        .form([
            ("service_id", service_a.id.to_string()),
            ("staff_id", staff_a.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", first_start.clone()),
            ("customer_name", "Budi Santoso".to_owned()),
            ("customer_phone", "12345".to_owned()),
        ])
        .await
        .assert_redirect_back_with_errors(&["customer_phone"]);

    // Valid review renders Review page.
    app.post("/b/salon-alpha/review")
        .form([
            ("service_id", service_a.id.to_string()),
            ("staff_id", staff_a.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", first_start.clone()),
            ("customer_name", "Budi Santoso".to_owned()),
            ("customer_phone", "081234567890".to_owned()),
        ])
        .await
        .assert_ok();

    // Valid book creates booking with 25% DP (25,000) and redirects to confirmation.
    let book_res = app
        .post("/b/salon-alpha/book")
        .form([
            ("service_id", service_a.id.to_string()),
            ("staff_id", staff_a.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", first_start),
            ("customer_name", "Budi Santoso".to_owned()),
            ("customer_phone", "081234567890".to_owned()),
        ])
        .await;
    book_res.assert_redirect();

    let booking = Booking::query()
        .filter(Booking::business_id.eq(business_a.id))
        .first()
        .await?
        .expect("booking must exist");

    assert_eq!(booking.status, BookingStatus::Pending);
    assert_eq!(booking.dp_status, DpStatus::Unpaid);
    assert_eq!(booking.dp_amount_required, Decimal::from(25_000_i64));
    book_res.assert_redirect_to(format!("/b/salon-alpha/confirmation/{}", booking.booking_reference));

    app.get(format!("/b/salon-alpha/confirmation/{}", booking.booking_reference))
        .await
        .assert_ok();

    let status_res = app
        .get(format!("/b/salon-alpha/payment-status/{}", booking.booking_reference))
        .await;
    status_res.assert_ok();
    let status_json: serde_json::Value = status_res.json();
    assert_eq!(status_json["success"], true);
    assert_eq!(status_json["is_paid"], false);

    Ok(())
}

#[laravel::test]
async fn concurrent_bookings_for_same_staff_slot_allow_only_one_success(app: Application) -> laravel::Result<()> {
    let (business, service, staff) =
        setup_bookable_business("concurrent-barber", "Asia/Jakarta", false, DpType::Fixed, 0).await?;

    let availability_res = app
        .get(format!(
            "/b/concurrent-barber/availability?service_id={}&date=2030-05-15&staff_id={}",
            service.id, staff.id
        ))
        .await;
    availability_res.assert_ok();
    let body: serde_json::Value = availability_res.json();
    let slot_start = body["slots"][0]["start_at"].as_str().expect("slot start_at").to_owned();

    let req1 = app
        .post("/b/concurrent-barber/book")
        .from("/b/concurrent-barber")
        .form([
            ("service_id", service.id.to_string()),
            ("staff_id", staff.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", slot_start.clone()),
            ("customer_name", "Pelanggan Satu".to_owned()),
            ("customer_phone", "081234567891".to_owned()),
        ]);

    let req2 = app
        .post("/b/concurrent-barber/book")
        .from("/b/concurrent-barber")
        .form([
            ("service_id", service.id.to_string()),
            ("staff_id", staff.id.to_string()),
            ("date", "2030-05-15".to_owned()),
            ("start_at", slot_start),
            ("customer_name", "Pelanggan Dua".to_owned()),
            ("customer_phone", "081234567892".to_owned()),
        ]);

    let (res1, res2) = tokio::join!(req1, req2);

    let bookings = Booking::query()
        .filter(Booking::business_id.eq(business.id))
        .get()
        .await?;
    assert_eq!(bookings.len(), 1, "exactly one concurrent booking must succeed");

    let location1 = res1.header("location").unwrap_or_default().to_owned();
    let location2 = res2.header("location").unwrap_or_default().to_owned();
    let confirmed_count = [location1.as_str(), location2.as_str()]
        .iter()
        .filter(|loc| loc.contains("/confirmation/"))
        .count();
    assert_eq!(confirmed_count, 1);

    Ok(())
}
