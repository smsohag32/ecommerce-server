const { sequelize } = require("../config/connectDb");

/**
 * Migration to add permissions column to Roles table
 * Run this once to update the database schema
 */
async function addPermissionsToRoles() {
    try {
        await sequelize.query(`
         ALTER TABLE Roles 
         ADD COLUMN IF NOT EXISTS permissions JSON DEFAULT '[]'
      `);
        console.log("✅ Successfully added permissions column to Roles table");
    } catch (error) {
        console.error("❌ Error adding permissions column:", error.message);
    }
}

/**
 * Seed default permissions for existing roles
 */
async function seedDefaultPermissions() {
    try {
        // Admin gets all permissions
        await sequelize.query(`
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
         WHERE name = 'admin'
      `);

        // Manager gets most permissions except user/role management
        await sequelize.query(`
         UPDATE Roles 
         SET permissions = JSON_ARRAY(
            'dashboard.view',
            'products.view', 'products.create', 'products.edit',
            'inventory.view',
            'orders.view', 'orders.create', 'orders.edit',
            'customers.view', 'customers.edit',
            'settings.view',
            'reports.view'
         )
         WHERE name = 'manager'
      `);

        // Staff gets view and basic edit permissions
        await sequelize.query(`
         UPDATE Roles 
         SET permissions = JSON_ARRAY(
            'dashboard.view',
            'products.view',
            'inventory.view',
            'orders.view', 'orders.edit',
            'customers.view'
         )
         WHERE name = 'staff'
      `);

        // Customer gets no admin permissions (empty array)
        await sequelize.query(`
         UPDATE Roles 
         SET permissions = JSON_ARRAY()
         WHERE name = 'customer'
      `);

        console.log("✅ Successfully seeded default permissions for all roles");
    } catch (error) {
        console.error("❌ Error seeding permissions:", error.message);
    }
}

/**
 * Run migration
 */
async function runMigration() {
    console.log("🚀 Starting RBAC migration...");
    await addPermissionsToRoles();
    await seedDefaultPermissions();
    console.log("✅ Migration completed!");
    process.exit(0);
}

// Run if executed directly
if (require.main === module) {
    runMigration();
}

module.exports = { addPermissionsToRoles, seedDefaultPermissions };
