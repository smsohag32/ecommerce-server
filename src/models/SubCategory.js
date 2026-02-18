const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb.js");
const Category = require("./Category");

const SubCategory = sequelize.define(
   "SubCategory",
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
      status: {
         type: DataTypes.ENUM("active", "inactive"),
         defaultValue: "active",
      },
      slug: {
         type: DataTypes.STRING,
         allowNull: false,
      },
   },
   { timestamps: true, tableName: "subcategories" }
);

Category.hasMany(SubCategory, {
   foreignKey: "categoryId",
   onDelete: "CASCADE",
});
SubCategory.belongsTo(Category, { foreignKey: "categoryId" });

module.exports = SubCategory;
