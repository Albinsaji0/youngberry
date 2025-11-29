-- Add 'customer' to app_role enum
-- This must be done in a separate transaction before using the new value
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'customer';