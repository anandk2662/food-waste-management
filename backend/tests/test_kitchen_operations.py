"""Route-level tests for kitchen operations, feedback, menu writes and portal sessions.

Repository calls are mocked, so no database is needed (same approach as
test_auth_menus_bookings.py).
"""

from datetime import date, datetime, timezone
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

BACKEND_APP_DIR = Path(__file__).resolve().parents[1] / "app"
sys.path.insert(0, str(BACKEND_APP_DIR))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from core.tokens import build_qr_payload, parse_token_input  # noqa: E402
from main import app  # noqa: E402
from services.menus import _parse_clock  # noqa: E402
from test_auth_menus_bookings import (  # noqa: E402
    KITCHEN_ID,
    _fake_get_by_id,
    _fake_get_by_identifier,
)

NOW = datetime.now(timezone.utc)
BOOKING_ID = uuid4()
ITEM_ID = uuid4()

TOKEN_ROW = {
    "id": BOOKING_ID,
    "token_code": "FWR-LCH-1234",
    "customer_name": "Emma Clarke",
    "customer_role": "student",
    "institutional_id": "STU-2026-0418",
    "item_name": "Garden Grain Thali",
    "portion": "Regular",
    "quantity": 1,
    "pickup_slot": "12:15 – 12:30 PM",
    "counter": "Counter A",
    "status": "ready",
    "token_status": "active",
    "issued_at": NOW,
    "redeemed_at": None,
    "menu_date": date.today(),
    "meal_type": "lunch",
}

PRODUCTION_ROW = {
    "id": ITEM_ID,
    "menu_id": uuid4(),
    "menu_date": date.today(),
    "meal_period": "lunch",
    "name": "Garden Grain Thali",
    "unit": "plate",
    "price": 95.0,
    "card_bg": "#C9D89D",
    "preorder_half": 1,
    "preorder_regular": 2,
    "preorder_large": 0,
    "planned_qty": 70,
    "actual_prepared_qty": 70,
    "served_preorder": 1,
    "served_counter": 2,
    "wasted_qty": 0,
    "redistributed_qty": 0,
    "remaining_qty": 67,
}


class TokenParsingTests(unittest.TestCase):
    def test_typed_code_and_qr_payload_resolve_to_same_code(self):
        self.assertEqual(parse_token_input("  fwr-lch-1234 "), "FWR-LCH-1234")
        payload = build_qr_payload("FWR-LCH-1234", str(BOOKING_ID))
        self.assertEqual(parse_token_input(payload), "FWR-LCH-1234")

    def test_menu_clock_parsing(self):
        self.assertEqual(_parse_clock("08:00 AM").hour, 8)
        self.assertEqual(_parse_clock("8:30pm").hour, 20)
        self.assertEqual(_parse_clock("20:15").minute, 15)


