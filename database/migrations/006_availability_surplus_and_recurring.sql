-- Migration 006: Dish availability flag, flash surplus discount, recurring menu indexes.

ALTER TABLE meal_items
    ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS surplus_discount_pct INT NOT NULL DEFAULT 0;

ALTER TABLE meal_items
    DROP CONSTRAINT IF EXISTS chk_meal_items_surplus_discount;

ALTER TABLE meal_items
    ADD CONSTRAINT chk_meal_items_surplus_discount
        CHECK (surplus_discount_pct BETWEEN 0 AND 80);

CREATE INDEX IF NOT EXISTS idx_users_email_lower
    ON users (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_bookings_item_status
    ON bookings (meal_item_id, status);
