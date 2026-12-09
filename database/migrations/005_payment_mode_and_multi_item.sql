-- Migration 005: Payment mode / status and multi-item cart bookings per meal period.
-- Idempotent: safe to re-run automatically on backend startup.

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(30) NOT NULL DEFAULT 'pay_at_counter'
        CHECK (payment_mode IN ('pay_at_counter', 'online')),
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (payment_status IN ('pending', 'paid'));

DROP INDEX IF EXISTS uq_bookings_user_menu_active;
