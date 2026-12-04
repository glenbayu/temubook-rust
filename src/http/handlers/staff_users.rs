use laravel::db;
use laravel::hash::Password;
use laravel::inertia;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::staff as staff_handlers;
use crate::models::{Staff, StaffPolicy, User, UserRole};
use crate::services::TenantContext;

#[laravel::input]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct CreateStaffUserInput {
    #[transform(lowercase)]
    #[validate(required, email, max_length(190), unique(User::email))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(authorize(StaffPolicy::update, route("staff")))]
pub struct ResetStaffPasswordInput {
    #[validate(required, password, confirmed)]
    pub password: Password,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    mut staff: Staff,
    Valid(input): Valid<CreateStaffUserInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    if staff.user_id.is_some() {
        invalid!(email => "Staff ini sudah memiliki akun login aktif.");
    }

    db::transaction(async |_| {
        let created_user = create!(User {
            business_id: ctx.business.id,
            name: &staff.name,
            email: &input.email,
            password: &input.password,
            role: UserRole::Staff,
            is_active: true,
        })
        .await?;

        update!(staff {
            user_id: created_user.id,
        })
        .await?;

        Ok(())
    })
    .await?;

    inertia::flash("toast", "Akun login staff berhasil dibuat.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    staff: Staff,
    Valid(input): Valid<ResetStaffPasswordInput>,
) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let Some(staff_user_id) = staff.user_id else {
        laravel::abort!(404);
    };

    let Some(mut staff_user) = User::query()
        .filter(User::business_id.eq(ctx.business.id) & User::id.eq(staff_user_id) & User::role.eq(UserRole::Staff))
        .first()
        .await?
    else {
        laravel::abort!(404);
    };

    update!(staff_user {
        password: &input.password,
    })
    .await?;

    inertia::flash("toast", "Kata sandi akun staff berhasil diperbarui.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut staff: Staff) -> laravel::Result<Redirect> {
    user.authorize(StaffPolicy::update, &staff).await?;
    let ctx = TenantContext::resolve(&user).await?;

    let staff_user = match staff.user_id {
        Some(staff_user_id) => {
            User::query()
                .filter(
                    User::business_id.eq(ctx.business.id) & User::id.eq(staff_user_id) & User::role.eq(UserRole::Staff),
                )
                .first()
                .await?
        }
        None => None,
    };

    db::transaction(async |_| {
        update!(staff { user_id: None::<i64> }).await?;

        if let Some(mut linked_user) = staff_user {
            update!(linked_user { is_active: false }).await?;
        }

        Ok(())
    })
    .await?;

    inertia::flash("toast", "Akses login staff berhasil dicabut.")?;

    Ok(redirect!(staff_handlers::edit, &staff))
}
