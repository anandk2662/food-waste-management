-- Demand-Aware Food Service & Waste Management System
-- Migration 001: Core tables for Auth, Menus, Meal Items, Pickup Slots, Bookings, Tokens, Attendance

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institutional_id VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'faculty', 'kitchen', 'counter', 'admin')),
    department VARCHAR(120) NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_date DATE NOT NULL,
    meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    title VARCHAR(150) NOT NULL,
    pre_order_open_at TIMESTAMPTZ NOT NULL,
    pre_order_close_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (menu_date, meal_type),
    CHECK (pre_order_close_at > pre_order_open_at)
);

CREATE TABLE IF NOT EXISTS meal_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    watermark VARCHAR(40) NOT NULL DEFAULT '',
    subtitle VARCHAR(150) NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    category VARCHAR(60) NOT NULL DEFAULT 'Mains',
    artwork VARCHAR(40) NOT NULL DEFAULT 'thali',
    card_bg VARCHAR(20) NOT NULL DEFAULT '#C9D89D',
    portion_options TEXT[] NOT NULL DEFAULT ARRAY['Half', 'Regular', 'Large'],
    unit VARCHAR(30) NOT NULL DEFAULT 'plate',
    base_price NUMERIC(10, 2) NOT NULL CHECK (base_price > 0),
    counter_price NUMERIC(10, 2) NOT NULL CHECK (counter_price > 0),
    calories INTEGER NOT NULL DEFAULT 350 CHECK (calories >= 0),
    dietary_tag VARCHAR(80) NOT NULL DEFAULT 'Veg',
    prep_tag VARCHAR(60) NOT NULL DEFAULT 'Smart Pick',
    preorder_quota INTEGER NOT NULL DEFAULT 50 CHECK (preorder_quota >= 0),
    orderable_in_advance BOOLEAN NOT NULL DEFAULT TRUE,
    rating NUMERIC(3, 2) NOT NULL DEFAULT 4.80,
    review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    waste_saved_pct INTEGER NOT NULL DEFAULT 92 CHECK (waste_saved_pct BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pickup_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE RESTRICT,
    label VARCHAR(60) NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    window_end TIMESTAMPTZ NOT NULL,
    counter VARCHAR(60) NOT NULL DEFAULT 'Counter A',
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (window_end > window_start)
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE RESTRICT,
    meal_item_id UUID NOT NULL REFERENCES meal_items(id) ON DELETE RESTRICT,
    pickup_slot_id UUID NOT NULL REFERENCES pickup_slots(id) ON DELETE RESTRICT,
    portion VARCHAR(20) NOT NULL CHECK (portion IN ('Half', 'Regular', 'Large')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
    choice_notes TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'ordered' CHECK (status IN ('ordered', 'preparing', 'ready', 'collected', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_user_menu_active
    ON bookings (user_id, menu_id)
    WHERE status IN ('ordered', 'preparing', 'ready');

CREATE INDEX IF NOT EXISTS idx_bookings_menu_status ON bookings (menu_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user_created ON bookings (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS meal_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
    code VARCHAR(40) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'invalidated')),
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    redeemed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
    outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('collected', 'no-show')),
    recorded_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
