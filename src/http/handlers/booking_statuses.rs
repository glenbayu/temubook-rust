use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::bookings;
use crate::models::{Booking, BookingPolicy, BookingStatus, User};

#[laravel::input]
#[validate(authorize(BookingPolicy::update, route("booking")))]
pub struct BookingStatusInput {
    #[validate(required, one_of("pending", "confirmed", "completed", "cancelled", "no_show"))]
    pub status: String,
    #[validate(max_length(1000))]
    pub internal_notes: Option<String>,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut booking: Booking,
    Valid(input): Valid<BookingStatusInput>,
) -> laravel::Result<Redirect> {
    user.authorize(BookingPolicy::update, &booking).await?;

    let next_status = match input.status.as_str() {
        "pending" => BookingStatus::Pending,
        "confirmed" => BookingStatus::Confirmed,
        "completed" => BookingStatus::Completed,
        "cancelled" => BookingStatus::Cancelled,
        "no_show" => BookingStatus::NoShow,
        _ => BookingStatus::Pending,
    };

    let notes = input
        .internal_notes
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_owned)
        .or_else(|| booking.internal_notes.clone());

    update!(booking {
        status: next_status,
        internal_notes: notes.as_deref(),
    })
    .await?;

    inertia::flash("toast", "Status booking berhasil diperbarui.")?;

    Ok(redirect!(bookings::show, &booking))
}
