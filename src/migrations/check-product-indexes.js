const { sequelize } = require("../config/connectDb");

/**
 * Script to check and clean up excessive indexes on Products table
 * MySQL has a limit of 64 indexes per table
 */

async function checkAndFixProductIndexes() {
    try {
        console.log("🔍 Checking indexes on Products table...\n");

        // Get all indexes
        const [indexes] = await sequelize.query(`
         SHOW INDEX FROM Products
      `);

        console.log(`📊 Total indexes found: ${indexes.length}`);

        // Group by index name
        const indexGroups = {};
        indexes.forEach(idx => {
            if (!indexGroups[idx.Key_name]) {
                indexGroups[idx.Key_name] = [];
            }
            indexGroups[idx.Key_name].push(idx);
        });

        console.log(`📋 Unique index names: ${Object.keys(indexGroups).length}\n`);

        // List all indexes
        console.log("Index breakdown:");
        Object.keys(indexGroups).forEach(name => {
            const cols = indexGroups[name].map(i => i.Column_name).join(', ');
            const type = indexGroups[name][0].Non_unique === 0 ? 'UNIQUE' : 'INDEX';
            console.log(`  - ${name} (${type}): ${cols}`);
        });

        // Check if we're over the limit
        if (Object.keys(indexGroups).length > 60) {
            console.log("\n⚠️  WARNING: Too many indexes! MySQL limit is 64.");
            console.log("\n💡 Solution: Disable Sequelize sync() and use migrations instead.");
            console.log("\nTo fix immediately, you can:");
            console.log("1. Remove sync() from server.js");
            console.log("2. Drop duplicate foreign key indexes manually");
        } else {
            console.log("\n✅ Index count is within limits.");
        }

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

checkAndFixProductIndexes();
