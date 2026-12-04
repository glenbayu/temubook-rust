use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::{BlockedTime, Service, Staff, StaffPolicy, StaffSchedule, StaffService, User};
use crate::services::TenantContext;

#[laravel::input(fills = Staff)]
#[validate(authorize(StaffPolicy::create))]
pub struct StaffInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(email, max_length(190))]
    pub email: Option<String>,
    #[validate(max_length(30))]
    pub phone: Option<String>,
    #[serde(default)]
    pub is_active: bool,
}

#[laravel::input(fills = Staff)]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct UpdateStaffInput {
    #[validate(required, max_length(150))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(email, max_length(190))]
    pub email: Option<String>,
    #[validate(max_length(30))]
    pub phone: Option<String>,
    #[serde(default)]
    pub is_active: bool,
}

#[derive(Serialize)]
struct StaffListItem {
    #[serde(flatten)]
    staff: Staff,
    service_count: usize,
    schedule_count: usize,
    has_login_account: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(StaffPolicy::view_any, ()).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let staff_members = Staff::query()
        .filter(Staff::business_id.eq(ctx.business.id))
        .order_by(Staff::is_active.desc())
        .order_by(Staff::name)
        .get()
        .await?;

    let staff_services = StaffService::query()
        .filter(StaffService::business_id.eq(ctx.business.id))
        .get()
        .await?;

    let schedules = StaffSchedule::query()
        .filter(StaffSchedule::business_id.eq(ctx.business.id) & StaffSchedule::is_active.eq(true))
        .get()
        .await?;

    let mut service_counts: HashMap<i64, usize> = HashMap::new();
    for link in staff_services {
        *service_counts.entry(link.staff_id).or_insert(0) += 1;
    }

    let mut schedule_counts: HashMap<i64, usize> = HashMap::new();
    for schedule in schedules {
        *schedule_counts.entry(schedule.staff_id).or_insert(0) += 1;
    }

    let staff_list: Vec<StaffListItem> = staff_members
        .into_iter()
        .map(|member| {
            let service_count = service_counts.get(&member.id).copied().unwrap_or(0);
            let schedule_count = schedule_counts.get(&member.id).copied().unwrap_or(0);
            let has_login_account = member.user_id.is_some();

            StaffListItem {
                staff: member,
                service_count,
                schedule_count,
                has_login_account,
            }
        })
        .collect();

    Ok(inertia::render(
        "Staff/Index",
        props! {
            staffList => staff_list,
        },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(StaffPolicy::create, ()).await?;

    Ok(inertia::render("Staff/Create", props! {}))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StaffInput>,
) -> laravel::Result<Redirect> {
    let ctx = TenantContext::resolve(&user).await?;

    let staff = create!(Staff {
        business_id: ctx.business.id,
        ..input
    })
    .await?;

    inertia::flash(
        "toast",
        "Staff berhasil ditambahkan. Atur layanan & jadwal kerjanya sekarang.",
    )?;

    Ok(redirect!(edit, &staff))
}

pub async fn edit(Authenticated(user): Authenticated<User>, staff: Staff) -> laravel::Result<Page> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let assigned_links = StaffService::query()
        .filter(StaffService::business_id.eq(ctx.business.id) & StaffService::staff_id.eq(staff.id))
        .get()
        .await?;

    let assigned_service_ids: Vec<i64> = assigned_links.into_iter().map(|link| link.service_id).collect();

    let mut services = Service::query()
        .filter(Service::business_id.eq(ctx.business.id))
        .order_by(Service::name)
        .get()
        .await?;

    // Only expose active services plus any inactive service already assigned to this staff.
    services.retain(|service| service.is_active || assigned_service_ids.contains(&service.id));

    let schedules = StaffSchedule::query()
        .filter(
            StaffSchedule::business_id.eq(ctx.business.id)
                & StaffSchedule::staff_id.eq(staff.id)
                & StaffSchedule::is_active.eq(true),
        )
        .order_by(StaffSchedule::day_of_week)
        .order_by(StaffSchedule::start_time)
        .get()
        .await?;

    let blocked_times = BlockedTime::query()
        .filter(BlockedTime::business_id.eq(ctx.business.id) & BlockedTime::staff_id.eq(staff.id))
        .order_by(BlockedTime::start_at.desc())
        .get()
        .await?;

    let staff_user = match staff.user_id {
        Some(user_id) => {
            User::query()
                .filter(User::business_id.eq(ctx.business.id) & User::id.eq(user_id))
                .first()
                .await?
        }
        None => None,
    };

    Ok(inertia::render(
        "Staff/Edit",
        props! {
            staff,
            services,
            assignedServiceIds => assigned_service_ids,
            schedules,
            blockedTimes => blocked_times,
            staffUser => staff_user,
            timezone => ctx.business.timezone,
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut staff: Staff,
    Valid(input): Valid<UpdateStaffInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;

    update!(staff { ..input }).await?;

    inertia::flash("toast", "Profil staff berhasil diperbarui.")?;

    Ok(redirect!(edit, &staff))
}
