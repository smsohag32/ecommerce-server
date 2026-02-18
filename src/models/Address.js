const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb.js");
const User = require("./User.js");

const Address = sequelize.define(
   "Address",
   {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER, allowNull: true, references: { model: User, key: "id" } },
      type: { type: DataTypes.ENUM("shipping", "billing"), allowNull: false },
      isDefault: { type: DataTypes.BOOLEAN, defaultValue: false },
      firstName: { type: DataTypes.STRING, allowNull: false },
      lastName: { type: DataTypes.STRING, allowNull: false },
      company: { type: DataTypes.STRING },
      address1: { type: DataTypes.STRING, allowNull: false },
      address2: { type: DataTypes.STRING },
      city: { type: DataTypes.STRING, allowNull: false },
      state: { type: DataTypes.STRING, allowNull: false },
      postalCode: { type: DataTypes.STRING, allowNull: false },
      country: { type: DataTypes.STRING, allowNull: false },
      phone: { type: DataTypes.STRING, allowNull: false },
      email: { type: DataTypes.STRING, allowNull: true },
   },
   { timestamps: true, tableName: "addresses" }
);

Address.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Address, { foreignKey: "userId" });

module.exports = Address;
