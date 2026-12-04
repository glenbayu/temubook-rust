use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Booking, Customer, Service, Staff, User, UserRole};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum DpType {
    #[default]
    Fixed,
    Percentage,
}

#[model(table = "businesses")]
pub struct Business {
    pub id: i64,
    pub owner_user_id: Option<i64>,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub address: Option<String>,
    pub google_maps_url: Option<String>,
    #[default]
    pub timezone: String,
    #[default]
    pub booking_interval: i32,
    #[default]
    pub is_active: bool,
    #[default]
    pub require_dp: bool,
    #[default]
    pub dp_type: DpType,
    #[default]
    pub dp_amount: Decimal,
    pub payment_instructions: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "owner_user_id")]
    pub owner: BelongsTo<Option<User>>,
    #[has_many]
    pub users: HasMany<User>,
    #[has_many]
    pub services: HasMany<Service>,
    #[has_many]
    pub staff: HasMany<Staff>,
    #[has_many]
    pub customers: HasMany<Customer>,
    #[has_many]
    pub bookings: HasMany<Booking>,
}

pub struct BusinessPolicy;

#[policy]
impl BusinessPolicy {
    pub fn view(user: &User, business: &Business) -> Access {
        if !user.is_active || user.business_id != Some(business.id) {
            return Access::deny_as_not_found();
        }

        Access::allow()
    }

    pub fn update(user: &User, business: &Business) -> Access {
        if user.business_id != Some(business.id) {
            return Access::deny_as_not_found();
        }

        if !user.is_active || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat mengubah pengaturan toko.");
        }

        Access::allow()
    }
}

#[factory(Business)]
pub struct BusinessFactory;

impl BusinessFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Business> {
        create!(Business {
            name: fake.company(),
            slug: fake.unique().slug(),
            timezone: "Asia/Jakarta",
            booking_interval: 30,
            is_active: true,
            require_dp: false,
            dp_type: DpType::Fixed,
            dp_amount: Decimal::from(0_i64),
        })
    }

    pub fn with_fixed_dp(self, amount: i64, instructions: impl Into<String>) -> Self {
        let instructions = instructions.into();
        self.state(move |business, _| {
            business
                .require_dp(true)
                .dp_type(DpType::Fixed)
                .dp_amount(Decimal::from(amount))
                .payment_instructions(instructions.clone())
        })
    }

    pub fn inactive(self) -> Self {
        self.state(|business, _| business.is_active(false))
    }
}
