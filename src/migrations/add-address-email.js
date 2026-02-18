const { sequelize } = require("../config/connectDb");

/**
 * Migration to add email column to Addresses table
 */
async function addAddressEmail() {
    try {
        console.log("🚀 Adding email column to Addresses table...");

        // Check if column already exists
        const [results] = await sequelize.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'Addresses' 
            AND COLUMN_NAME = 'email'
        `);

        if (results.length > 0) {
            console.log("ℹ️ Email column already exists, skipping...");
        } else {
            // Add email column
            await sequelize.query(`
                ALTER TABLE Addresses 
                ADD COLUMN email VARCHAR(255) NULL
                AFTER phone
            `);

            console.log("✅ Email column added successfully!");
        }

        console.log("✅ Address email migration completed");
        if (require.main === module) process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        if (require.main === module) process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    addAddressEmail();
}

module.exports = { addAddressEmail };
