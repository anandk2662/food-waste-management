-- Completed bookings should not prevent a new booking for the same menu.
DROP INDEX IF EXISTS uq_bookings_user_menu_active;

CREATE UNIQUE INDEX uq_bookings_user_menu_active
    ON bookings (user_id, menu_id)
    WHERE status IN ('ordered', 'preparing', 'ready');
