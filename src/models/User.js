const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const bcrypt = require("bcrypt");
const Role = require("./Role.js");

const User = sequelize.define(
   "User",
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
      phone: {
         type: DataTypes.STRING,
         allowNull: true,
         unique: true,
      },
      image: {
         type: DataTypes.STRING,
         allowNull: true,
      },
      email: {
         type: DataTypes.STRING,
         allowNull: false,
         unique: false,
         validate: {
            isEmail: true,
         },
      },
      password: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      role_id: {
         type: DataTypes.INTEGER,
         allowNull: false,
         references: {
            model: Role,
            key: "id",
         },
      },
      status: {
         type: DataTypes.BOOLEAN,
         allowNull: false,
         defaultValue: true,
      },
      otp: {
         type: DataTypes.STRING,
         allowNull: true,
      },
      otp_expires: {
         type: DataTypes.DATE,
         allowNull: true,
      },
   },
   {
      timestamps: true,
      tableName: "users",
      indexes: [],
      hooks: {
         beforeUpdate: async (user) => {
            if (user.changed("password")) {
               const salt = await bcrypt.genSalt(10);
               const hashed = await bcrypt.hash(user.password, salt);
               console.log(hashed);
               user.password = await bcrypt.hash(user.password, salt);
            }
         },
         beforeUpdate: async (user) => {
            if (user.changed("password")) {
               const salt = await bcrypt.genSalt(10);
               user.password = await bcrypt.hash(user.password, salt);
            }
         },
      },
   }
);

User.belongsTo(Role, { foreignKey: "role_id", as: "role" });
Role.hasMany(User, { foreignKey: "role_id" });

module.exports = User;
