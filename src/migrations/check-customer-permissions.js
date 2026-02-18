const { sequelize } = require("../config/connectDb");

async function checkCustomerPermissions() {
    try {
        const [roles] = await sequelize.query(`
         SELECT id, name, permissions 
         FROM Roles 
         WHERE LOWER(name) = 'customer'
      `);

        console.log("\n📋 Customer Role Configuration:");
        console.log(JSON.stringify(roles[0], null, 2));

        if (roles[0]?.permissions?.length > 0) {
            console.log("\n⚠️  WARNING: Customer role has permissions! This should be empty.");
            console.log("Fixing...");

            await sequelize.query(`
            UPDATE Roles 
            SET permissions = JSON_ARRAY()
            WHERE LOWER(name) = 'customer'
         `);

            console.log("✅ Customer permissions cleared!");
        } else {
            console.log("\n✅ Customer role correctly has NO permissions (empty array)");
        }

        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error.message);
        process.exit(1);
    }
}

checkCustomerPermissions();
