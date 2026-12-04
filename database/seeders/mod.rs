mod development;

use laravel::db::seeder;

pub use development::development;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    development().await
}
