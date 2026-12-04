use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Business, Service, Staff};

#[model(table = "staff_services")]
pub struct StaffService {
    pub id: i64,
    pub business_id: i64,
    pub staff_id: i64,
    pub service_id: i64,
    pub created_at: Option<Timestamp>,

    #[belongs_to]
    pub business: BelongsTo<Business>,
    #[belongs_to]
    pub staff: BelongsTo<Staff>,
    #[belongs_to]
    pub service: BelongsTo<Service>,
}
