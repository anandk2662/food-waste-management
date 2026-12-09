"""Idempotent development seed runner for users, menus, items, and pickup slots."""

from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
import sys

SEED_DIR = Path(__file__).resolve().parent
BACKEND_APP_DIR = Path(__file__).resolve().parents[2] / "backend" / "app"
sys.path.insert(0, str(SEED_DIR))
sys.path.insert(0, str(BACKEND_APP_DIR))

import psycopg  # noqa: E402
from core.config import settings  # noqa: E402
from seed_users import seed_users  # noqa: E402


def seed() -> None:
    today = date.today()
    tomorrow = today + timedelta(days=1)

    with psycopg.connect(settings.migration_database_url) as conn:
        with conn.cursor() as cur:
            seed_users(cur)

            now = datetime.now(timezone.utc)
            menu_defs = [
                (today, "lunch", "Midday Harvest Lunch", now - timedelta(hours=3), now + timedelta(hours=6), "open"),
                (today, "snacks", "Campus Brew & Bites", now - timedelta(hours=2), now + timedelta(hours=8), "open"),
                (today, "dinner", "Evening Comfort Bowl", now - timedelta(hours=1), now + timedelta(hours=10), "open"),
                (today, "breakfast", "Morning Kitchen", now - timedelta(hours=12), now - timedelta(hours=4), "closed"),
                (
                    tomorrow,
                    "lunch",
                    "Tomorrow Harvest Lunch",
                    datetime.combine(today, time(14, 0), tzinfo=timezone.utc),
                    datetime.combine(tomorrow, time(11, 15), tzinfo=timezone.utc),
                    "open",
                ),
            ]

            menu_ids: dict[tuple[date, str], str] = {}
            for m_date, m_type, title, open_at, close_at, st in menu_defs:
                cur.execute(
                    """
                    INSERT INTO menus (menu_date, meal_type, title, pre_order_open_at, pre_order_close_at, status)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (menu_date, meal_type) DO UPDATE
                        SET title = EXCLUDED.title,
                            pre_order_open_at = EXCLUDED.pre_order_open_at,
                            pre_order_close_at = EXCLUDED.pre_order_close_at,
                            status = EXCLUDED.status
                    RETURNING id;
                    """,
                    (m_date, m_type, title, open_at, close_at, st),
                )
                row = cur.fetchone()
                if row:
                    menu_ids[(m_date, m_type)] = str(row[0])

            items_by_menu = {
                (today, "lunch"): [
                    (
                        "Garden Grain Thali",
                        "Thali",
                        "Chef's Choice • Low Waste",
                        "Seasonal herb-roasted vegetables, slow-simmered dal tadka, jeera millet rice, 2 whole-wheat phulkas, and mint raita.",
                        "Bowls & Thali",
                        "thali",
                        "#C9D89D",
                        ["Half", "Regular", "Large"],
                        "plate",
                        75.00,
                        95.00,
                        540,
                        "Veg • High Protein",
                        "Smart Pick",
                        60,
                        True,
                        4.9,
                        312,
                        94,
                    ),
                    (
                        "Herb Paneer Wrap",
                        "Paneer",
                        "Campus Favorite",
                        "Char-grilled cottage cheese tossed in coriander-mint glaze with crunchy greens and pickled onions inside a multigrain flatbread.",
                        "Wraps & Mains",
                        "paneer-wrap",
                        "#E7C8BA",
                        ["Half", "Regular", "Large"],
                        "wrap",
                        65.00,
                        80.00,
                        430,
                        "Veg • Fresh",
                        "Fast Pickup",
                        50,
                        True,
                        4.8,
                        230,
                        91,
                    ),
                ],
                (today, "snacks"): [
                    (
                        "Oat Cappuccino",
                        "Cappu",
                        "Barista's Choice",
                        "Smooth double-shot campus roast espresso balanced with steamed oat milk and a light microfoam layer.",
                        "Hot Brews",
                        "oat-cappuccino",
                        "#E7C8BA",
                        ["Half", "Regular", "Large"],
                        "cup",
                        45.00,
                        60.00,
                        140,
                        "Oat Milk • Vegan",
                        "AI pick",
                        50,
                        True,
                        4.8,
                        230,
                        89,
                    ),
                    (
                        "Iced Matcha Latte",
                        "Matcha",
                        "Leafy Signature",
                        "Stone-ground ceremonial matcha whisked over chilled almond-oat milk with lightly toasted pistachio crumble.",
                        "Cold Brews",
                        "matcha-latte",
                        "#E9F4A3",
                        ["Half", "Regular", "Large"],
                        "cup",
                        55.00,
                        70.00,
                        165,
                        "Plant Milk • Antioxidant",
                        "Trending",
                        45,
                        True,
                        4.9,
                        185,
                        92,
                    ),
                    (
                        "Granola Berry Parfait",
                        "Parfait",
                        "Smart Portion Cup",
                        "Thick Greek curd layered with honey-toasted oats, chia seeds, seasonal berries, and mint leaf.",
                        "Snacks & Bowls",
                        "parfait",
                        "#CFE1CE",
                        ["Half", "Regular"],
                        "cup",
                        50.00,
                        65.00,
                        260,
                        "Probiotic • High Fiber",
                        "Light Bite",
                        35,
                        True,
                        4.6,
                        98,
                        90,
                    ),
                ],
                (today, "dinner"): [
                    (
                        "Millet Moong Khichdi",
                        "Khichdi",
                        "Zero-Surplus Bowl",
                        "Warm foxtail millet & yellow moong dal tempered with cumin, curry leaves, roasted garlic, and farm ghee.",
                        "Bowls & Thali",
                        "khichdi",
                        "#EADFC8",
                        ["Half", "Regular", "Large"],
                        "bowl",
                        60.00,
                        75.00,
                        390,
                        "Gluten-Free • Light",
                        "Eco Pick",
                        60,
                        True,
                        4.7,
                        164,
                        96,
                    ),
                    (
                        "Cardamom Masala Chai",
                        "Chai",
                        "Evening Brew",
                        "Freshly crushed ginger, green cardamom, and Assam tea simmered to order in small zero-waste batches.",
                        "Hot Brews",
                        "masala-chai",
                        "#EADFC8",
                        ["Half", "Regular", "Large"],
                        "cup",
                        25.00,
                        35.00,
                        95,
                        "Fresh Brewed",
                        "Campus Classic",
                        80,
                        True,
                        4.9,
                        520,
                        98,
                    ),
                ],
                (today, "breakfast"): [
                    (
                        "Crispy Masala Dosa",
                        "Dosa",
                        "Morning Classic",
                        "Fermented rice-lentil crepe filled with spiced turmeric potato mash, served with coconut chutney and hot sambar.",
                        "Breakfast",
                        "dosa",
                        "#CFE1CE",
                        ["Half", "Regular", "Large"],
                        "plate",
                        55.00,
                        70.00,
                        410,
                        "Veg • Fermented",
                        "Top Rated",
                        50,
                        True,
                        4.9,
                        412,
                        95,
                    ),
                ],
                (tomorrow, "lunch"): [
                    (
                        "Garden Grain Thali",
                        "Thali",
                        "Chef's Choice • Low Waste",
                        "Seasonal herb-roasted vegetables, slow-simmered dal tadka, jeera millet rice, 2 whole-wheat phulkas, and mint raita.",
                        "Bowls & Thali",
                        "thali",
                        "#C9D89D",
                        ["Half", "Regular", "Large"],
                        "plate",
                        75.00,
                        95.00,
                        540,
                        "Veg • High Protein",
                        "Smart Pick",
                        65,
                        True,
                        4.9,
                        312,
                        94,
                    ),
                ],
            }

            for key, items in items_by_menu.items():
                menu_id = menu_ids[key]
                cur.execute("SELECT COUNT(*) FROM meal_items WHERE menu_id = %s;", (menu_id,))
                if cur.fetchone()[0] == 0:
                    for it in items:
                        cur.execute(
                            """
                            INSERT INTO meal_items (
                                menu_id, name, watermark, subtitle, description, category,
                                artwork, card_bg, portion_options, unit, base_price,
                                counter_price, calories, dietary_tag, prep_tag,
                                preorder_quota, orderable_in_advance, rating, review_count, waste_saved_pct
                            )
                            VALUES (
                                %s, %s, %s, %s, %s, %s,
                                %s, %s, %s, %s, %s,
                                %s, %s, %s, %s,
                                %s, %s, %s, %s, %s
                            );
                            """,
                            (menu_id, *it),
                        )

                cur.execute("SELECT COUNT(*) FROM pickup_slots WHERE menu_id = %s;", (menu_id,))
                if cur.fetchone()[0] == 0:
                    slot_base = datetime.combine(key[0], time(12, 15), tzinfo=timezone.utc)
                    if key[1] == "snacks":
                        slot_base = datetime.combine(key[0], time(16, 0), tzinfo=timezone.utc)
                    elif key[1] == "dinner":
                        slot_base = datetime.combine(key[0], time(19, 30), tzinfo=timezone.utc)
                    elif key[1] == "breakfast":
                        slot_base = datetime.combine(key[0], time(8, 0), tzinfo=timezone.utc)

                    for idx, counter in enumerate(["Counter A", "Counter A", "Counter B"]):
                        w_start = slot_base + timedelta(minutes=idx * 15)
                        w_end = w_start + timedelta(minutes=15)
                        label = f"{w_start.strftime('%I:%M')} – {w_end.strftime('%I:%M %p').lstrip('0')}".lstrip("0")
                        cur.execute(
                            """
                            INSERT INTO pickup_slots (menu_id, label, window_start, window_end, counter, capacity)
                            VALUES (%s, %s, %s, %s, %s, %s);
                            """,
                            (menu_id, label, w_start, w_end, counter, 60),
                        )

            # Starting production numbers for today's dishes so kitchen screens
            # (demand, counter POS, waste) have stock to work with.
            cur.execute(
                """
                INSERT INTO production_records (meal_item_id, planned_qty, prepared_qty)
                SELECT mi.id, mi.preorder_quota + 10, mi.preorder_quota + 10
                FROM meal_items mi
                JOIN menus m ON m.id = mi.menu_id
                WHERE m.menu_date = %s
                ON CONFLICT (meal_item_id) DO NOTHING;
                """,
                (today,),
            )

        conn.commit()
    print("Seed completed successfully.")


if __name__ == "__main__":
    seed()
