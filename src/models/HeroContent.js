const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");

const HeroContent = sequelize.define(
   "HeroContent",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },

      /* Badge text */
      badge: {
         type: DataTypes.STRING,
         allowNull: false,
      },

      /* Main title */
      title: {
         type: DataTypes.STRING,
         allowNull: false,
      },

      /* Accent / highlighted title */
      titleAccent: {
         type: DataTypes.STRING,
         allowNull: false,
      },

      /* Description text */
      description: {
         type: DataTypes.TEXT,
         allowNull: true,
      },

      /* Image URL */
      image: {
         type: DataTypes.STRING,
         allowNull: false,
      },

      /* Primary button */
      primaryBtn: {
         type: DataTypes.JSON,
         allowNull: false,
         defaultValue: {
            text: "",
            link: "",
         },
      },
      layout: {
         type: DataTypes.STRING,
         allowNull: false,
         defaultValue: "layout_1",
         validate: {
            isIn: [["layout_1", "layout_2", "layout_3"]],
         },
      },

      /* Secondary button */
      secondaryBtn: {
         type: DataTypes.JSON,
         allowNull: true,
         defaultValue: {
            text: "",
            link: "",
         },
      },

      /* Slide order */
      position: {
         type: DataTypes.INTEGER,
         allowNull: false,
         defaultValue: 0,
      },

      /* Enable / disable slide */
      isActive: {
         type: DataTypes.BOOLEAN,
         defaultValue: true,
      },
   },
   {
      tableName: "hero_contents",
      timestamps: true,
   }
);

module.exports = HeroContent;
