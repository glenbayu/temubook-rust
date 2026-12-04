use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::numeric::Decimal;
use laravel::time::Timestamp;

use crate::models::{Business, Staff, User, UserRole};

#[model(table = "services")]
pub struct Service {
    pub id: i64,
    pub business_id: i64,
    pub name: String,
    pub description: Option<String>,
    pub duration_minutes: i32,
    #[default]
    pub price: Decimal,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to_many(table = "staff_services")]
    pub staff: BelongsToMany<Staff>,
}

pub struct ServicePolicy;

#[policy]
impl ServicePolicy {
    pub fn view_any(user: &User) -> Access {
        Self::owner_access(user)
    }

    pub fn create(user: &User) -> Access {
        Self::owner_access(user)
    }

    pub fn view(user: &User, service: &Service) -> Access {
        Self::owner_of_record(user, service)
    }

    pub fn update(user: &User, service: &Service) -> Access {
        Self::owner_of_record(user, service)
    }

    pub fn delete(user: &User, service: &Service) -> Access {
        Self::owner_of_record(user, service)
    }
}

impl ServicePolicy {
    fn owner_access(user: &User) -> Access {
        if !user.is_active || user.business_id.is_none() || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat mengelola layanan.");
        }

        Access::allow()
    }

    fn owner_of_record(user: &User, service: &Service) -> Access {
        if user.business_id != Some(service.business_id) {
            return Access::deny_as_not_found();
        }

        Self::owner_access(user)
    }
}

#[factory(Service)]
pub struct ServiceFactory;

impl ServiceFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Service> {
        create!(Service {
            business: Business::factory(),
            name: fake.words(2),
            duration_minutes: 30,
            price: Decimal::from(50_000_i64),
            is_active: true,
        })
    }

    pub fn inactive(self) -> Self {
        self.state(|service, _| service.is_active(false))
    }
}
