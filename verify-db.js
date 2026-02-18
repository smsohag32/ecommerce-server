const { sequelize } = require("./src/config/connectDb");
const Product = require("./src/models/Product");

async function verify() {
    try {
        await sequelize.authenticate();
        console.log("✅ Database authenticated successfully.");

        const products = await Product.findAll({ limit: 1 });
        console.log("✅ Successfully fetched products from 'products' table.");

        process.exit(0);
    } catch (error) {
        console.error("❌ Verification failed:", error.message);
        process.exit(1);
    }
}

verify();
