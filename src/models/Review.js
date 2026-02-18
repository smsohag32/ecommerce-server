const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Product = require("./Product");
const User = require("./User");

const Review = sequelize.define(
   "Review",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },

      rating: {
         type: DataTypes.FLOAT,
         allowNull: false,
      },
      comment: {
         type: DataTypes.TEXT,
         allowNull: true,
      },
   },
   { timestamps: true, tableName: "reviews" }
);

// RELATIONS
User.hasMany(Review, { foreignKey: "userId" });
Review.belongsTo(User, { foreignKey: "userId" });

Product.hasMany(Review, { foreignKey: "productId", onDelete: "CASCADE" });
Review.belongsTo(Product, { foreignKey: "productId" });

module.exports = Review;
