const { Sequelize } = require("sequelize");
const dotenv = require("dotenv");

dotenv.config();

const sequelize = new Sequelize(
   process.env.DB_NAME,
   // "zbazdrhg_zbazar_db",
   process.env.DB_USER,
   // "zbazdrhg_zbazardb_user",
   process.env.DB_PASSWORD,
   // "MDLSwe})fFZ9",
   {
      host: process.env.DB_HOST || "localhost",
      dialect: "mysql",
      dialectOptions: {
         charset: 'utf8mb4',
      },
      define: {
         charset: 'utf8mb4',
         collate: 'utf8mb4_unicode_ci'
      }
   },
);

const connectDb = async () => {
   try {
      await sequelize.authenticate();
      console.log("MySQL database connected");
   } catch (error) {
      console.error("Unable to connect to the database:", error.message);
   }
};

module.exports = { connectDb, sequelize };
