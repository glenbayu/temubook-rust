use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Booking, Business, User, UserRole};

#[model(table = "customers")]
pub struct Customer {
    pub id: i64,
    pub business_id: i64,
    pub name: String,
    pub phone: String,
    pub email: Option<String>,
    pub notes: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[has_many]
    pub bookings: HasMany<Booking>,
}

pub struct CustomerPolicy;

#[policy]
impl CustomerPolicy {
    pub fn view(user: &User, customer: &Customer) -> Access {
        if user.business_id != Some(customer.business_id) {
            return Access::deny_as_not_found();
        }

        if !user.is_active || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat mengakses data pelanggan.");
        }

        Access::allow()
    }
}

#[factory(Customer)]
pub struct CustomerFactory;

impl CustomerFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Customer> {
        create!(Customer {
            business: Business::factory(),
            name: fake.name(),
            phone: format!("0812{}", fake.number(10000000_u64..=99999999_u64)),
            email: fake.email(),
        })
    }
}
