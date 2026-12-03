# TemuBook — Laravel for Rust Application

## TemuBook Project Identity

- **Project:** TemuBook — Multi-Tenant Booking & QRIS Payment SaaS untuk UMKM Indonesia
- **Framework:** Laravel for Rust (`0.1.x` Beta — Tokio + Axum + SQLx / Laravel Rust ORM)
- **Toolchain:** Rust `1.99+` (edition 2024)
- **Database:** PostgreSQL 18 (`temubook_rust`), single database, shared schema, strict `business_id` tenant isolation
- **Frontend:** Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + Vite Plus (`resources/js/pages/`)

---

## Source of Truth (Read Before Domain Changes)

Before implementing TemuBook domain features, read these documents in order:

1. `docs/PRD.md`
2. `docs/ARCHITECTURE.md`
3. `docs/DATABASE_SCHEMA.md`
4. `docs/DESIGN_SYSTEM.md`
5. `docs/DEVELOPMENT_RULES.md`
6. `docs/MIGRATION_PLAN.md`

Conflict precedence: `DEVELOPMENT_RULES.md` > `DATABASE_SCHEMA.md` > `ARCHITECTURE.md` > `PRD.md` > `DESIGN_SYSTEM.md` > `MIGRATION_PLAN.md`.

### Mandatory TemuBook Guardrails

- **Tenant isolation is non-negotiable:** Always derive active `business_id` from the authenticated server-side user/session; never trust client-supplied `business_id`. Scope every tenant query and check cross-tenant boundaries explicitly in `#[laravel::test]`.
- **Booking integrity is non-negotiable:** Re-validate availability inside a PostgreSQL transaction with row locking (`SELECT ... FOR UPDATE`) at booking creation so two concurrent requests can never double-book the same staff slot.
- **Exact financial precision:** Never use `f32`/`f64` for prices, DP, revenue, or QRIS amounts; use `rust_decimal::Decimal` (`NUMERIC(12,2)`) or `i64`.
- **Rust runtime safety:** Do not use `.unwrap()` or `.expect()` in HTTP handlers, services, or background jobs — propagate errors cleanly via `Result` / Laravel error responses.
- **Secrets hygiene:** Never edit or commit `.env`, RSA keys, or database/provider credentials.

---

This is a full-stack Laravel for Rust application with an Inertia + React + TypeScript + Tailwind frontend.

## Project Layout

- `src/app.rs` — Application configuration (`Application::configure()`), migrations, auth, routing, and middleware.
- `src/routes/` — Route definitions (`web.rs`, `api.rs`, `channels.rs`).
- `src/http/handlers/` — Request handlers organized by resource.
- `src/http/middleware/` — Application middleware (including `HandleInertiaRequests`).
- `src/models/` — Database models and factories.
- `src/config/` — Application configuration structs.
- `src/console/` — Console commands.
- `src/events/` & `src/listeners/` — Application events and listeners.
- `database/migrations/` — SQL migrations.
- `resources/js/pages/` — Inertia React page components.
- `tests/` — Feature and direct component tests (`#[laravel::test]`).

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Typecheck frontend: `npm run types:check`
- Lint/format frontend: `npm run check` / `npm run check:fix`
- Build frontend assets: `npm run build` (or `npm run build:ssr` for SSR)

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` — Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
