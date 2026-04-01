-- Migration: Verify type_panne column exists in ticketSit table
-- Purpose: Ensure type_panne column is available for tracking specific issue types

-- This column should already exist, this is just a verification
-- If it doesn't exist, uncomment the line below:
-- ALTER TABLE ticketSit ADD COLUMN type_panne VARCHAR(255) NULL DEFAULT NULL AFTER categorie;
