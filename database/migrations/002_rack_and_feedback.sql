-- Migration 002: Physical rack/shelf storage for QR pickup orders.
-- This is intentionally kept separate from menu and attendance data so staff
-- can change the storage location throughout the preparation process.

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS rack_slot VARCHAR(60) NOT NULL DEFAULT 'Unassigned';
