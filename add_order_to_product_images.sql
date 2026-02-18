-- Add order column to ProductImages table
ALTER TABLE `ProductImages` 
ADD COLUMN `order` INT NOT NULL DEFAULT 0 
AFTER `url`;
