from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

BACKEND_APP_DIR = Path(__file__).resolve().parents[1] / "app"
sys.path.insert(0, str(BACKEND_APP_DIR))

from core.security import hash_password  # noqa: E402
from main import app  # noqa: E402


STUDENT_ID = uuid4()
OTHER_USER_ID = uuid4()
KITCHEN_ID = uuid4()
COUNTER_ID = uuid4()
ADMIN_ID = uuid4()
MENU_ID = uuid4()
ITEM_ID = uuid4()
SLOT_ID = uuid4()
BOOKING_ID = uuid4()

DEMO_HASH = hash_password("password123")

FAKE_USERS = {
    "STU-2026-0418": {
        "id": STUDENT_ID,
        "institutional_id": "STU-2026-0418",
        "name": "Emma Clarke",
        "email": "emma.clarke@campus.edu",
        "password_hash": DEMO_HASH,
        "role": "student",
        "department": "CS",
        "is_active": True,
    },
    "KTN-CHEF-04": {
        "id": KITCHEN_ID,
        "institutional_id": "KTN-CHEF-04",
        "name": "Chef Marco",
        "email": "marco@campus.edu",
        "password_hash": DEMO_HASH,
        "role": "kitchen",
        "department": "Kitchen",
        "is_active": True,
    },
    "CNT-POS-01": {
        "id": COUNTER_ID,
        "institutional_id": "CNT-POS-01",
        "name": "Samir Patel",
        "email": "samir@campus.edu",
        "password_hash": DEMO_HASH,
        "role": "counter",
        "department": "Counter A",
        "is_active": True,
    },
    "ADM-OPS-01": {
        "id": ADMIN_ID,
        "institutional_id": "ADM-OPS-01",
        "name": "Priya Kapoor",
        "email": "priya@campus.edu",
        "password_hash": DEMO_HASH,
        "role": "admin",
        "department": "Admin",
        "is_active": True,
    },
}

FAKE_USERS_BY_ID = {str(u["id"]): u for u in FAKE_USERS.values()}


def _fake_get_by_identifier(identifier: str):
    return FAKE_USERS.get(identifier)


def _fake_get_by_id(user_id: str):
    return FAKE_USERS_BY_ID.get(str(user_id))


