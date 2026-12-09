-- Demand-Aware Food Service & Waste Management System
-- Migration 002: Kitchen operations (production, counter orders, waste, redistribution, feedback)
-- Idempotent: safe to run repeatedly (the seed runner applies every migration on each run).

CREATE TABLE IF NOT EXISTS production_records (
    meal_item_id UUID PRIMARY KEY REFERENCES meal_items(id) ON DELETE RESTRICT,
    planned_qty INTEGER NOT NULL DEFAULT 0 CHECK (planned_qty >= 0),
    prepared_qty INTEGER NOT NULL DEFAULT 0 CHECK (prepared_qty >= 0),
    updated_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS counter_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_no INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 801) UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'ready', 'collected')),
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS counter_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    counter_order_id UUID NOT NULL REFERENCES counter_orders(id) ON DELETE CASCADE,
    meal_item_id UUID NOT NULL REFERENCES meal_items(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_counter_order_items_item ON counter_order_items (meal_item_id);

CREATE TABLE IF NOT EXISTS waste_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meal_item_id UUID NOT NULL REFERENCES meal_items(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    reason VARCHAR(30) NOT NULL CHECK (reason IN ('overproduction', 'spoilage', 'damaged', 'customer_leftovers', 'other')),
    recorded_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_waste_records_item ON waste_records (meal_item_id);

CREATE TABLE IF NOT EXISTS redistribution_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meal_item_id UUID NOT NULL REFERENCES meal_items(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    destination VARCHAR(150) NOT NULL,
    recorded_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_redistribution_records_item ON redistribution_records (meal_item_id);

CREATE TABLE IF NOT EXISTS feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    meal_item_id UUID NOT NULL REFERENCES meal_items(id) ON DELETE RESTRICT,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    portion_fit VARCHAR(20) NOT NULL CHECK (portion_fit IN ('Just Right', 'Too Large', 'Too Small')),
    comment TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback (created_at DESC);
