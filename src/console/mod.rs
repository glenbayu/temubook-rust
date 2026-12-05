mod inspire;

use laravel::schedule::{self, Schedule};

use crate::jobs::{ExpireOverduePayments, PollPaymentMutations};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.command("inspire").hourly();
    schedule.job(ExpireOverduePayments).every_minute();
    schedule.job(PollPaymentMutations).every_minute();
}
