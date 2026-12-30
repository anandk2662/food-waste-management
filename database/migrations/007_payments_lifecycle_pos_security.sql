-- Demand-Aware Food Service & Waste Management System
-- Migration 007: Razorpay payments, webhooks, refunds, order lifecycle history,
-- integer paise pricing, idempotency keys, QR cryptographic nonces,
-- POS payment methods, and security audit logs.
-- Idempotent: safe to re-run automatically on backend startup.

-- 1. Extend bookings for paise pricing, lifecycle states, cancellation & idempotency
ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS unit_price_paise INTEGER NOT NULL DEFAULT 0 CHECK (unit_price_paise >= 0),
    ADD COLUMN IF NOT EXISTS discount_paise INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
    ADD COLUMN IF NOT EXISTS total_amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (total_amount_paise >= 0),
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128),
    ADD COLUMN IF NOT EXISTS cancellation_reason TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS no_show_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS collected_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY';

-- Backfill paise columns from legacy NUMERIC total_price for existing rows
UPDATE bookings
SET total_amount_paise = ROUND(total_price * 100)::int,
    unit_price_paise = CASE
        WHEN quantity > 0 THEN ROUND((total_price * 100) / quantity)::int
        ELSE 0
    END
WHERE total_amount_paise = 0 AND total_price > 0;

-- Expand bookings.status CHECK constraint safely
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings
    ADD CONSTRAINT bookings_status_check CHECK (
        status IN (
            'pending_payment',
            'ordered',
            'accepted',
            'preparing',
            'ready',
            'collected',
            'cancelled',
            'expired',
            'no_show'
        )
    );

-- Expand bookings.payment_status CHECK constraint safely
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE bookings
    ADD CONSTRAINT bookings_payment_status_check CHECK (
        payment_status IN ('pending', 'paid', 'failed', 'refund_pending', 'refunded')
    );

-- Expand bookings.payment_method CHECK constraint safely
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_payment_method_check;
ALTER TABLE bookings
    ADD CONSTRAINT bookings_payment_method_check CHECK (
        payment_method IN ('RAZORPAY', 'CASH', 'COUNTER_UPI', 'PAY_AT_COUNTER')
    );

-- Idempotency uniqueness per user (when key is supplied)
CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_user_idempotency
    ON bookings (user_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL AND idempotency_key <> '';

CREATE INDEX IF NOT EXISTS idx_bookings_payment_status
    ON bookings (payment_status, status);

-- 2. Cryptographic QR nonce on meal_tokens (prevents guessing 4-digit codes)
ALTER TABLE meal_tokens
    ADD COLUMN IF NOT EXISTS qr_nonce VARCHAR(64);

UPDATE meal_tokens
SET qr_nonce = encode(gen_random_bytes(18), 'hex')
WHERE qr_nonce IS NULL OR qr_nonce = '';

CREATE UNIQUE INDEX IF NOT EXISTS uq_meal_tokens_qr_nonce
    ON meal_tokens (qr_nonce)
    WHERE qr_nonce IS NOT NULL AND qr_nonce <> '';

-- 3. Order lifecycle status history
CREATE TABLE IF NOT EXISTS order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_booking
    ON order_status_history (booking_id, created_at DESC);

-- 4. Payments & Razorpay gateway attempts
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    provider VARCHAR(30) NOT NULL DEFAULT 'razorpay' CHECK (provider IN ('razorpay', 'cash', 'counter_upi')),
    razorpay_order_id VARCHAR(100),
    razorpay_payment_id VARCHAR(100),
    razorpay_signature VARCHAR(255),
    amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL DEFAULT 'created' CHECK (
        status IN ('created', 'pending', 'captured', 'failed', 'refund_pending', 'refunded')
    ),
    failure_reason TEXT NOT NULL DEFAULT '',
    gateway_mode VARCHAR(20) NOT NULL DEFAULT 'test' CHECK (gateway_mode IN ('test', 'live')),
    idempotency_key VARCHAR(128),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    captured_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_razorpay_order_id
    ON payments (razorpay_order_id)
    WHERE razorpay_order_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_razorpay_payment_id
    ON payments (razorpay_payment_id)
    WHERE razorpay_payment_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_idempotency
    ON payments (idempotency_key)
    WHERE idempotency_key IS NOT NULL AND idempotency_key <> '';

CREATE INDEX IF NOT EXISTS idx_payments_booking
    ON payments (booking_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_status
    ON payments (status, created_at DESC);

-- 5. Webhook idempotency log
CREATE TABLE IF NOT EXISTS webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(30) NOT NULL DEFAULT 'razorpay',
    event_id VARCHAR(128) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, event_id)
);

-- 6. Refunds tracking
CREATE TABLE IF NOT EXISTS refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    razorpay_refund_id VARCHAR(100),
    amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
    status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
    reason TEXT NOT NULL DEFAULT '',
    initiated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    idempotency_key VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_refunds_razorpay_refund_id
    ON refunds (razorpay_refund_id)
    WHERE razorpay_refund_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_refunds_idempotency
    ON refunds (idempotency_key)
    WHERE idempotency_key IS NOT NULL AND idempotency_key <> '';

-- 7. Walk-in POS enhancements (Cash / Counter UPI / Pickup token / Idempotency)
ALTER TABLE counter_orders
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'CASH',
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'paid',
    ADD COLUMN IF NOT EXISTS payment_confirmed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS pickup_token VARCHAR(30),
    ADD COLUMN IF NOT EXISTS total_amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (total_amount_paise >= 0),
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

UPDATE counter_orders
SET total_amount_paise = ROUND(total_amount * 100)::int,
    pickup_token = COALESCE(pickup_token, 'WLK-' || order_no),
    paid_at = COALESCE(paid_at, created_at)
WHERE total_amount_paise = 0 OR pickup_token IS NULL;

ALTER TABLE counter_orders DROP CONSTRAINT IF EXISTS counter_orders_payment_method_check;
ALTER TABLE counter_orders
    ADD CONSTRAINT counter_orders_payment_method_check
        CHECK (payment_method IN ('CASH', 'COUNTER_UPI'));

ALTER TABLE counter_orders DROP CONSTRAINT IF EXISTS counter_orders_payment_status_check;
ALTER TABLE counter_orders
    ADD CONSTRAINT counter_orders_payment_status_check
        CHECK (payment_status IN ('pending', 'paid'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_counter_orders_idempotency
    ON counter_orders (idempotency_key)
    WHERE idempotency_key IS NOT NULL AND idempotency_key <> '';

CREATE INDEX IF NOT EXISTS idx_counter_orders_created
    ON counter_orders (created_at DESC);

-- 8. Security & operational audit log
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_role VARCHAR(30) NOT NULL DEFAULT '',
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL DEFAULT '',
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
    ON audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
    ON audit_logs (entity_type, entity_id);
