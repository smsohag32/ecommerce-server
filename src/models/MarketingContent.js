const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");

const MarketingContent = sequelize.define(
    "MarketingContent",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        type: {
            type: DataTypes.ENUM("popup", "header_banner"),
            allowNull: false,
            unique: true,
        },
        enabled: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },

        // Content
        title: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        imageUrl: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },

        // Action Button
        buttonText: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        buttonLink: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        badgeText: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        // Styling (for header banner)
        backgroundColor: {
            type: DataTypes.STRING(20),
            defaultValue: "#000000",
        },
        textColor: {
            type: DataTypes.STRING(20),
            defaultValue: "#ffffff",
        },

        // Behavior
        delaySeconds: {
            type: DataTypes.INTEGER,
            defaultValue: 3,
        },
        isCloseable: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        isSticky: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
    },
    {
        timestamps: true,
        tableName: "marketingcontents",
    }
);

module.exports = MarketingContent;
