use std::collections::{BTreeMap, HashMap, HashSet};

use laravel::prelude::Dates;
use laravel::time::{Timestamp, ToSpan, civil};
use serde::Serialize;

use crate::models::{BlockedTime, Booking, BookingStatus, Business, Service, Staff, StaffSchedule, StaffService};

#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
pub struct AvailableSlot {
    pub start_at: String,
    pub end_at: String,
    pub formatted_time: String,
    pub staff_ids: Vec<i64>,
}

pub fn normalize_timezone(raw: &str) -> &str {
    match raw.trim() {
        "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura" => raw.trim(),
        _ => "Asia/Jakarta",
    }
}

pub async fn get_available_slots(
    business: &Business,
    service_id: i64,
    date_str: &str,
    staff_id: Option<i64>,
    current_time: Option<Timestamp>,
) -> laravel::Result<Vec<AvailableSlot>> {
    if !business.is_active {
        return Ok(Vec::new());
    }

    let Ok(date) = civil::Date::strptime("%Y-%m-%d", date_str.trim()) else {
        return Ok(Vec::new());
    };

    let tz = normalize_timezone(&business.timezone);
    let Ok(day_start_zoned) = date.at(0, 0, 0, 0).in_tz(tz) else {
        return Ok(Vec::new());
    };
    let Ok(day_end_zoned) = date.at(23, 59, 59, 999_999_999).in_tz(tz) else {
        return Ok(Vec::new());
    };

    let day_start = day_start_zoned.timestamp();
    let day_end = day_end_zoned.timestamp();
    let day_of_week = date.weekday().to_monday_one_offset() as i16;
    let now = current_time.unwrap_or_else(|| laravel::now().timestamp());
    let interval_minutes = i64::from(business.booking_interval.max(1));

    let Some(service) = Service::query()
        .filter(Service::business_id.eq(business.id) & Service::id.eq(service_id) & Service::is_active.eq(true))
        .first()
        .await?
    else {
        return Ok(Vec::new());
    };

    if service.duration_minutes <= 0 {
        return Ok(Vec::new());
    }
    let duration_minutes = i64::from(service.duration_minutes);

    let assigned_links = StaffService::query()
        .filter(StaffService::business_id.eq(business.id) & StaffService::service_id.eq(service.id))
        .get()
        .await?;

    let assigned_staff_ids: HashSet<i64> = assigned_links.into_iter().map(|link| link.staff_id).collect();
    if assigned_staff_ids.is_empty() {
        return Ok(Vec::new());
    }

    let active_staff = Staff::query()
        .filter(Staff::business_id.eq(business.id) & Staff::is_active.eq(true))
        .order_by(Staff::id)
        .get()
        .await?;

    let mut eligible_staff_ids: Vec<i64> = active_staff
        .into_iter()
        .filter(|member| assigned_staff_ids.contains(&member.id))
        .map(|member| member.id)
        .collect();

    if let Some(requested_staff_id) = staff_id {
        if !eligible_staff_ids.contains(&requested_staff_id) {
            return Ok(Vec::new());
        }
        eligible_staff_ids = vec![requested_staff_id];
    }

    if eligible_staff_ids.is_empty() {
        return Ok(Vec::new());
    }

    let schedules = StaffSchedule::query()
        .filter(
            StaffSchedule::business_id.eq(business.id)
                & StaffSchedule::staff_id.is_in(&eligible_staff_ids)
                & StaffSchedule::day_of_week.eq(day_of_week)
                & StaffSchedule::is_active.eq(true),
        )
        .order_by(StaffSchedule::start_time)
        .get()
        .await?;

    if schedules.is_empty() {
        return Ok(Vec::new());
    }

    let mut schedules_by_staff: HashMap<i64, Vec<StaffSchedule>> = HashMap::new();
    for sched in schedules {
        schedules_by_staff.entry(sched.staff_id).or_default().push(sched);
    }

    let blocked_times = BlockedTime::query()
        .filter(
            BlockedTime::business_id.eq(business.id)
                & BlockedTime::start_at.lt(day_end)
                & BlockedTime::end_at.gt(day_start)
                & (BlockedTime::staff_id.is_null() | BlockedTime::staff_id.is_in(&eligible_staff_ids)),
        )
        .get()
        .await?;

    let active_statuses = [
        BookingStatus::Pending,
        BookingStatus::Confirmed,
        BookingStatus::Completed,
        BookingStatus::NoShow,
    ];
    let existing_bookings = Booking::query()
        .filter(
            Booking::business_id.eq(business.id)
                & Booking::staff_id.is_in(&eligible_staff_ids)
                & Booking::status.is_in(active_statuses)
                & Booking::start_at.lt(day_end)
                & Booking::end_at.gt(day_start),
        )
        .get()
        .await?;

    let mut grouped: BTreeMap<Timestamp, AvailableSlot> = BTreeMap::new();

    for sid in eligible_staff_ids {
        let Some(staff_schedules) = schedules_by_staff.get(&sid) else {
            continue;
        };

        for sched in staff_schedules {
            let Ok(shift_start_zoned) = date.to_datetime(sched.start_time).in_tz(tz) else {
                continue;
            };
            let Ok(shift_end_zoned) = date.to_datetime(sched.end_time).in_tz(tz) else {
                continue;
            };

            let shift_start = shift_start_zoned.timestamp();
            let shift_end = shift_end_zoned.timestamp();
            if shift_start >= shift_end {
                continue;
            }

            let mut candidate_start = shift_start;
            while candidate_start < shift_end {
                let candidate_end = candidate_start.plus(duration_minutes.minutes());
                if candidate_end > shift_end {
                    break;
                }

                if candidate_start <= now {
                    candidate_start = candidate_start.plus(interval_minutes.minutes());
                    continue;
                }

                let is_blocked = blocked_times.iter().any(|bt| {
                    (bt.staff_id.is_none() || bt.staff_id == Some(sid))
                        && candidate_start < bt.end_at
                        && candidate_end > bt.start_at
                });
                if is_blocked {
                    candidate_start = candidate_start.plus(interval_minutes.minutes());
                    continue;
                }

                let is_booked = existing_bookings
                    .iter()
                    .any(|bk| bk.staff_id == sid && candidate_start < bk.end_at && candidate_end > bk.start_at);
                if is_booked {
                    candidate_start = candidate_start.plus(interval_minutes.minutes());
                    continue;
                }

                let entry = grouped.entry(candidate_start).or_insert_with(|| {
                    let start_local = candidate_start.in_tz(tz);
                    let end_local = candidate_end.in_tz(tz);
                    let (start_iso, formatted_time) = match start_local {
                        Ok(z) => (
                            z.strftime("%Y-%m-%dT%H:%M:%S%:z").to_string(),
                            z.strftime("%H:%M").to_string(),
                        ),
                        Err(_) => (candidate_start.to_string(), String::new()),
                    };
                    let end_iso = match end_local {
                        Ok(z) => z.strftime("%Y-%m-%dT%H:%M:%S%:z").to_string(),
                        Err(_) => candidate_end.to_string(),
                    };

                    AvailableSlot {
                        start_at: start_iso,
                        end_at: end_iso,
                        formatted_time,
                        staff_ids: Vec::new(),
                    }
                });

                if !entry.staff_ids.contains(&sid) {
                    entry.staff_ids.push(sid);
                }

                candidate_start = candidate_start.plus(interval_minutes.minutes());
            }
        }
    }

    Ok(grouped.into_values().collect())
}
