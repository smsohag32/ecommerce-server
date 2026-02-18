const { sequelize } = require("../config/connectDb");

/**
 * Quick script to update ADMIN role permissions
 * Run this to fix the empty permissions issue
 */
async function updateAdminPermissions() {
    try {
        console.log("🔧 Updating ADMIN role permissions...");

        // Update ADMIN role with all permissions
        const [results] = await sequelize.query(`
         UPDATE Roles 
         SET permissions = JSON_ARRAY(
            'dashboard.view',
            'products.view', 'products.create', 'products.edit', 'products.delete',
            'inventory.view',
            'orders.view', 'orders.create', 'orders.edit',
            'customers.view', 'customers.edit',
            'settings.view', 'settings.edit',
            'users.view', 'users.create', 'users.edit', 'users.delete',
            'roles.view', 'roles.edit',
            'reports.view'
         )
         WHERE UPPER(name) = 'ADMIN'
      `);

        console.log(`✅ Updated ${results.affectedRows || 'ADMIN'} role(s)`);

        // Verify the update
        const [roles] = await sequelize.query(`
         SELECT id, name, permissions 
         FROM Roles 
         WHERE UPPER(name) = 'ADMIN'
      `);

        console.log("\n📋 Current ADMIN role permissions:");
        console.log(JSON.stringify(roles[0], null, 2));

        process.exit(0);
    } catch (error) {
        console.error("❌ Error updating permissions:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    updateAdminPermissions();
}

module.exports = { updateAdminPermissions };
