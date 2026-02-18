const { sequelize } = require("./src/config/connectDb");

async function migrate() {
    try {
        console.log("Starting migration: Adding 'order' column to ProductImages...");

        // Check if column exists first
        const [results] = await sequelize.query("SHOW COLUMNS FROM `ProductImages` LIKE 'order'");

        if (results.length === 0) {
            await sequelize.query("ALTER TABLE `ProductImages` ADD COLUMN `order` INT NOT NULL DEFAULT 0 AFTER `url`;");
            console.log("✅ Column 'order' added successfully.");
        } else {
            console.log("ℹ️ Column 'order' already exists.");
        }

        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

migrate();
