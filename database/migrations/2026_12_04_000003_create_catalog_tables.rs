use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("services", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table.string("name").length(150);
            table.text("description").nullable();
            table.integer("duration_minutes");
            table.decimal("price", 12, 2).default(0);
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["business_id", "is_active"]);
            table.index(["business_id", "name"]);
        })
        .await?;

    tx.schema()
        .create("staff", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table.big_integer("user_id").nullable();
            table.string("name").length(150);
            table.string("email").length(190).nullable();
            table.string("phone").length(30).nullable();
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["business_id", "is_active"]);
        })
        .await?;

    tx.schema()
        .create("staff_services", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table.foreign_id("staff_id").references("staff").cascade_on_delete();
            table
                .foreign_id("service_id")
                .references("services")
                .cascade_on_delete();
            table.timestamp("created_at").nullable();

            table.unique(["staff_id", "service_id"]);
            table.index(["business_id", "service_id"]);
        })
        .await?;

    tx.schema()
        .create("staff_schedules", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table.foreign_id("staff_id").references("staff").cascade_on_delete();
            table.small_integer("day_of_week");
            table.time("start_time");
            table.time("end_time");
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["business_id", "staff_id", "day_of_week"]);
        })
        .await?;

    tx.schema()
        .create("blocked_times", |table| {
            table.id();
            table
                .foreign_id("business_id")
                .references("businesses")
                .restrict_on_delete();
            table
                .foreign_id("staff_id")
                .nullable()
                .references("staff")
                .cascade_on_delete();
            table.timestamp("start_at");
            table.timestamp("end_at");
            table.string("reason").length(255).nullable();
            table.timestamps();

            table.index(["business_id", "staff_id", "start_at"]);
        })
        .await?;

    tx.query(
        "ALTER TABLE services
            ADD CONSTRAINT services_duration_check CHECK (duration_minutes > 0),
            ADD CONSTRAINT services_price_check CHECK (price >= 0)",
    )
    .statement()
    .await?;

    tx.query(
        "ALTER TABLE staff_schedules
            ADD CONSTRAINT staff_schedules_day_check CHECK (day_of_week BETWEEN 0 AND 6),
            ADD CONSTRAINT staff_schedules_time_check CHECK (start_time < end_time)",
    )
    .statement()
    .await?;

    tx.query("ALTER TABLE blocked_times ADD CONSTRAINT blocked_times_range_check CHECK (start_at < end_at)")
        .statement()
        .await?;

    tx.query(
        "ALTER TABLE staff
            ADD CONSTRAINT staff_user_id_foreign
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL",
    )
    .statement()
    .await?;

    tx.query("CREATE UNIQUE INDEX staff_user_id_unique ON staff (user_id) WHERE user_id IS NOT NULL")
        .statement()
        .await?;

    Ok(())
}
