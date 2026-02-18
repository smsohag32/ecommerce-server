const { sequelize } = require("../config/connectDb");

/**
 * Migration to add marketing permissions to Admin role
 */
async function addMarketingPermissions() {
    try {
        console.log("🚀 Adding marketing permissions to Admin role...");

        // Update Admin role (ID: 1) to include marketing permissions
        await sequelize.query(`
         UPDATE Roles 
         SET permissions = JSON_ARRAY_APPEND(
            JSON_ARRAY_APPEND(permissions, '$', 'marketing.view'),
            '$', 'marketing.update'
         )
         WHERE id = 1 
         AND NOT JSON_CONTAINS(permissions, '"marketing.view"')
         AND NOT JSON_CONTAINS(permissions, '"marketing.edit"')
      `);

        // Fallback: If JSON functions are tricky or varied by MySQL version, 
        // let's do a safer read-modify-write approach for robustness
        const [roles] = await sequelize.query("SELECT id, permissions FROM Roles WHERE id = 1");
        if (roles && roles.length > 0) {
            let permissions = roles[0].permissions || [];

            // Ensure permissions is an array
            if (typeof permissions === 'string') {
                try { permissions = JSON.parse(permissions); } catch (e) { permissions = []; }
            }

            const newPerms = ['marketing.view', 'marketing.edit'];
            let changed = false;

            newPerms.forEach(p => {
                if (!permissions.includes(p)) {
                    permissions.push(p);
                    changed = true;
                }
            });

            if (changed) {
                await sequelize.query(
                    "UPDATE Roles SET permissions = :permissions WHERE id = 1",
                    { replacements: { permissions: JSON.stringify(permissions) } }
                );
                console.log("✅ Admin permissions updated successfully");
            } else {
                console.log("ℹ️ Admin already has marketing permissions");
            }
        }

        console.log("✅ Marketing permissions migration completed");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    addMarketingPermissions();
}

module.exports = { addMarketingPermissions };
