-- Migration 004: Add optional Cloudinary image_url columns for menus and dishes.
-- Idempotent: safe to re-run automatically on backend startup.

ALTER TABLE menus
    ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE meal_items
    ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
