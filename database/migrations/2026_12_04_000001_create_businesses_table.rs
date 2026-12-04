use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("businesses", |table| {
            table.id();
            table.big_integer("owner_user_id").nullable();
            table.string("name").length(150);
            table.string("slug").length(160).unique();
            table.text("description").nullable();
            table.string("email").length(150).nullable();
            table.string("phone").length(30).nullable();
            table.text("address").nullable();
            table.text("google_maps_url").nullable();
            table.string("timezone").length(64).default("Asia/Jakarta");
            table.integer("booking_interval").default(30);
            table.boolean("is_active").default(true);
            table.boolean("require_dp").default(false);
            table.string("dp_type").length(20).default("fixed");
            table.decimal("dp_amount", 12, 2).default(0);
            table.text("payment_instructions").nullable();
            table.timestamps();
        })
        .await?;

    tx.query(
        "ALTER TABLE businesses
            ADD CONSTRAINT businesses_timezone_check
                CHECK (timezone IN ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
            ADD CONSTRAINT businesses_booking_interval_check CHECK (booking_interval > 0),
            ADD CONSTRAINT businesses_dp_type_check CHECK (dp_type IN ('fixed', 'percentage')),
            ADD CONSTRAINT businesses_dp_amount_check CHECK (dp_amount >= 0)",
    )
    .statement()
    .await?;

    Ok(())
}
