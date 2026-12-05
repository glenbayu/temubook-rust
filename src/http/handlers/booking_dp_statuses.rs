use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::bookings;
use crate::models::{Booking, BookingPolicy, BookingStatus, DpStatus, User};

#[laravel::input]
#[validate(authorize(BookingPolicy::update, route("booking")))]
pub struct BookingDpStatusInput {
    #[validate(required, one_of("unpaid", "paid", "waived"))]
    pub dp_status: String,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut booking: Booking,
    Valid(input): Valid<BookingDpStatusInput>,
) -> laravel::Result<Redirect> {
    user.authorize(BookingPolicy::update, &booking).await?;

    let next_dp_status = match input.dp_status.as_str() {
        "paid" => DpStatus::Paid,
        "waived" => DpStatus::Waived,
        _ => DpStatus::Unpaid,
    };

    let next_booking_status = if next_dp_status == DpStatus::Paid && booking.status == BookingStatus::Pending {
        BookingStatus::Confirmed
    } else {
        booking.status
    };

    let paid_at = if next_dp_status == DpStatus::Paid {
        Some(booking.paid_at.unwrap_or_else(|| laravel::now().timestamp()))
    } else {
        None
    };

    let payment_status = if next_dp_status == DpStatus::Paid {
        Some("PAID")
    } else {
        Some("PENDING")
    };

    update!(booking {
        dp_status: next_dp_status,
        status: next_booking_status,
        paid_at: paid_at,
        payment_status: payment_status,
    })
    .await?;

    inertia::flash(
        "toast",
        if next_dp_status == DpStatus::Paid {
            "Pembayaran DP ditandai lunas dan booking dikonfirmasi."
        } else {
            "Status DP booking diperbarui."
        },
    )?;

    Ok(redirect!(bookings::show, &booking))
}