@patch("services.auth.get_user_by_identifier", side_effect=_fake_get_by_identifier)
@patch("core.dependencies.get_user_by_id", side_effect=_fake_get_by_id)
class KitchenOperationsTests(unittest.TestCase):
    def setUp(self):
        self.pool_open_patch = patch("main.pool.open", return_value=None)
        self.pool_close_patch = patch("main.pool.close", return_value=None)
        self.pool_open_patch.start()
        self.pool_close_patch.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.pool_open_patch.stop()
        self.pool_close_patch.stop()

    def _login(self, identifier: str, portal: str):
        res = self.client.post(
            "/api/v1/auth/login",
            json={"identifier": identifier, "password": "password123", "portal_state": portal},
        )
        self.assertEqual(res.status_code, 200)
        self.client.headers["X-Portal"] = "user" if portal == "user" else "staff"

    def test_student_and_staff_sessions_coexist(self, *_):
        self._login("STU-2026-0418", "user")
        self._login("KTN-CHEF-04", "kitchen")
        self.assertIn("access_token", self.client.cookies)
        self.assertIn("staff_access_token", self.client.cookies)

        me_staff = self.client.get("/api/v1/auth/me", headers={"X-Portal": "staff"})
        me_user = self.client.get("/api/v1/auth/me", headers={"X-Portal": "user"})
        self.assertEqual(me_staff.json()["role"], "kitchen")
        self.assertEqual(me_user.json()["role"], "student")

    @patch("api.routes.kitchen.list_tokens", return_value=[TOKEN_ROW])
    def test_kitchen_tokens_require_staff(self, _tokens, *_):
        self.assertEqual(self.client.get("/api/v1/kitchen/tokens").status_code, 401)
        self._login("STU-2026-0418", "user")
        self.assertEqual(self.client.get("/api/v1/kitchen/tokens").status_code, 403)
        self._login("CNT-POS-01", "counter")
        res = self.client.get("/api/v1/kitchen/tokens")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()[0]["token_code"], "FWR-LCH-1234")

    @patch("api.routes.kitchen.get_token_by_code", return_value=TOKEN_ROW)
    def test_verify_accepts_qr_payload(self, mock_lookup, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post(
            "/api/v1/kitchen/tokens/verify",
            json={"code": build_qr_payload("fwr-lch-1234", str(BOOKING_ID))},
        )
        self.assertEqual(res.status_code, 200)
        mock_lookup.assert_called_once_with("FWR-LCH-1234")

    @patch("api.routes.kitchen.get_token_by_code", return_value=None)
    def test_verify_unknown_token_404(self, _lookup, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post("/api/v1/kitchen/tokens/verify", json={"code": "FWR-XXX-0000"})
        self.assertEqual(res.status_code, 404)

    @patch(
        "api.routes.kitchen.update_token_status",
        return_value={**TOKEN_ROW, "status": "collected", "token_status": "redeemed"},
    )
    def test_redeem_token(self, mock_update, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.patch(
            f"/api/v1/kitchen/tokens/{BOOKING_ID}/status", json={"status": "collected"}
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "collected")
        mock_update.assert_called_once_with(str(BOOKING_ID), "collected", str(KITCHEN_ID))

        bad = self.client.patch(
            f"/api/v1/kitchen/tokens/{BOOKING_ID}/status", json={"status": "cancelled"}
        )
        self.assertEqual(bad.status_code, 422)

    @patch("api.routes.kitchen.upsert_production", return_value=PRODUCTION_ROW)
    def test_production_update_kitchen_only(self, _upsert, *_):
        self._login("CNT-POS-01", "counter")
        body = {"planned_qty": 70, "prepared_qty": 70}
        self.assertEqual(
            self.client.put(f"/api/v1/kitchen/production/{ITEM_ID}", json=body).status_code, 403
        )
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.put(f"/api/v1/kitchen/production/{ITEM_ID}", json=body)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["remaining_qty"], 67)

    @patch(
        "api.routes.operations.create_counter_order",
        return_value={
            "id": uuid4(),
            "order_number": "CNT-801",
            "items": [{"item_id": str(ITEM_ID), "name": "Thali", "quantity": 2, "price": 95.0}],
            "total_amount": 190.0,
            "status": "preparing",
            "created_at": NOW,
            "created_by": "Samir Patel",
        },
    )
    def test_counter_order_create(self, mock_create, *_):
        self._login("CNT-POS-01", "counter")
        res = self.client.post(
            "/api/v1/counter-orders",
            json={"items": [{"meal_item_id": str(ITEM_ID), "quantity": 2}]},
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()["order_number"], "CNT-801")
        self.assertEqual(mock_create.call_args.args[0], [(str(ITEM_ID), 2)])

        empty = self.client.post("/api/v1/counter-orders", json={"items": []})
        self.assertEqual(empty.status_code, 422)

    def test_waste_validates_reason(self, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post(
            "/api/v1/waste",
            json={"meal_item_id": str(ITEM_ID), "quantity": 2, "reason": "eaten-by-cat"},
        )
        self.assertEqual(res.status_code, 422)

    @patch(
        "api.routes.feedback.create_feedback",
        return_value={
            "id": uuid4(),
            "booking_id": BOOKING_ID,
            "item_name": "Garden Grain Thali",
            "user_name": "Emma Clarke",
            "user_role": "student",
            "rating": 4,
            "portion_fit": "Too Large",
            "comment": "Tasty",
            "created_at": NOW,
        },
    )
    def test_feedback_students_only(self, mock_create, *_):
        body = {"booking_id": str(BOOKING_ID), "rating": 4, "portion_fit": "Too Large"}
        self._login("KTN-CHEF-04", "kitchen")
        self.assertEqual(self.client.post("/api/v1/feedback", json=body).status_code, 403)

        self._login("STU-2026-0418", "user")
        res = self.client.post("/api/v1/feedback", json=body)
        self.assertEqual(res.status_code, 201)
        self.assertEqual(mock_create.call_args.kwargs["portion_fit"], "Too Large")

        bad = self.client.post("/api/v1/feedback", json={**body, "rating": 6})
        self.assertEqual(bad.status_code, 422)

    def test_menu_create_rejects_bad_times(self, *_):
        self._login("KTN-CHEF-04", "kitchen")
        body = {"title": "Next Lunch", "meal_type": "lunch", "open_time": "nope", "close_time": "11:00 AM"}
        self.assertEqual(self.client.post("/api/v1/menus", json=body).status_code, 400)

        self._login("CNT-POS-01", "counter")
        body["open_time"] = "08:00 AM"
        self.assertEqual(self.client.post("/api/v1/menus", json=body).status_code, 403)


if __name__ == "__main__":
    unittest.main()
