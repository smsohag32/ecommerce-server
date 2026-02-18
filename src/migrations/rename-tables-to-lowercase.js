const { sequelize } = require("../config/connectDb");

/**
 * Migration to rename tables to lowercase mapping the provided screenshot
 */
async function renameTablesToLowercase() {
    const tableMappings = {
        'Addresses': 'addresses',
        'Categories': 'categories',
        'MarketingContents': 'marketingcontents',
        'OrderItems': 'orderitems',
        'Orders': 'orders',
        'ProductColors': 'productcolors',
        'ProductImages': 'productimages',
        'Products': 'products',
        'ProductSizes': 'productsizes',
        'ProductTags': 'producttags',
        'Reviews': 'reviews',
        'Roles': 'roles',
        'Sections': 'sections',
        'SubCategories': 'subcategories',
        'Users': 'users'
    };

    try {
        console.log("🚀 Starting table rename migration...");

        // Get current tables
        const [results] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = DATABASE()
        `);

        const currentTables = results.map(r => r.TABLE_NAME);

        for (const [oldName, newName] of Object.entries(tableMappings)) {
            if (currentTables.includes(oldName)) {
                if (currentTables.includes(newName)) {
                    console.log(`ℹ️ Table ${newName} already exists, skipping rename for ${oldName}...`);
                } else {
                    console.log(`🔄 Renaming ${oldName} to ${newName}...`);
                    await sequelize.query(`RENAME TABLE \`${oldName}\` TO \`${newName}\``);
                    console.log(`✅ Renamed ${oldName} successfully!`);
                }
            } else {
                console.log(`ℹ️ Table ${oldName} not found, skipping...`);
            }
        }

        console.log("✅ All renames completed!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    renameTablesToLowercase();
}

module.exports = { renameTablesToLowercase };
