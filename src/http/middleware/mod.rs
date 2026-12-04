mod handle_inertia_requests;
mod tenant;

use laravel::http::{Next, middleware};
use laravel::prelude::*;

pub use handle_inertia_requests::HandleInertiaRequests;
pub use tenant::{require_business, require_owner};

#[middleware]
pub async fn security_headers(request: Request, next: Next) -> Response {
    let response = next.run(request).await;

    response.with_header("referrer-policy", "strict-origin-when-cross-origin")
}
