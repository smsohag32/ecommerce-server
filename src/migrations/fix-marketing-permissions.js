const { sequelize } = require("../config/connectDb");

/**
 * Migration to fix marketing permissions mismatch
 * Replaces 'marketing.edit' with 'marketing.update' in Roles table
 */
async function fixMarketingPermissions() {
    try {
        console.log("🚀 Fixing marketing permissions...");

        // Fetch all roles
        const [roles] = await sequelize.query("SELECT id, permissions FROM Roles");

        if (roles && roles.length > 0) {
            for (const role of roles) {
                let permissions = role.permissions;

                // Parse if string
                if (typeof permissions === 'string') {
                    try {
                        permissions = JSON.parse(permissions);
                    } catch (e) {
                        permissions = [];
                    }
                }

                if (!Array.isArray(permissions)) permissions = [];

                let changed = false;

                // Deduplicate permissions while we are at it
                const uniquePermissions = [...new Set(permissions)];
                if (uniquePermissions.length !== permissions.length) {
                    permissions = uniquePermissions;
                    changed = true;
                }

                // Check for mismatch
                if (permissions.includes('marketing.edit')) {
                    // Remove edit
                    permissions = permissions.filter(p => p !== 'marketing.edit');
                    // Add update if not present
                    if (!permissions.includes('marketing.update')) {
                        permissions.push('marketing.update');
                    }
                    changed = true;
                }

                if (changed) {
                    await sequelize.query(
                        "UPDATE Roles SET permissions = :permissions WHERE id = :id",
                        {
                            replacements: {
                                permissions: JSON.stringify(permissions),
                                id: role.id
                            }
                        }
                    );
                    console.log(`✅ Fixed permissions for Role ID ${role.id}`);
                }
            }
        }

        console.log("✅ Marketing permissions fix completed");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    fixMarketingPermissions();
}

module.exports = { fixMarketingPermissions };
