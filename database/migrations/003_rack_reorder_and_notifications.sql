-- Migration 003: Physical rack/shelf allocation, reorder after collection, and user notifications.
-- Idempotent: safe to re-run during seed initialization.

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS rack_slot VARCHAR(60) NOT NULL DEFAULT 'Unassigned';

DROP INDEX IF EXISTS uq_bookings_user_menu_active;

CREATE UNIQUE INDEX uq_bookings_user_menu_active
    ON bookings (user_id, menu_id)
    WHERE status IN ('ordered', 'preparing', 'ready');

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL CHECK (type IN ('reminder', 'ready', 'waste_impact', 'feedback')),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_sent
    ON notifications (user_id, sent_at DESC);
