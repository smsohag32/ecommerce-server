const { sequelize } = require("../config/connectDb");

/**
 * Migration to create MarketingContents table and seed initial data
 */
async function createMarketingContentTable() {
    try {
        console.log("🚀 Creating MarketingContents table...");

        await sequelize.query(`
         CREATE TABLE IF NOT EXISTS MarketingContents (
            id INT PRIMARY KEY AUTO_INCREMENT,
            type ENUM('popup', 'header_banner') NOT NULL UNIQUE,
            enabled BOOLEAN DEFAULT false,
            
            title VARCHAR(255),
            content TEXT,
            imageUrl VARCHAR(500),
            
            buttonText VARCHAR(100),
            buttonLink VARCHAR(500),
            badgeText VARCHAR(50),
            
            backgroundColor VARCHAR(20) DEFAULT '#000000',
            textColor VARCHAR(20) DEFAULT '#ffffff',
            
            delaySeconds INT DEFAULT 3,
            isCloseable BOOLEAN DEFAULT true,
            isSticky BOOLEAN DEFAULT false,
            
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
         )
      `);

        console.log("✅ MarketingContents table created successfully");

        // Seed initial records
        console.log("🌱 Seeding initial marketing content...");

        await sequelize.query(`
         INSERT INTO MarketingContents (type, enabled, title, content, buttonText, buttonLink, delaySeconds)
         VALUES 
            ('popup', false, 'Welcome!', 'Check out our latest offers', 'Shop Now', '/products', 5),
            ('header_banner', false, 'Free Shipping on Orders Over $50!', NULL, 'Shop Now', '/products', 0)
         ON DUPLICATE KEY UPDATE type=type
      `);

        console.log("✅ Initial marketing content seeded");
        console.log("✅ Migration completed!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Migration failed:", error.message);
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    createMarketingContentTable();
}

module.exports = { createMarketingContentTable };
