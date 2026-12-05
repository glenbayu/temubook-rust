use app::models::{
    Booking, BookingSource, BookingStatus, Business, Customer, DpStatus, DpType, Merchant, MerchantQris, Payment,
    ProcessedWebhookEvent, ProviderConfig, Service, Staff, User, UserRole,
};
use app::services::payment::{generate_dynamic_qris_payload, initiate_payment_for_booking, is_provider_allowed};
use app::services::reconciliation::{expire_overdue_payments, record_provider_auth_expired};
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

const SAMPLE_STATIC_QRIS: &str = "00020101021126570011ID.DANA.WWW011893600915000000000102090000000010303UMI51440014ID.CO.QRIS.WWW0215ID10200000000010303UMI5204599953033605802ID5908TemuBook6007Jakarta6105123456304ABCD";

async fn setup_payment_fixture(slug: &str) -> laravel::Result<(Business, User, Merchant, Booking)> {
    let business = create!(Business {
        name: format!("Bisnis {slug}"),
        slug,
        timezone: "Asia/Jakarta",
        booking_interval: 30,
        is_active: true,
        require_dp: true,
        dp_type: DpType::Fixed,
        dp_amount: Decimal::from(50_000_i64),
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

    let merchant = create!(Merchant {
        public_id: format!("mrc_{}", business.id),
        business_id: Some(business.id),
        name: &business.name,
        provider: "STATIC_QRIS",
        status: "ACTIVE",
        collection_mode: "STATIC_QRIS_RECONCILIATION",
    })
    .await?;

    create!(MerchantQris {
        merchant_id: merchant.id,
        static_qris: SAMPLE_STATIC_QRIS,
        is_active: true,
    })
    .await?;

    let customer = create!(Customer {
        business_id: business.id,
        name: "Dewi Lestari",
        phone: "081234567890",
    })
    .await?;

    let service = create!(Service {
        business_id: business.id,
        name: "Facial Glow",
        duration_minutes: 60,
        price: Decimal::from(150_000_i64),
        is_active: true,
    })
    .await?;

    let staff = create!(Staff {
        business_id: business.id,
        name: "Tari",
        is_active: true,
    })
    .await?;

    let start = laravel::now().plus(1.days()).timestamp();
    let end = start.plus(60.minutes());
    let booking = create!(Booking {
        business_id: business.id,
        customer_id: customer.id,
        service_id: service.id,
        staff_id: staff.id,
        booking_reference: format!("TB-PAY-{}", business.id),
        start_at: start,
        end_at: end,
        status: BookingStatus::Pending,
        service_name_snapshot: &service.name,
        duration_minutes_snapshot: 60,
        price_snapshot: Decimal::from(150_000_i64),
        dp_amount_required: Decimal::from(50_000_i64),
        dp_status: DpStatus::Unpaid,
        source: BookingSource::Public,
    })
    .await?;

    Ok((business, owner, merchant, booking))
}

#[laravel::test]
async fn unique_amount_allocation_and_dynamic_qris_generation_never_collide(_app: Application) -> laravel::Result<()> {
    let payload = generate_dynamic_qris_payload(SAMPLE_STATIC_QRIS, 50_001);
    assert!(payload.contains("540550001"));
    assert!(payload.contains("010212"));

    let (business, _owner, _merchant, booking1) = setup_payment_fixture("qris-one").await?;

    let p1 = initiate_payment_for_booking(&booking1, None)
        .await?
        .expect("payment 1 created");
    assert_eq!(p1.base_amount, 50_000);
    assert_eq!(p1.unique_amount, 50_001);

    let start2 = laravel::now().plus(2.days()).timestamp();
    let booking2 = create!(Booking {
        business_id: business.id,
        customer_id: booking1.customer_id,
        service_id: booking1.service_id,
        staff_id: booking1.staff_id,
        booking_reference: "TB-PAY-SECOND",
        start_at: start2,
        end_at: start2.plus(60.minutes()),
        status: BookingStatus::Pending,
        service_name_snapshot: &booking1.service_name_snapshot,
        duration_minutes_snapshot: 60,
        price_snapshot: Decimal::from(150_000_i64),
        dp_amount_required: Decimal::from(50_000_i64),
        dp_status: DpStatus::Unpaid,
        source: BookingSource::Public,
    })
    .await?;

    let p2 = initiate_payment_for_booking(&booking2, None)
        .await?
        .expect("payment 2 created");
    assert_eq!(p2.unique_amount, 50_002);
    assert_ne!(p1.unique_amount, p2.unique_amount);

    Ok(())
}

#[laravel::test]
async fn webhook_reconciliation_is_idempotent_and_promotes_booking_to_confirmed(
    app: Application,
) -> laravel::Result<()> {
    let (_business, _owner, _merchant, booking) = setup_payment_fixture("webhook-biz").await?;
    let payment = initiate_payment_for_booking(&booking, None)
        .await?
        .expect("payment created");

    let res1 = app
        .post("/webhooks/payments/dana-snap")
        .header("x-signature", "valid-sig-123")
        .json(serde_json::json!({
            "event_id": "evt-dana-001",
            "payment_id": payment.public_id,
            "status": "PAID",
        }))
        .await;
    res1.assert_ok();
    let json1: serde_json::Value = res1.json();
    assert_eq!(json1["reconciled"], true);

    // Duplicate webhook with same event_id must be idempotent no-op.
    let res2 = app
        .post("/webhooks/payments/dana-snap")
        .header("x-signature", "valid-sig-123")
        .json(serde_json::json!({
            "event_id": "evt-dana-001",
            "payment_id": payment.public_id,
            "status": "PAID",
        }))
        .await;
    res2.assert_ok();
    let json2: serde_json::Value = res2.json();
    assert_eq!(json2["reconciled"], false);

    let updated_booking = Booking::find_or_fail(booking.id).await?;
    assert_eq!(updated_booking.dp_status, DpStatus::Paid);
    assert_eq!(updated_booking.status, BookingStatus::Confirmed);

    let event_count = ProcessedWebhookEvent::query()
        .filter(ProcessedWebhookEvent::event_id.eq("evt-dana-001"))
        .count()
        .await?;
    assert_eq!(event_count, 1);

    Ok(())
}

#[laravel::test]
async fn provider_guardrail_and_role_access_and_auto_expire_work_correctly(app: Application) -> laravel::Result<()> {
    assert!(!is_provider_allowed("PRIVATE_WEB_DASHBOARD_API", "production", false));
    assert!(is_provider_allowed("PRIVATE_WEB_DASHBOARD_API", "production", true));
    assert!(is_provider_allowed("OFFICIAL_PARTNER_API", "production", false));

    let (business, owner, merchant, booking) = setup_payment_fixture("expire-biz").await?;
    let staff_user = create!(User {
        business_id: Some(business.id),
        name: "Staff",
        email: "staff@expire-biz.test",
        password: "password123",
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    app.get("/app/payments").acting_as(&owner).await.assert_ok();
    app.get("/app/payments").acting_as(&staff_user).await.assert_forbidden();

    let cfg = create!(ProviderConfig {
        merchant_id: merchant.id,
        provider: "GOPAY_FEED",
        is_enabled: true,
    })
    .await?;
    let cooled = record_provider_auth_expired(cfg, None).await?;
    assert!(cooled.cooldown_until.is_some());
    assert_eq!(cooled.last_error.as_deref(), Some("AUTH_EXPIRED"));

    let payment = initiate_payment_for_booking(&booking, None)
        .await?
        .expect("payment created");
    let expired = expire_overdue_payments(Some(payment.expires_at.plus(1.minutes()))).await?;
    assert_eq!(expired, 1);

    let expired_payment = Payment::find_or_fail(payment.id).await?;
    assert_eq!(expired_payment.status, "EXPIRED");

    let cancelled_booking = Booking::find_or_fail(booking.id).await?;
    assert_eq!(cancelled_booking.status, BookingStatus::Cancelled);

    Ok(())
}
