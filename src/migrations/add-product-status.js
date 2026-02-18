const { sequelize } = require("../config/connectDb");

/**
 * Migration to add status column to Products table
 */
async function addProductStatus() {
    try {
        console.log("🚀 Adding status column to Products table...");

        // Check if column already exists
        const [results] = await sequelize.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'Products' 
            AND COLUMN_NAME = 'status'
        `);

        if (results.length > 0) {
            console.log("ℹ️ Status column already exists, skipping...");
        } else {
            // Add status column
            await sequelize.query(`
                ALTER TABLE Products 
                ADD COLUMN status ENUM('active', 'inactive') NOT NULL DEFAULT 'active'
                AFTER totalProfit
            `);

            console.log("✅ Status column added successfully!");
        }

        console.log("✅ Product status migration completed");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    addProductStatus();
}

module.exports = { addProductStatus };
