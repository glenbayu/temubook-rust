use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table
                .foreign_id("business_id")
                .nullable()
                .references("businesses")
                .restrict_on_delete();
            table.string("role").length(30).default("owner");
            table.boolean("is_active").default(true);
            table.timestamp("last_login_at").nullable();

            table.index(["business_id", "role"]);
        })
        .await?;

    tx.schema()
        .alter("businesses", |table| {
            table
                .foreign(["owner_user_id"])
                .references("users", ["id"])
                .null_on_delete();
        })
        .await?;

    tx.query("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('owner', 'staff'))")
        .statement()
        .await?;

    Ok(())
}
