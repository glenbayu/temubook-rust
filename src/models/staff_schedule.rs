use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::{Timestamp, civil};

use crate::models::{Business, Staff};

#[model(table = "staff_schedules")]
pub struct StaffSchedule {
    pub id: i64,
    pub business_id: i64,
    pub staff_id: i64,
    pub day_of_week: i16,
    pub start_time: civil::Time,
    pub end_time: civil::Time,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to]
    pub staff: BelongsTo<Staff>,
}

#[factory(StaffSchedule)]
pub struct StaffScheduleFactory;

impl StaffScheduleFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<StaffSchedule> {
        create!(StaffSchedule {
            business: Business::factory(),
            staff: Staff::factory(),
            day_of_week: 1_i16,
            start_time: civil::time(9, 0, 0, 0),
            end_time: civil::time(17, 0, 0, 0),
            is_active: true,
        })
    }
}
