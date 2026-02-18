const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb.js");

const Role = sequelize.define(
   "Role",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },
      name: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      permissions: {
         type: DataTypes.JSON,
         allowNull: true,
         defaultValue: [],
         comment: 'Array of permission strings like ["products.view", "orders.edit"]'
      },
      status: {
         type: DataTypes.BOOLEAN,
         allowNull: false,
         defaultValue: true,
      },
   },
   {
      timestamps: true,
      tableName: "roles",
   }
);

module.exports = Role;
