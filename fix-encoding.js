const { sequelize } = require("./src/config/connectDb");

async function fixDatabaseEncoding() {
    try {
        console.log("Starting Database Encoding Fix...");

        // 1. Alter Database
        await sequelize.query("ALTER DATABASE ecom CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        console.log("✅ Database 'ecom' altered to utf8mb4");

        // 2. identified tables to fix
        const tables = [
            "Products",
            "Categories",
            "SubCategories",
            "Users",
            "Roles",
            "Orders",
            "Reviews",
            "Stores",
            "ProductColors",
            "ProductSizes",
            "ProductTags"
        ];

        for (const table of tables) {
            try {
                // Check if table exists before altering
                const [results] = await sequelize.query(`SHOW TABLES LIKE '${table}'`);
                if (results.length > 0) {
                    await sequelize.query(`ALTER TABLE ${table} CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
                    console.log(`✅ Table '${table}' converted to utf8mb4`);
                } else {
                    console.warn(`⚠️ Table '${table}' not found, skipping.`);
                }
            } catch (err) {
                console.error(`❌ Error converting table '${table}':`, err.message);
            }
        }

        console.log("🎉 Database encoding fix complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Critical error during fix:", error.message);
        process.exit(1);
    }
}

fixDatabaseEncoding();
