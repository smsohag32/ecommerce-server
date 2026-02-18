const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");

const Store = sequelize.define(
   "Store",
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
      email: {
         type: DataTypes.STRING,
         allowNull: false,
         validate: { isEmail: true },
      },
      description: {
         type: DataTypes.TEXT,
         allowNull: true,
      },
      phone: {
         type: DataTypes.STRING,
         allowNull: true,
      },
      address: {
         type: DataTypes.TEXT,
         allowNull: true,
      },
      metaTitle: {
         type: DataTypes.STRING,
         allowNull: true,
      },
      metaDescription: {
         type: DataTypes.STRING,
         allowNull: true,
      },
      metaTags: {
         type: DataTypes.JSON,
         allowNull: true,
         defaultValue: [],
      },
      /* Shipping */
      shipping: {
         type: DataTypes.JSON,
         defaultValue: {
            inside_dhaka: { enabled: true, price: 60 },
            outside_dhaka: { enabled: true, price: 120 },
            isFreeShipping: false,
         },
      },

      /* ✅ Payment Methods */
      payments: {
         type: DataTypes.JSON,
         defaultValue: {
            cashOnDelivery: { enabled: true },
            ssl: { enabled: false },
         },
      },

      /* ✅ Tax Settings */
      tax: {
         type: DataTypes.JSON,
         defaultValue: {
            enabled: true,
            rate: 8,
            label: "Sales Tax",
         },
      },

      /* ✅ Social Media Links */
      socials: {
         type: DataTypes.JSON,
         defaultValue: {
            facebook: "",
            instagram: "",
            twitter: "",
            youtube: "",
            threads: "",
            linkedin: "",
            pinterest: "",
         },
      },
   },
   {
      timestamps: true,
      tableName: "stores",
   }
);

module.exports = Store;
