use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("customers", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table.string("name").length(150);
            table.string("phone").length(30);
            table.string("email").length(190).nullable();
            table.text("notes").nullable();
            table.timestamps();

            table.index(["business_id", "phone"]);
        })
        .await?;

    tx.schema()
        .create("bookings", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table
                .foreign_id("customer_id")
                .references("customers")
                .restrict_on_delete();
            table
                .foreign_id("service_id")
                .references("services")
                .restrict_on_delete();
            table.foreign_id("staff_id").references("staff").restrict_on_delete();
            table.string("booking_reference").length(40).unique();
            table.timestamp("start_at");
            table.timestamp("end_at");
            table.string("status").length(30).default("pending");
            table.string("service_name_snapshot").length(150);
            table.integer("duration_minutes_snapshot");
            table.decimal("price_snapshot", 12, 2);
            table.decimal("dp_amount_required", 12, 2).default(0);
            table.string("dp_status").length(20).default("unpaid");
            table.string("payment_id").length(64).nullable();
            table.string("payment_reference").length(100).nullable();
            table.string("payment_status").length(30).nullable().default("PENDING");
            table.text("payment_qris_payload").nullable();
            table.timestamp("paid_at").nullable();
            table.text("customer_notes").nullable();
            table.text("internal_notes").nullable();
            table.string("source").length(30).default("public");
            table.timestamps();

            table.index(["business_id", "start_at"]);
            table.index(["business_id", "staff_id", "start_at"]);
            table.index(["business_id", "status", "start_at"]);
            table.index("payment_id");
        })
        .await?;

    tx.schema()
        .create("processed_webhook_events", |table| {
            table.id();
            table.string("event_id").length(100).unique();
            table.string("event_type").length(50);
            table.string("payload_hash").length(64);
            table.string("status").length(30);
            table.timestamp("received_at");
            table.timestamp("processed_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.query(
        "ALTER TABLE bookings
            ADD CONSTRAINT bookings_range_check CHECK (start_at < end_at),
            ADD CONSTRAINT bookings_status_check
                CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
            ADD CONSTRAINT bookings_duration_check CHECK (duration_minutes_snapshot > 0),
            ADD CONSTRAINT bookings_price_check CHECK (price_snapshot >= 0),
            ADD CONSTRAINT bookings_dp_amount_check CHECK (dp_amount_required >= 0),
            ADD CONSTRAINT bookings_dp_status_check
                CHECK (dp_status IN ('unpaid', 'paid', 'waived')),
            ADD CONSTRAINT bookings_source_check CHECK (source IN ('public', 'manual'))",
    )
    .statement()
    .await?;

    Ok(())
}
