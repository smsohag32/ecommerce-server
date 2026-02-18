const { sequelize } = require("../config/connectDb");
const { DataTypes } = require("sequelize");

/**
 * Migration to ensure critical report columns exist in the orders table
 */
async function ensureReportColumns() {
    const queryInterface = sequelize.getQueryInterface();
    const tableName = 'orders';

    try {
        console.log(`🚀 Checking columns for table: ${tableName}`);
        const tableInfo = await queryInterface.describeTable(tableName);

        // 1. Check 'profit'
        if (!tableInfo.profit) {
            console.log("➕ Adding 'profit' column...");
            await queryInterface.addColumn(tableName, 'profit', {
                type: DataTypes.FLOAT,
                defaultValue: 0,
                allowNull: false
            });
            console.log("✅ Added 'profit' successfully.");
        }

        // 2. Check 'paidAmount' (Handle legacy 'totalAmount' rename if needed)
        if (!tableInfo.paidAmount) {
            if (tableInfo.totalAmount) {
                console.log("🔄 Renaming 'totalAmount' to 'paidAmount'...");
                await queryInterface.renameColumn(tableName, 'totalAmount', 'paidAmount');
                console.log("✅ Renamed successfully.");
            } else {
                console.log("➕ Adding 'paidAmount' column...");
                await queryInterface.addColumn(tableName, 'paidAmount', {
                    type: DataTypes.FLOAT,
                    defaultValue: 0,
                    allowNull: false
                });
                console.log("✅ Added 'paidAmount' successfully.");
            }
        }

        // 3. Check 'dueAmount'
        if (!tableInfo.dueAmount) {
            console.log("➕ Adding 'dueAmount' column...");
            await queryInterface.addColumn(tableName, 'dueAmount', {
                type: DataTypes.FLOAT,
                defaultValue: 0,
                allowNull: false
            });
            console.log("✅ Added 'dueAmount' successfully.");
        }

        console.log("✅ Schema verification for reports completed!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Schema verification failed:", error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    ensureReportColumns();
}

module.exports = { ensureReportColumns };
