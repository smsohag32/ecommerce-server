-- Add status column to Products table
ALTER TABLE `Products` 
ADD COLUMN `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active' 
AFTER `totalProfit`;
