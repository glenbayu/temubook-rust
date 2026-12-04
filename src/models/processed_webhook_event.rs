use laravel::model::model;
use laravel::time::Timestamp;

#[model(table = "processed_webhook_events")]
pub struct ProcessedWebhookEvent {
    pub id: i64,
    pub event_id: String,
    pub event_type: String,
    pub payload_hash: String,
    pub status: String,
    pub received_at: Timestamp,
    pub processed_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