class AuthMenusBookingsTests(unittest.TestCase):
    def setUp(self):
        # Avoid opening live Postgres pool during unit tests
        self.pool_open_patch = patch("main.pool.open", return_value=None)
        self.pool_close_patch = patch("main.pool.close", return_value=None)
        self.pool_open_patch.start()
        self.pool_close_patch.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.pool_open_patch.stop()
        self.pool_close_patch.stop()

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    def test_unified_auth_portal_states_and_session(self, _mock_id, _mock_ident):
        # 1. Student signs in on user portal -> 200 + cookie + /me + /logout
        res = self.client.post(
            "/api/v1/auth/login",
            json={
                "identifier": "STU-2026-0418",
                "password": "password123",
                "portal_state": "user",
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["user"]["portal_state"], "user")
        self.assertIn("access_token", res.cookies)

        me = self.client.get("/api/v1/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["institutional_id"], "STU-2026-0418")

        out = self.client.post("/api/v1/auth/logout")
        self.assertEqual(out.status_code, 200)

        # 2. Student rejected from kitchen portal -> 403
        res_forbidden = self.client.post(
            "/api/v1/auth/login",
            json={
                "identifier": "STU-2026-0418",
                "password": "password123",
                "portal_state": "kitchen",
            },
        )
        self.assertEqual(res_forbidden.status_code, 403)

        # 3. Counter person signs in on counter portal -> 200, rejected on user portal -> 403
        res_cnt = self.client.post(
            "/api/v1/auth/login",
            json={
                "identifier": "CNT-POS-01",
                "password": "password123",
                "portal_state": "counter",
            },
        )
        self.assertEqual(res_cnt.status_code, 200)
        self.assertEqual(res_cnt.json()["user"]["portal_state"], "counter")

        res_cnt_user = self.client.post(
            "/api/v1/auth/login",
            json={
                "identifier": "CNT-POS-01",
                "password": "password123",
                "portal_state": "user",
            },
        )
        self.assertEqual(res_cnt_user.status_code, 403)

        # 4. Wrong password -> 401
        res_bad = self.client.post(
            "/api/v1/auth/login",
            json={
                "identifier": "KTN-CHEF-04",
                "password": "wrong",
                "portal_state": "kitchen",
            },
        )
        self.assertEqual(res_bad.status_code, 401)

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("services.menus.list_menus_raw")
    def test_menus_requires_auth_and_computes_window_status(
        self, mock_list_menus, _mock_id, _mock_ident
    ):
        # Unauthenticated rejected
        self.assertEqual(self.client.get("/api/v1/menus").status_code, 401)

        now = datetime.now(timezone.utc)
        mock_list_menus.return_value = [
            {
                "id": MENU_ID,
                "menu_date": date.today(),
                "meal_type": "lunch",
                "title": "Midday Harvest Lunch",
                "pre_order_open_at": now - timedelta(hours=1),
                "pre_order_close_at": now + timedelta(minutes=25),
                "status": "open",
                "items": [
                    {
                        "id": ITEM_ID,
                        "menu_id": MENU_ID,
                        "name": "Garden Grain Thali",
                        "watermark": "Thali",
                        "subtitle": "Chef's Choice",
                        "description": "Fresh meal",
                        "category": "Bowls",
                        "artwork": "thali",
                        "card_bg": "#C9D89D",
                        "portions": ["Half", "Regular", "Large"],
                        "unit": "plate",
                        "price": 75.0,
                        "counter_price": 95.0,
                        "calories": 540,
                        "dietary_tag": "Veg",
                        "prep_tag": "Smart Pick",
                        "remaining_preorder_quota": 20,
                        "orderable_in_advance": True,
                        "rating": 4.9,
                        "review_count": 312,
                        "waste_saved_pct": 94,
                        "meal_period": "lunch",
                    }
                ],
                "pickup_slots": [
                    {
                        "id": SLOT_ID,
                        "menu_id": MENU_ID,
                        "label": "12:30 – 12:45 PM",
                        "window_start": now + timedelta(hours=2),
                        "window_end": now + timedelta(hours=2, minutes=15),
                        "counter": "Counter A",
                        "capacity": 60,
                        "booked": 10,
                    }
                ],
            }
        ]

        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "STU-2026-0418", "password": "password123", "portal_state": "user"},
        )
        res = self.client.get("/api/v1/menus")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["window_status"], "closing_soon")
        self.assertEqual(data[0]["items"][0]["name"], "Garden Grain Thali")

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("services.booking.create_booking_with_token")
    @patch("services.booking.get_booking_detail_raw")
    @patch("services.booking.cancel_booking_with_token")
    def test_bookings_lifecycle_and_ownership(
        self,
        mock_cancel,
        mock_detail,
        mock_create,
        _mock_id,
        _mock_ident,
    ):
        now = datetime.now(timezone.utc)
        booking_row = {
            "id": BOOKING_ID,
            "user_id": STUDENT_ID,
            "menu_id": MENU_ID,
            "menu_title": "Midday Harvest Lunch",
            "meal_type": "lunch",
            "menu_date": date.today(),
            "meal_item_id": ITEM_ID,
            "item_name": "Garden Grain Thali",
            "artwork": "thali",
            "portion": "Regular",
            "quantity": 1,
            "total_price": 75.0,
            "choice_notes": "",
            "status": "ordered",
            "token_code": "FWR-LCH-4829",
            "token_status": "active",
            "issued_at": now,
            "redeemed_at": None,
            "pickup_slot_id": SLOT_ID,
            "pickup_slot_label": "12:30 – 12:45 PM",
            "counter": "Counter A",
            "rack_slot": "Rack B - Shelf 3",
            "queue_position": 2,
            "cutoff_at": now + timedelta(hours=1),
            "created_at": now,
        }
        mock_create.return_value = booking_row
        mock_detail.return_value = booking_row
        mock_cancel.return_value = {
            **booking_row,
            "status": "cancelled",
            "token_status": "invalidated",
        }

        # Kitchen staff cannot create student pre-orders
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "KTN-CHEF-04", "password": "password123", "portal_state": "kitchen"},
        )
        res_ktn = self.client.post(
            "/api/v1/bookings",
            json={
                "menu_id": str(MENU_ID),
                "meal_item_id": str(ITEM_ID),
                "pickup_slot_id": str(SLOT_ID),
                "portion": "Regular",
                "quantity": 1,
            },
        )
        self.assertEqual(res_ktn.status_code, 403)

        # Student creates booking, retrieves token, and cancels
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "STU-2026-0418", "password": "password123", "portal_state": "user"},
        )
        res_create = self.client.post(
            "/api/v1/bookings",
            json={
                "menu_id": str(MENU_ID),
                "meal_item_id": str(ITEM_ID),
                "pickup_slot_id": str(SLOT_ID),
                "portion": "Regular",
                "quantity": 1,
            },
        )
        self.assertEqual(res_create.status_code, 201)
        self.assertEqual(res_create.json()["token_code"], "FWR-LCH-4829")
        self.assertTrue(res_create.json()["can_cancel"])

        res_tok = self.client.get(f"/api/v1/bookings/{BOOKING_ID}/token")
        self.assertEqual(res_tok.status_code, 200)
        self.assertEqual(res_tok.json()["token_status"], "active")

        res_cancel = self.client.patch(f"/api/v1/bookings/{BOOKING_ID}/cancel")
        self.assertEqual(res_cancel.status_code, 200)
        self.assertEqual(res_cancel.json()["status"], "cancelled")

        # Ownership check: another user's booking returns 403
        mock_detail.return_value = {**booking_row, "user_id": OTHER_USER_ID}
        res_other = self.client.get(f"/api/v1/bookings/{BOOKING_ID}/token")
        self.assertEqual(res_other.status_code, 403)

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("api.routes.bookings.assign_rack")
    def test_rack_assignment_requires_staff_role(
        self,
        mock_assign,
        _mock_id,
        _mock_ident,
    ):
        mock_assign.return_value = {
            "id": BOOKING_ID,
            "user_id": STUDENT_ID,
            "menu_id": MENU_ID,
            "menu_title": "Midday Harvest Lunch",
            "meal_type": "lunch",
            "menu_date": date.today(),
            "meal_item_id": ITEM_ID,
            "item_name": "Garden Grain Thali",
            "artwork": "thali",
            "portion": "Regular",
            "quantity": 1,
            "total_price": 75.0,
            "choice_notes": "",
            "status": "ready",
            "token_code": "FWR-LCH-4829",
            "issued_at": datetime.now(timezone.utc),
            "redeemed_at": None,
            "pickup_slot_id": SLOT_ID,
            "pickup_slot_label": "12:30 – 12:45 PM",
            "counter": "Counter A",
            "rack_slot": "Rack B - Shelf 3",
            "queue_position": 1,
            "cutoff_at": datetime.now(timezone.utc) + timedelta(hours=1),
            "can_cancel": False,
            "created_at": datetime.now(timezone.utc),
        }

        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "STU-2026-0418", "password": "password123", "portal_state": "user"},
        )
        student_result = self.client.patch(
            f"/api/v1/bookings/{BOOKING_ID}/rack",
            json={"rack_slot": "Rack B - Shelf 3"},
        )
        self.assertEqual(student_result.status_code, 403)

        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "KTN-CHEF-04", "password": "password123", "portal_state": "kitchen"},
        )
        staff_result = self.client.patch(
            f"/api/v1/bookings/{BOOKING_ID}/rack",
            json={"rack_slot": "Rack B - Shelf 3"},
            headers={"X-Portal": "staff"},
        )
        self.assertEqual(staff_result.status_code, 200)
        self.assertEqual(staff_result.json()["rack_slot"], "Rack B - Shelf 3")
        self.assertEqual(staff_result.json()["status"], "ready")

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("api.routes.bookings.verify_qr")
    def test_qr_verification_payload_and_duplicate_result(
        self,
        mock_verify,
        _mock_id,
        _mock_ident,
    ):
        now = datetime.now(timezone.utc)
        mock_verify.return_value = {
            "booking_id": BOOKING_ID,
            "token_code": "FWR-LCH-4829",
            "student_name": "Emma Clarke",
            "institutional_id": "STU-2026-0418",
            "role": "student",
            "item_name": "Garden Grain Thali",
            "portion": "Regular",
            "quantity": 1,
            "choice_notes": "No onions",
            "counter": "Counter A",
            "rack_slot": "Rack B - Shelf 3",
            "redeemed_at": now,
        }

        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "CNT-POS-01", "password": "password123", "portal_state": "counter"},
        )
        result = self.client.post(
            "/api/v1/bookings/verify-qr",
            json={"qr_payload": "VERDANT:FWR-LCH-4829:" + str(BOOKING_ID)},
        )
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["rack_slot"], "Rack B - Shelf 3")
        mock_verify.assert_called_once_with(
            "VERDANT:FWR-LCH-4829:" + str(BOOKING_ID),
            actor_id=str(COUNTER_ID),
        )

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("services.auth.create_user_record")
    @patch("services.auth.list_users_raw")
    @patch("services.auth.update_user_status_raw")
    def test_user_register_and_admin_user_staff_provisioning(
        self,
        mock_update_status,
        mock_list_users,
        mock_create_user,
        _mock_id,
        _mock_ident,
    ):
        now = datetime.now(timezone.utc)
        new_student = {
            "id": uuid4(),
            "institutional_id": "STU-2026-0999",
            "name": "Alex Rivera",
            "email": "alex.rivera@campus.edu",
            "role": "student",
            "department": "CS",
            "is_active": True,
            "created_at": now,
        }
        mock_create_user.return_value = new_student

        # 1. Public registration succeeds for student and sets auth cookie
        res_reg = self.client.post(
            "/api/v1/auth/register",
            json={
                "institutional_id": "STU-2026-0999",
                "name": "Alex Rivera",
                "email": "alex.rivera@campus.edu",
                "password": "password123",
                "role": "student",
                "department": "CS",
            },
        )
        self.assertEqual(res_reg.status_code, 201)
        self.assertEqual(res_reg.json()["user"]["portal_state"], "user")
        self.assertIn("access_token", res_reg.cookies)

        # 2. Public registration rejects kitchen/admin roles via validation (422)
        res_bad_role = self.client.post(
            "/api/v1/auth/register",
            json={
                "institutional_id": "KTN-NEW-99",
                "name": "Fake Chef",
                "email": "fake@campus.edu",
                "password": "password123",
                "role": "kitchen",
            },
        )
        self.assertEqual(res_bad_role.status_code, 422)

        # 3. Non-admin kitchen staff cannot access /api/v1/admin/users (403)
        # The student session cookie from step 1 still exists; the kitchen portal
        # sends X-Portal: staff so the staff session is used.
        self.client.headers["X-Portal"] = "staff"
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "KTN-CHEF-04", "password": "password123", "portal_state": "kitchen"},
        )
        self.assertEqual(self.client.get("/api/v1/admin/users").status_code, 403)

        # 4. Admin can list, create staff & users, and toggle status
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "ADM-OPS-01", "password": "password123", "portal_state": "admin"},
        )
        new_kitchen_staff = {
            "id": uuid4(),
            "institutional_id": "KTN-CHEF-08",
            "name": "Chef Elena",
            "email": "elena@campus.edu",
            "role": "kitchen",
            "department": "Main Kitchen",
            "is_active": True,
            "created_at": now,
        }
        mock_create_user.return_value = new_kitchen_staff
        mock_list_users.return_value = [new_student, new_kitchen_staff]
        mock_update_status.return_value = {**new_kitchen_staff, "is_active": False}

        res_list = self.client.get("/api/v1/admin/users")
        self.assertEqual(res_list.status_code, 200)
        self.assertEqual(len(res_list.json()), 2)

        res_add = self.client.post(
            "/api/v1/admin/users",
            json={
                "institutional_id": "KTN-CHEF-08",
                "name": "Chef Elena",
                "email": "elena@campus.edu",
                "password": "password123",
                "role": "kitchen",
                "department": "Main Kitchen",
            },
        )
        self.assertEqual(res_add.status_code, 201)
        self.assertEqual(res_add.json()["role"], "kitchen")

        res_status = self.client.patch(
            f"/api/v1/admin/users/{new_kitchen_staff['id']}/status",
            json={"is_active": False},
        )
        self.assertEqual(res_status.status_code, 200)
        self.assertFalse(res_status.json()["is_active"])

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("services.booking.create_cart_bookings_with_tokens")
    def test_pay_at_counter_preorder_rejected_and_online_cart_checkout_succeeds(
        self,
        mock_create_cart,
        _mock_id,
        _mock_ident,
    ):
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "STU-2026-0418", "password": "password123", "portal_state": "user"},
        )

        # Anti-prank: Pay at Counter is disabled for advance pre-orders
        res_pac_single = self.client.post(
            "/api/v1/bookings",
            json={
                "menu_id": str(MENU_ID),
                "meal_item_id": str(ITEM_ID),
                "pickup_slot_id": str(SLOT_ID),
                "portion": "Regular",
                "quantity": 1,
                "payment_mode": "pay_at_counter",
            },
        )
        self.assertEqual(res_pac_single.status_code, 400)
        self.assertIn("disabled", res_pac_single.json()["detail"].lower())

        res_pac_cart = self.client.post(
            "/api/v1/bookings/checkout-cart",
            json={
                "payment_mode": "pay_at_counter",
                "items": [
                    {
                        "menu_id": str(MENU_ID),
                        "meal_item_id": str(ITEM_ID),
                        "pickup_slot_id": str(SLOT_ID),
                        "portion": "Regular",
                        "quantity": 1,
                    }
                ],
            },
        )
        self.assertEqual(res_pac_cart.status_code, 400)
        self.assertIn("disabled", res_pac_cart.json()["detail"].lower())

        # Pre-paid online cart checkout creates multi-item paid orders + QR tokens
        now = datetime.now(timezone.utc)
        mock_create_cart.return_value = [
            {
                "id": BOOKING_ID,
                "user_id": STUDENT_ID,
                "menu_id": MENU_ID,
                "menu_title": "Midday Harvest Lunch",
                "meal_type": "lunch",
                "menu_date": date.today(),
                "meal_item_id": ITEM_ID,
                "item_name": "Garden Grain Thali",
                "artwork": "thali",
                "portion": "Regular",
                "quantity": 2,
                "total_price": 150.0,
                "payment_mode": "online",
                "payment_status": "paid",
                "choice_notes": "",
                "status": "ordered",
                "token_code": "FWR-LCH-9102",
                "issued_at": now,
                "redeemed_at": None,
                "pickup_slot_id": SLOT_ID,
                "pickup_slot_label": "12:30 – 12:45 PM",
                "counter": "Counter A",
                "rack_slot": "Rack A - Shelf 1",
                "queue_position": 2,
                "cutoff_at": now + timedelta(hours=1),
                "can_cancel": True,
                "feedback_submitted": False,
                "created_at": now,
            }
        ]
        res_cart = self.client.post(
            "/api/v1/bookings/checkout-cart",
            json={
                "payment_mode": "online",
                "items": [
                    {
                        "menu_id": str(MENU_ID),
                        "meal_item_id": str(ITEM_ID),
                        "pickup_slot_id": str(SLOT_ID),
                        "portion": "Regular",
                        "quantity": 2,
                    }
                ],
            },
        )
        self.assertEqual(res_cart.status_code, 201)
        data = res_cart.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["payment_mode"], "online")
        self.assertEqual(data[0]["payment_status"], "paid")
        self.assertEqual(data[0]["total_price"], 150.0)
        self.assertEqual(data[0]["token_code"], "FWR-LCH-9102")

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("services.menus.menu_exists_for_date", return_value=False)
    @patch("services.menus.create_menu_from_template")
    @patch("services.menus.get_menu_by_id_raw")
    def test_bulk_schedule_weekly_menus_and_unavailable_item_quota(
        self,
        mock_get_raw,
        mock_create_tmpl,
        _mock_exists,
        _mock_id,
        _mock_ident,
    ):
        self.client.headers["X-Portal"] = "staff"
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "KTN-CHEF-04", "password": "password123", "portal_state": "kitchen"},
        )
        now = datetime.now(timezone.utc)
        mock_create_tmpl.return_value = str(MENU_ID)
        mock_get_raw.return_value = {
            "id": MENU_ID,
            "menu_date": date.today(),
            "meal_type": "lunch",
            "title": "Weekday Harvest",
            "image_url": "",
            "pre_order_open_at": now - timedelta(hours=1),
            "pre_order_close_at": now + timedelta(hours=3),
            "status": "open",
            "items": [
                {
                    "id": ITEM_ID,
                    "menu_id": MENU_ID,
                    "name": "Unavailable Dish",
                    "watermark": "Dish",
                    "subtitle": "",
                    "description": "",
                    "category": "Mains",
                    "artwork": "thali",
                    "image_url": "",
                    "card_bg": "#C9D89D",
                    "portions": ["Regular"],
                    "unit": "plate",
                    "price": 75.0,
                    "counter_price": 90.0,
                    "calories": 400,
                    "dietary_tag": "Veg",
                    "prep_tag": "Fresh",
                    "preorder_quota": 50,
                    "remaining_preorder_quota": 40,
                    "orderable_in_advance": True,
                    "is_available": False,
                    "surplus_discount_pct": 0,
                    "rating": 4.8,
                    "review_count": 10,
                    "waste_saved_pct": 92,
                    "meal_period": "lunch",
                }
            ],
            "pickup_slots": [],
        }

        res_sched = self.client.post(
            "/api/v1/menus/bulk-schedule",
            json={
                "title": "Weekday Harvest",
                "meal_type": "lunch",
                "schedule_mode": "week",
                "start_date": date.today().isoformat(),
                "weekdays": [0, 1, 2, 3, 4, 5, 6],
                "open_time": "07:00 AM",
                "close_time": "11:15 AM",
            },
        )
        self.assertEqual(res_sched.status_code, 201)
        payload = res_sched.json()
        self.assertEqual(payload["created_count"], 7)
        self.assertEqual(payload["menus"][0]["items"][0]["remaining_preorder_quota"], 0)
        self.assertFalse(payload["menus"][0]["items"][0]["is_available"])

    @patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
    @patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
    @patch("api.routes.bookings.verify_qr")
    def test_qr_verify_preview_and_counter_payment_flags(
        self,
        mock_verify,
        _mock_id,
        _mock_ident,
    ):
        self.client.headers["X-Portal"] = "staff"
        self.client.post(
            "/api/v1/auth/login",
            json={"identifier": "CNT-POS-01", "password": "password123", "portal_state": "counter"},
        )
        mock_verify.return_value = {
            "booking_id": BOOKING_ID,
            "token_code": "FWR-LCH-4829",
            "student_name": "Aarav Sharma",
            "institutional_id": "STU-2026-0418",
            "role": "student",
            "item_name": "Garden Grain Thali",
            "portion": "Regular",
            "quantity": 1,
            "total_price": 75.0,
            "payment_mode": "pay_at_counter",
            "payment_status": "pending",
            "pickup_slot_label": "12:30 – 12:45 PM",
            "choice_notes": "",
            "counter": "Counter A",
            "rack_slot": "Rack A - Shelf 1",
            "redeemed_at": None,
        }
        res_preview = self.client.post(
            "/api/v1/bookings/verify-qr",
            json={
                "qr_payload": f"VERDANT:FWR-LCH-4829:{BOOKING_ID}",
                "preview_only": True,
                "confirm_payment": False,
            },
        )
        self.assertEqual(res_preview.status_code, 200)
        self.assertEqual(res_preview.json()["payment_status"], "pending")
        self.assertEqual(res_preview.json()["total_price"], 75.0)
        mock_verify.assert_called_once_with(
            f"VERDANT:FWR-LCH-4829:{BOOKING_ID}",
            actor_id=str(COUNTER_ID),
            preview_only=True,
            confirm_payment=False,
        )


if __name__ == "__main__":
    unittest.main()
