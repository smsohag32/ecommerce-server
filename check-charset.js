const { sequelize } = require("./src/config/connectDb");

async function checkCharset() {
    try {
        const [results] = await sequelize.query("SELECT TABLE_NAME, TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'ecom' AND TABLE_NAME = 'Products'");
        console.log("Current Table Configuration:", results);

        const [columnResults] = await sequelize.query("SHOW FULL COLUMNS FROM Products WHERE Field = 'description'");
        console.log("Description Column Configuration:", columnResults);

        process.exit(0);
    } catch (error) {
        console.error("Error checking charset:", error);
        process.exit(1);
    }
}

checkCharset();
