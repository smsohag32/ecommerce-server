const { sequelize } = require("./src/config/connectDb");
const Section = require("./src/models/Section");

const syncSection = async () => {
    try {
        await sequelize.authenticate();
        console.log("Database connected.");

        // Sync only the Section model
        await Section.sync({ alter: true });
        console.log("Section table created/updated successfully.");

        process.exit(0);
    } catch (error) {
        console.error("Error syncing Section table:", error);
        process.exit(1);
    }
};

syncSection();
