"""Seed script for creating user (student/faculty) and kitchen staff (kitchen/counter/admin) accounts."""

from pathlib import Path
import sys

BACKEND_APP_DIR = Path(__file__).resolve().parents[2] / "backend" / "app"
sys.path.insert(0, str(BACKEND_APP_DIR))

import psycopg  # noqa: E402
from core.config import settings  # noqa: E402
from core.security import hash_password  # noqa: E402

MIGRATIONS_DIR = Path(__file__).resolve().parents[1] / "migrations"

DEFAULT_SEED_PASSWORD = "password123"

SEED_USERS = [
    # Student & Faculty (User Portal)
    ("STU-2026-0418", "Emma Clarke", "emma.clarke@campus.edu", "student", "Computer Science • Year 3"),
    ("FAC-2026-0112", "Dr. Aria Menon", "aria.menon@campus.edu", "faculty", "Environmental Engineering"),
    # Kitchen Staff, Counter Person & Admin (Kitchen Portal)
    ("KTN-CHEF-04", "Chef Marco Rossi", "marco.rossi@campus.edu", "kitchen", "Main Kitchen"),
    ("CNT-POS-01", "Samir Patel", "samir.patel@campus.edu", "counter", "Service Counter A"),
    ("ADM-OPS-01", "Priya Kapoor", "priya.kapoor@campus.edu", "admin", "Canteen Administration"),
]


def seed_users(cur: psycopg.Cursor, password: str = DEFAULT_SEED_PASSWORD) -> list[tuple[str, str, str]]:
    """Ensure schema exists and upsert user & kitchen staff accounts."""
    # Apply every migration in filename order (each one is idempotent).
    for migration in sorted(MIGRATIONS_DIR.glob("*.sql")):
        cur.execute(migration.read_text(encoding="utf-8"))

    pw_hash = hash_password(password)
    seeded: list[tuple[str, str, str]] = []

    for inst_id, name, email, role, dept in SEED_USERS:
        cur.execute(
            """
            INSERT INTO users (institutional_id, name, email, password_hash, role, department, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, TRUE)
            ON CONFLICT (institutional_id) DO UPDATE
                SET name = EXCLUDED.name,
                    email = EXCLUDED.email,
                    password_hash = EXCLUDED.password_hash,
                    role = EXCLUDED.role,
                    department = EXCLUDED.department,
                    is_active = TRUE,
                    updated_at = NOW();
            """,
            (inst_id, name, email, pw_hash, role, dept),
        )
        seeded.append((inst_id, role, email))

    return seeded


def main() -> None:
    with psycopg.connect(settings.migration_database_url) as conn:
        with conn.cursor() as cur:
            seeded = seed_users(cur)
        conn.commit()

    print("Seeded user and kitchen staff accounts (password: password123):")
    for inst_id, role, email in seeded:
        print(f"  - [{role}] {inst_id} ({email})")


if __name__ == "__main__":
    main()
