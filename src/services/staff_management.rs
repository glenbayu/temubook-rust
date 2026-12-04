use std::collections::HashSet;

use laravel::db;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::{Timestamp, civil};
use laravel::validation::invalid;

use crate::models::{BlockedTime, Service, Staff, StaffSchedule, StaffService};

pub fn parse_schedule_time(raw: &str) -> Option<civil::Time> {
    let trimmed = raw.trim();
    for format in ["%H:%M:%S", "%H:%M"] {
        if let Ok(time) = civil::Time::strptime(format, trimmed) {
            return Some(time);
        }
    }
    None
}

pub fn parse_business_datetime(raw: &str, timezone: &str) -> Option<Timestamp> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }

    if let Ok(ts) = trimmed.parse::<Timestamp>() {
        return Some(ts);
    }

    for format in [
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
    ] {
        if let Ok(dt) = civil::DateTime::strptime(format, trimmed)
            && let Ok(zoned) = dt.in_tz(timezone)
        {
            return Some(zoned.timestamp());
        }
    }

    None
}

pub async fn sync_staff_services(business_id: i64, staff: &Staff, raw_service_ids: &[i64]) -> laravel::Result<()> {
    let mut unique_ids = Vec::new();
    let mut seen = HashSet::new();

    for &id in raw_service_ids {
        if id > 0 && seen.insert(id) {
            unique_ids.push(id);
        }
    }

    if !unique_ids.is_empty() {
        let valid_count = Service::query()
            .filter(Service::business_id.eq(business_id) & Service::id.is_in(&unique_ids))
            .count()
            .await?;

        if valid_count != unique_ids.len() as u64 {
            invalid!(service_ids => "Layanan yang dipilih tidak valid untuk bisnis ini.");
        }
    }

    let staff_id = staff.id;

    db::transaction(async |_| {
        StaffService::query()
            .filter(StaffService::business_id.eq(business_id) & StaffService::staff_id.eq(staff_id))
            .delete()
            .await?;

        for service_id in unique_ids {
            create!(StaffService {
                business_id,
                staff_id,
                service_id,
            })
            .await?;
        }

        Ok(())
    })
    .await
}

pub async fn add_schedule_period(
    business_id: i64,
    staff: &Staff,
    day_of_week: i16,
    raw_start: &str,
    raw_end: &str,
) -> laravel::Result<StaffSchedule> {
    let Some(start_time) = parse_schedule_time(raw_start) else {
        invalid!(start_time => "Jam mulai tidak valid.");
    };

    let Some(end_time) = parse_schedule_time(raw_end) else {
        invalid!(end_time => "Jam selesai tidak valid.");
    };

    if start_time >= end_time {
        invalid!(start_time => "Jam mulai harus lebih awal dari jam selesai.");
    }

    ensure_no_schedule_overlap(business_id, staff.id, day_of_week, start_time, end_time, None).await?;

    create!(StaffSchedule {
        business_id,
        staff_id: staff.id,
        day_of_week,
        start_time,
        end_time,
        is_active: true,
    })
    .await
}

pub async fn update_schedule_period(
    business_id: i64,
    mut schedule: StaffSchedule,
    day_of_week: i16,
    raw_start: &str,
    raw_end: &str,
) -> laravel::Result<StaffSchedule> {
    let Some(start_time) = parse_schedule_time(raw_start) else {
        invalid!(start_time => "Jam mulai tidak valid.");
    };

    let Some(end_time) = parse_schedule_time(raw_end) else {
        invalid!(end_time => "Jam selesai tidak valid.");
    };

    if start_time >= end_time {
        invalid!(start_time => "Jam mulai harus lebih awal dari jam selesai.");
    }

    ensure_no_schedule_overlap(
        business_id,
        schedule.staff_id,
        day_of_week,
        start_time,
        end_time,
        Some(schedule.id),
    )
    .await?;

    update!(schedule {
        day_of_week,
        start_time,
        end_time,
    })
    .await?;

    Ok(schedule)
}

async fn ensure_no_schedule_overlap(
    business_id: i64,
    staff_id: i64,
    day_of_week: i16,
    start_time: civil::Time,
    end_time: civil::Time,
    ignore_schedule_id: Option<i64>,
) -> laravel::Result<()> {
    let existing = StaffSchedule::query()
        .filter(
            StaffSchedule::business_id.eq(business_id)
                & StaffSchedule::staff_id.eq(staff_id)
                & StaffSchedule::day_of_week.eq(day_of_week)
                & StaffSchedule::is_active.eq(true),
        )
        .get()
        .await?;

    for item in existing {
        if ignore_schedule_id == Some(item.id) {
            continue;
        }

        if start_time < item.end_time && end_time > item.start_time {
            invalid!(
                start_time => "Jadwal bertabrakan dengan jam kerja yang sudah ada pada hari yang sama."
            );
        }
    }

    Ok(())
}

pub async fn add_blocked_time(
    business_id: i64,
    staff: &Staff,
    timezone: &str,
    raw_start: &str,
    raw_end: &str,
    reason: Option<&str>,
) -> laravel::Result<BlockedTime> {
    let Some(start_at) = parse_business_datetime(raw_start, timezone) else {
        invalid!(start_at => "Waktu mulai tidak valid.");
    };

    let Some(end_at) = parse_business_datetime(raw_end, timezone) else {
        invalid!(end_at => "Waktu selesai tidak valid.");
    };

    if start_at >= end_at {
        invalid!(start_at => "Waktu mulai harus lebih awal dari waktu selesai.");
    }

    create!(BlockedTime {
        business_id,
        staff_id: staff.id,
        start_at,
        end_at,
        reason,
    })
    .await
}
