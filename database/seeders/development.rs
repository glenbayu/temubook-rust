use laravel::db::seeder;
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::time::civil;

use crate::models::{Business, DpType, Service, Staff, StaffSchedule, StaffService, User, UserRole};

struct TenantSeedSpec {
    business_name: &'static str,
    slug: &'static str,
    description: &'static str,
    phone: &'static str,
    address: &'static str,
    google_maps_url: &'static str,
    timezone: &'static str,
    require_dp: bool,
    dp_type: DpType,
    dp_amount: i64,
    payment_instructions: Option<&'static str>,
    owner_name: &'static str,
    owner_email: &'static str,
    staff_name: &'static str,
    staff_email: &'static str,
    staff_phone: &'static str,
    services: &'static [(&'static str, &'static str, i32, i64)],
}

const TENANTS: &[TenantSeedSpec] = &[
    TenantSeedSpec {
        business_name: "Barbershop Alpha",
        slug: "barbershop-alpha",
        description: "Barbershop modern dengan layanan potong rambut presisi dan grooming pria.",
        phone: "081211112222",
        address: "Jl. Kemang Raya No. 18, Jakarta Selatan",
        google_maps_url: "https://maps.google.com/?q=Kemang+Jakarta+Selatan",
        timezone: "Asia/Jakarta",
        require_dp: true,
        dp_type: DpType::Fixed,
        dp_amount: 25_000,
        payment_instructions: Some("BCA 1234567890 a.n. Barbershop Alpha"),
        owner_name: "Raka Pratama",
        owner_email: "owner@barbershop-alpha.test",
        staff_name: "Dimas Barber",
        staff_email: "dimas@barbershop-alpha.test",
        staff_phone: "081211113333",
        services: &[
            (
                "Haircut & Wash",
                "Potong rambut rapi + cuci rambut + styling.",
                45,
                75_000,
            ),
            (
                "Beard Trim",
                "Perapian jenggot dan kumis dengan handuk hangat.",
                30,
                45_000,
            ),
            (
                "Complete Grooming",
                "Paket potong rambut, beard trim, dan pijat kepala.",
                60,
                110_000,
            ),
        ],
    },
    TenantSeedSpec {
        business_name: "Salon Beta Beauty",
        slug: "salon-beta-beauty",
        description: "Salon kecantikan wanita, perawatan rambut, dan nail art di Bali.",
        phone: "081322224444",
        address: "Jl. Sunset Road No. 88, Badung, Bali",
        google_maps_url: "https://maps.google.com/?q=Sunset+Road+Bali",
        timezone: "Asia/Makassar",
        require_dp: true,
        dp_type: DpType::Percentage,
        dp_amount: 50,
        payment_instructions: Some("Mandiri 1450012345678 a.n. Salon Beta Beauty"),
        owner_name: "Sinta Dewi",
        owner_email: "owner@salon-beta.test",
        staff_name: "Nadia Stylist",
        staff_email: "nadia@salon-beta.test",
        staff_phone: "081322225555",
        services: &[
            (
                "Creambath & Blow",
                "Perawatan rambut bernutrisi dan blow dry.",
                60,
                150_000,
            ),
            (
                "Gel Manicure",
                "Perawatan kuku dan kutikula dengan cat gel tahan lama.",
                60,
                180_000,
            ),
        ],
    },
    TenantSeedSpec {
        business_name: "Studio Gamma Creative",
        slug: "studio-gamma-creative",
        description: "Studio foto potret, pasfoto profesional, dan sesi katalog UMKM.",
        phone: "081533336666",
        address: "Jl. Ahmad Yani No. 42, Jayapura",
        google_maps_url: "https://maps.google.com/?q=Jayapura",
        timezone: "Asia/Jayapura",
        require_dp: false,
        dp_type: DpType::Fixed,
        dp_amount: 0,
        payment_instructions: None,
        owner_name: "Bagus Wijaya",
        owner_email: "owner@studio-gamma.test",
        staff_name: "Fajar Photographer",
        staff_email: "fajar@studio-gamma.test",
        staff_phone: "081533337777",
        services: &[
            (
                "Portrait Session 30m",
                "Sesi foto studio 30 menit + 5 file edit.",
                30,
                200_000,
            ),
            (
                "Product Shoot 60m",
                "Foto produk UMKM hingga 10 SKU siap katalog.",
                60,
                450_000,
            ),
        ],
    },
];

#[seeder(without_events)]
pub async fn development() -> laravel::Result<()> {
    for spec in TENANTS {
        seed_tenant(spec).await?;
    }

    Ok(())
}

async fn seed_tenant(spec: &TenantSeedSpec) -> laravel::Result<()> {
    if Business::query().filter(Business::slug.eq(spec.slug)).exists().await? {
        return Ok(());
    }

    let mut business = create!(Business {
        name: spec.business_name,
        slug: spec.slug,
        description: spec.description,
        email: spec.owner_email,
        phone: spec.phone,
        address: spec.address,
        google_maps_url: spec.google_maps_url,
        timezone: spec.timezone,
        booking_interval: 30,
        is_active: true,
        require_dp: spec.require_dp,
        dp_type: spec.dp_type,
        dp_amount: Decimal::from(spec.dp_amount),
        payment_instructions: spec.payment_instructions,
    })
    .await?;

    let owner = create!(User {
        business_id: business.id,
        name: spec.owner_name,
        email: spec.owner_email,
        email_verified_at: laravel::now(),
        password: "password123",
        role: UserRole::Owner,
        is_active: true,
    })
    .await?;

    update!(business {
        owner_user_id: owner.id,
    })
    .await?;

    let staff_user = create!(User {
        business_id: business.id,
        name: spec.staff_name,
        email: spec.staff_email,
        email_verified_at: laravel::now(),
        password: "password123",
        role: UserRole::Staff,
        is_active: true,
    })
    .await?;

    let staff = create!(Staff {
        business_id: business.id,
        user_id: staff_user.id,
        name: spec.staff_name,
        email: spec.staff_email,
        phone: spec.staff_phone,
        is_active: true,
    })
    .await?;

    for (name, description, duration_minutes, price) in spec.services {
        let service = create!(Service {
            business_id: business.id,
            name: *name,
            description: *description,
            duration_minutes: *duration_minutes,
            price: Decimal::from(*price),
            is_active: true,
        })
        .await?;

        create!(StaffService {
            business_id: business.id,
            staff_id: staff.id,
            service_id: service.id,
        })
        .await?;
    }

    // Monday..Saturday (1..=6) working hours 09:00-17:00
    for day_of_week in 1_i16..=6_i16 {
        create!(StaffSchedule {
            business_id: business.id,
            staff_id: staff.id,
            day_of_week,
            start_time: civil::time(9, 0, 0, 0),
            end_time: civil::time(17, 0, 0, 0),
            is_active: true,
        })
        .await?;
    }

    Ok(())
}
