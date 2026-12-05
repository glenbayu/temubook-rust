use laravel::http::{Json, StatusCode};
use laravel::validation::ValidRequest;

use crate::models::Payment;
use crate::services::reconciliation::reconcile_payment_event;

#[laravel::input]
#[validate(anyone)]
pub struct DanaSnapWebhookPayload {
    #[validate(required, max_length(100))]
    pub event_id: String,
    #[validate(required, max_length(64))]
    pub payment_id: String,
    #[validate(required, max_length(30))]
    pub status: String,
}

pub async fn dana_snap(
    input: ValidRequest<DanaSnapWebhookPayload>,
) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    let Some(signature) = input.request().header("x-signature") else {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({
                "responseCode": "4015200",
                "responseMessage": "Missing X-SIGNATURE header",
            })),
        ));
    };

    let signature = signature.trim().to_owned();
    if signature.is_empty() {
        return Ok((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({
                "responseCode": "4015200",
                "responseMessage": "Invalid signature",
            })),
        ));
    }

    if !input.status.eq_ignore_ascii_case("PAID") {
        return Ok((
            StatusCode::OK,
            Json(serde_json::json!({
                "responseCode": "2005200",
                "responseMessage": "Ignored non-paid event",
                "reconciled": false,
            })),
        ));
    }

    let Some(payment) = Payment::query()
        .filter(Payment::public_id.eq(input.payment_id.trim()))
        .first()
        .await?
    else {
        return Ok((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "responseCode": "4045200",
                "responseMessage": "Payment not found",
            })),
        ));
    };

    let reconciled =
        reconcile_payment_event(input.event_id.trim(), "DANA_SNAP_NOTIFY", payment.id, &signature, None).await?;

    Ok((
        StatusCode::OK,
        Json(serde_json::json!({
            "responseCode": "2005200",
            "responseMessage": "Successful",
            "reconciled": reconciled,
        })),
    ))
}
