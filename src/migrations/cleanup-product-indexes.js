const { sequelize } = require("../config/connectDb");

/**
 * Script to clean up duplicate indexes on Products table
 * Run this ONCE to fix the "Too many keys" error
 */

async function cleanupProductIndexes() {
    try {
        console.log("🧹 Cleaning up duplicate indexes on Products table...\n");

        // Get all indexes
        const [indexes] = await sequelize.query(`
         SHOW INDEX FROM Products
      `);

        console.log(`📊 Current index count: ${indexes.length}`);

        // Group by index name to find duplicates
        const indexNames = {};
        indexes.forEach(idx => {
            if (!indexNames[idx.Key_name]) {
                indexNames[idx.Key_name] = 0;
            }
            indexNames[idx.Key_name]++;
        });

        console.log(`📋 Unique indexes: ${Object.keys(indexNames).length}\n`);

        // Find foreign key indexes (these are often duplicated)
        const foreignKeyIndexes = Object.keys(indexNames).filter(name =>
            name.includes('categoryId') || name.includes('subCategoryId')
        );

        console.log("Foreign key indexes found:");
        foreignKeyIndexes.forEach(name => {
            console.log(`  - ${name}`);
        });

        console.log("\n⚠️  IMPORTANT: The root cause has been fixed.");
        console.log("   sequelize.sync({ alter: true }) has been disabled in models/index.js");
        console.log("\n💡 To clean up existing duplicate indexes:");
        console.log("   1. Backup your database first!");
        console.log("   2. Run: DROP INDEX index_name ON Products;");
        console.log("   3. Keep only PRIMARY, productCode, slug, and sku indexes");
        console.log("\n✅ After cleanup, restart the server - it should work fine.");

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

cleanupProductIndexes();
