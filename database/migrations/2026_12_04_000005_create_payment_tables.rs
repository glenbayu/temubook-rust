use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("merchants", |table| {
            table.id();
            table.string("public_id").length(64).unique();
            table
                .foreign_id("business_id")
                .nullable()
                .references("businesses")
                .restrict_on_delete();
            table.string("name").length(150);
            table.string("provider").length(50).default("STATIC_QRIS");
            table.string("status").length(30).default("ACTIVE");
            table
                .string("collection_mode")
                .length(50)
                .default("STATIC_QRIS_RECONCILIATION");
            table.timestamps();

            table.index("business_id");
        })
        .await?;

    tx.schema()
        .create("merchant_qris", |table| {
            table.id();
            table
                .foreign_id("merchant_id")
                .references("merchants")
                .cascade_on_delete();
            table.text("static_qris");
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["merchant_id", "is_active"]);
        })
        .await?;

    tx.schema()
        .create("payments", |table| {
            table.id();
            table.string("public_id").length(64).unique();
            table
                .foreign_id("merchant_id")
                .references("merchants")
                .restrict_on_delete();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table
                .foreign_id("booking_id")
                .nullable()
                .references("bookings")
                .restrict_on_delete();
            table.string("order_id").length(150);
            table.big_integer("base_amount");
            table.big_integer("unique_amount");
            table.string("status").length(30).default("PENDING");
            table.text("qr_payload");
            table.string("idempotency_key").length(120).unique();
            table.timestamp("expires_at");
            table.timestamp("paid_at").nullable();
            table.timestamps();

            table.index(["merchant_id", "status", "expires_at"]);
            table.index(["business_id", "order_id"]);
        })
        .await?;

    tx.schema()
        .create("payment_transactions", |table| {
            table.id();
            table
                .foreign_id("merchant_id")
                .references("merchants")
                .restrict_on_delete();
            table
                .foreign_id("payment_id")
                .nullable()
                .references("payments")
                .restrict_on_delete();
            table.string("provider").length(50);
            table.string("provider_transaction_id").length(150);
            table.big_integer("amount");
            table.timestamp("transaction_time");
            table.string("status").length(30).default("UNMATCHED");
            table.text("raw_data").nullable();
            table.timestamps();

            table.index(["merchant_id", "status"]);
        })
        .await?;

    tx.schema()
        .create("webhooks", |table| {
            table.id();
            table
                .foreign_id("payment_id")
                .references("payments")
                .cascade_on_delete();
            table.string("event").length(80);
            table.text("endpoint");
            table.text("payload");
            table.integer("attempts").default(0);
            table.timestamp("delivered_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("provider_configs", |table| {
            table.id();
            table
                .foreign_id("merchant_id")
                .references("merchants")
                .cascade_on_delete();
            table.string("provider").length(50);
            table.boolean("is_enabled").default(true);
            table.timestamp("cooldown_until").nullable();
            table.text("last_error").nullable();
            table.timestamps();

            table.unique(["merchant_id", "provider"]);
        })
        .await?;

    tx.schema()
        .create("provider_credentials", |table| {
            table.id();
            table
                .foreign_id("merchant_id")
                .references("merchants")
                .cascade_on_delete();
            table.string("provider").length(50);
            table.string("client_id").length(190).nullable();
            table.text("public_key_pem").nullable();
            table.string("secret_ref").length(190).nullable();
            table.timestamps();

            table.unique(["merchant_id", "provider"]);
        })
        .await?;

    tx.schema()
        .create("worker_heartbeats", |table| {
            table.id();
            table.string("worker_name").length(80).unique();
            table.string("status").length(30);
            table.timestamp("last_seen_at");
            table.text("details").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("audit_logs", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .nullable()
                .references("businesses")
                .restrict_on_delete();
            table
                .foreign_id("actor_user_id")
                .nullable()
                .references("users")
                .restrict_on_delete();
            table.string("action").length(100);
            table.string("entity_type").length(80);
            table.string("entity_id").length(80);
            table.text("details").nullable();
            table.timestamps();

            table.index("business_id");
        })
        .await?;

    tx.query(
        "ALTER TABLE payments
            ADD CONSTRAINT payments_base_amount_check CHECK (base_amount > 0),
            ADD CONSTRAINT payments_unique_amount_check CHECK (unique_amount > 0),
            ADD CONSTRAINT payments_status_check CHECK (status IN ('PENDING', 'PAID', 'EXPIRED', 'CANCELLED'))",
    )
    .statement()
    .await?;

    Ok(())
}
