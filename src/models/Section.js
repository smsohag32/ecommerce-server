const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");

const Section = sequelize.define(
    "Section",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        type: {
            type: DataTypes.STRING,
            allowNull: false, // 'features', 'products', 'hero', 'banner'
            defaultValue: "products",
        },
        slug: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: true,
        },
        content: {
            type: DataTypes.JSON, // For storing features array, banner images etc.
            allowNull: true,
        },
        filter: {
            type: DataTypes.JSON, // For storing product query filters (e.g., { category: 'sneakers' })
            allowNull: true,
        },
        order: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        isEnabled: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
    },
    {
        timestamps: true,
        tableName: "sections",
    }
);

module.exports = Section;
