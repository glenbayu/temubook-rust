use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, BelongsToMany, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{BlockedTime, Booking, Business, Service, StaffSchedule, User, UserRole};

#[model(table = "staff")]
pub struct Staff {
    pub id: i64,
    pub business_id: i64,
    pub user_id: Option<i64>,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
    #[belongs_to_many(table = "staff_services")]
    pub services: BelongsToMany<Service>,
    #[has_many]
    pub schedules: HasMany<StaffSchedule>,
    #[has_many]
    pub blocked_times: HasMany<BlockedTime>,
    #[has_many]
    pub bookings: HasMany<Booking>,
}

pub struct StaffPolicy;

#[policy]
impl StaffPolicy {
    pub fn view_any(user: &User) -> Access {
        Self::owner_access(user)
    }

    pub fn create(user: &User) -> Access {
        Self::owner_access(user)
    }

    pub fn view(user: &User, staff: &Staff) -> Access {
        Self::owner_of_record(user, staff)
    }

    pub fn update(user: &User, staff: &Staff) -> Access {
        Self::owner_of_record(user, staff)
    }

    pub fn delete(user: &User, staff: &Staff) -> Access {
        Self::owner_of_record(user, staff)
    }
}

impl StaffPolicy {
    fn owner_access(user: &User) -> Access {
        if !user.is_active || user.business_id.is_none() || user.role != UserRole::Owner {
            return Access::deny("Hanya pemilik bisnis yang dapat mengelola staf.");
        }

        Access::allow()
    }

    fn owner_of_record(user: &User, staff: &Staff) -> Access {
        if user.business_id != Some(staff.business_id) {
            return Access::deny_as_not_found();
        }

        Self::owner_access(user)
    }
}

#[factory(Staff)]
pub struct StaffFactory;

impl StaffFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Staff> {
        create!(Staff {
            business: Business::factory(),
            name: fake.name(),
            email: fake.unique().email(),
            phone: fake.phone_number(),
            is_active: true,
        })
    }

    pub fn inactive(self) -> Self {
        self.state(|staff, _| staff.is_active(false))
    }
}
