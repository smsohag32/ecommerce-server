const { sequelize } = require("../config/connectDb");

/**
 * Migration to add order column to Products table
 */
async function addProductOrder() {
    try {
        console.log("🚀 Adding order column to Products table...");

        // Check if column already exists
        const [results] = await sequelize.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'Products' 
            AND COLUMN_NAME = 'order'
        `);

        if (results.length > 0) {
            console.log("ℹ️ Order column already exists, skipping...");
        } else {
            // Add order column
            await sequelize.query(`
                ALTER TABLE Products 
                ADD COLUMN \`order\` INT NOT NULL DEFAULT 0
                COMMENT 'Display order for product list sorting'
                AFTER status
            `);

            console.log("✅ Order column added successfully!");
        }

        console.log("✅ Product order migration completed");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    addProductOrder();
}

module.exports = { addProductOrder };
