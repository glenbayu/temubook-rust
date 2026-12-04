use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::{Dates, Timestamp, ToSpan};

use crate::models::{Business, Staff};

#[model(table = "blocked_times")]
pub struct BlockedTime {
    pub id: i64,
    pub business_id: i64,
    pub staff_id: Option<i64>,
    pub start_at: Timestamp,
    pub end_at: Timestamp,
    pub reason: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to]
    pub staff: BelongsTo<Option<Staff>>,
}

#[factory(BlockedTime)]
pub struct BlockedTimeFactory;

impl BlockedTimeFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<BlockedTime> {
        let now = laravel::now();
        create!(BlockedTime {
            business: Business::factory(),
            start_at: now.plus(1.days()).timestamp(),
            end_at: now.plus(1.days()).plus(1.hours()).timestamp(),
            reason: "Istirahat",
        })
    }
}
