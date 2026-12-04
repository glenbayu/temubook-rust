use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::{Timestamp, ToSpan};
use serde::{Deserialize, Serialize};

use crate::models::{Business, Customer, Service, Staff, User, UserRole};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum BookingStatus {
    #[default]
    Pending,
    Confirmed,
    Completed,
    Cancelled,
    NoShow,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum DpStatus {
    #[default]
    Unpaid,
    Paid,
    Waived,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum BookingSource {
    #[default]
    Public,
    Manual,
}

#[model(table = "bookings")]
pub struct Booking {
    pub id: i64,
    pub business_id: i64,
    pub customer_id: i64,
    pub service_id: i64,
    pub staff_id: i64,
    pub booking_reference: String,
    pub start_at: Timestamp,
    pub end_at: Timestamp,
    #[default]
    pub status: BookingStatus,
    pub service_name_snapshot: String,
    pub duration_minutes_snapshot: i32,
    pub price_snapshot: Decimal,
    #[default]
    pub dp_amount_required: Decimal,
    #[default]
    pub dp_status: DpStatus,
    pub payment_id: Option<String>,
    pub payment_reference: Option<String>,
    #[default]
    pub payment_status: Option<String>,
    pub payment_qris_payload: Option<String>,
    pub paid_at: Option<Timestamp>,
    pub customer_notes: Option<String>,
    pub internal_notes: Option<String>,
    #[default]
    pub source: BookingSource,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to]
    pub customer: BelongsTo<Customer>,
    #[belongs_to]
    pub service: BelongsTo<Service>,
    #[belongs_to]
    pub staff: BelongsTo<Staff>,
}

pub struct BookingPolicy;

#[policy]
impl BookingPolicy {
    pub fn view_any(user: &User) -> Access {
        if !user.is_active || user.business_id.is_none() {
            return Access::deny("Akun Anda tidak aktif atau belum terhubung ke bisnis.");
        }

        Access::allow()
    }

    pub fn create(user: &User) -> Access {
        if !user.is_active || user.business_id.is_none() || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat membuat booking manual.");
        }

        Access::allow()
    }

    pub async fn view(user: &User, booking: &Booking) -> laravel::Result<Access> {
        Self::can_access_booking(user, booking).await
    }

    pub async fn update(user: &User, booking: &Booking) -> laravel::Result<Access> {
        Self::can_access_booking(user, booking).await
    }
}

impl BookingPolicy {
    async fn can_access_booking(user: &User, booking: &Booking) -> laravel::Result<Access> {
        if user.business_id != Some(booking.business_id) {
            return Ok(Access::deny_as_not_found());
        }

        if !user.is_active {
            return Ok(Access::deny("Akun Anda sedang dinonaktifkan."));
        }

        if user.role == UserRole::Owner {
            return Ok(Access::allow());
        }

        let staff = Staff::query()
            .filter(Staff::user_id.eq(user.id) & Staff::business_id.eq(booking.business_id))
            .first()
            .await?;

        if staff.is_some_and(|member| member.id == booking.staff_id) {
            Ok(Access::allow())
        } else {
            Ok(Access::deny(
                "Anda hanya dapat mengakses booking yang ditugaskan kepada Anda.",
            ))
        }
    }
}

#[factory(Booking)]
pub struct BookingFactory;

impl BookingFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Booking> {
        let start = laravel::now().plus(1.days());
        let end = start.plus(30.minutes());
        create!(Booking {
            business: Business::factory(),
            customer: Customer::factory(),
            service: Service::factory(),
            staff: Staff::factory(),
            booking_reference: format!("BK-{}", fake.unique().alphanumeric(8).to_uppercase()),
            start_at: start.timestamp(),
            end_at: end.timestamp(),
            status: BookingStatus::Pending,
            service_name_snapshot: "Potong Rambut",
            duration_minutes_snapshot: 30,
            price_snapshot: Decimal::from(50_000_i64),
            dp_amount_required: Decimal::from(0_i64),
            dp_status: DpStatus::Unpaid,
            source: BookingSource::Public,
        })
    }
}
