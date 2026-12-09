"""Route-level tests for kitchen operations, feedback, menu writes and portal sessions.

Repository calls are mocked, so no database is needed (same approach as
test_auth_menus_bookings.py).
"""

from datetime import date, datetime, timedelta, timezone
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
    "rack_slot": "Rack A - Shelf 1",
    "user_id": uuid4(),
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

    @patch("services.kitchen.list_tokens", return_value=[TOKEN_ROW])
    def test_kitchen_tokens_require_staff(self, _tokens, *_):
        self.assertEqual(self.client.get("/api/v1/kitchen/tokens").status_code, 401)
        self._login("STU-2026-0418", "user")
        self.assertEqual(self.client.get("/api/v1/kitchen/tokens").status_code, 403)
        self._login("CNT-POS-01", "counter")
        res = self.client.get("/api/v1/kitchen/tokens")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()[0]["token_code"], "FWR-LCH-1234")

    @patch("services.kitchen.get_token_by_code", return_value=TOKEN_ROW)
    def test_verify_accepts_qr_payload(self, mock_lookup, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post(
            "/api/v1/kitchen/tokens/verify",
            json={"code": build_qr_payload("fwr-lch-1234", str(BOOKING_ID))},
        )
        self.assertEqual(res.status_code, 200)
        mock_lookup.assert_called_once_with("FWR-LCH-1234")

        alias_res = self.client.post(
            "/api/v1/tokens/verify",
            json={"code": "fwr-lch-1234"},
        )
        self.assertEqual(alias_res.status_code, 200)

    @patch("services.kitchen.get_token_by_code", return_value=None)
    def test_verify_unknown_token_404(self, _lookup, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post("/api/v1/kitchen/tokens/verify", json={"code": "FWR-XXX-0000"})
        self.assertEqual(res.status_code, 404)

    @patch("services.kitchen.notify_user")
    @patch(
        "services.kitchen.update_token_status",
        return_value={**TOKEN_ROW, "status": "collected", "token_status": "redeemed"},
    )
    def test_redeem_token(self, mock_update, mock_notify, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.patch(
            f"/api/v1/kitchen/tokens/{BOOKING_ID}/status", json={"status": "collected"}
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "collected")
        mock_update.assert_called_once_with(str(BOOKING_ID), "collected", str(KITCHEN_ID))
        mock_notify.assert_called_once()

        bad = self.client.patch(
            f"/api/v1/kitchen/tokens/{BOOKING_ID}/status", json={"status": "cancelled"}
        )
        self.assertEqual(bad.status_code, 422)

    @patch("services.kitchen.notify_user")
    @patch(
        "services.kitchen.update_token_status",
        return_value={**TOKEN_ROW, "status": "no-show", "token_status": "invalidated"},
    )
    def test_attendance_collect_and_no_show_routes(self, mock_update, _notify, *_):
        self._login("CNT-POS-01", "counter")
        res = self.client.post(f"/api/v1/attendance/{BOOKING_ID}/no-show")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "no-show")
        self.assertTrue(mock_update.called)

    @patch("services.kitchen.list_production", return_value=[PRODUCTION_ROW])
    @patch("services.kitchen.upsert_production", return_value=PRODUCTION_ROW)
    def test_production_and_demand_routes_kitchen_only(self, _upsert, _list_prod, *_):
        self._login("CNT-POS-01", "counter")
        demand_res = self.client.get("/api/v1/kitchen/demand")
        self.assertEqual(demand_res.status_code, 200)
        self.assertEqual(demand_res.json()[0]["total_preorders"], 3)

        body = {"planned_qty": 70, "prepared_qty": 70}
        self.assertEqual(
            self.client.put(f"/api/v1/kitchen/production/{ITEM_ID}", json=body).status_code, 403
        )
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.put(f"/api/v1/kitchen/production/{ITEM_ID}", json=body)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["remaining_qty"], 67)

        post_res = self.client.post(
            "/api/v1/kitchen/production",
            json={"meal_item_id": str(ITEM_ID), "planned_qty": 70, "prepared_qty": 70},
        )
        self.assertEqual(post_res.status_code, 200)

    @patch(
        "services.operations.list_counter_orders",
        return_value=[
            {
                "id": uuid4(),
                "order_number": "CNT-801",
                "items": [{"item_id": str(ITEM_ID), "name": "Thali", "quantity": 2, "price": 95.0}],
                "total_amount": 190.0,
                "status": "preparing",
                "created_at": NOW,
                "created_by": "Samir Patel",
            }
        ],
    )
    @patch(
        "services.operations.set_counter_order_status",
        return_value={
            "id": uuid4(),
            "order_number": "CNT-801",
            "items": [{"item_id": str(ITEM_ID), "name": "Thali", "quantity": 2, "price": 95.0}],
            "total_amount": 190.0,
            "status": "collected",
            "created_at": NOW,
            "created_by": "Samir Patel",
        },
    )
    @patch(
        "services.operations.create_counter_order",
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
    def test_counter_order_create_and_collect(self, mock_create, mock_set_status, _list_orders, *_):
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

        order_id = res.json()["id"]
        patch_res = self.client.patch(
            f"/api/v1/counter-orders/{order_id}", json={"status": "ready"}
        )
        self.assertEqual(patch_res.status_code, 200)
        collect_res = self.client.post(f"/api/v1/counter-orders/{order_id}/collect")
        self.assertEqual(collect_res.status_code, 200)
        self.assertEqual(collect_res.json()["status"], "collected")
        self.assertEqual(mock_set_status.call_count, 2)

    def test_waste_validates_reason(self, *_):
        self._login("KTN-CHEF-04", "kitchen")
        res = self.client.post(
            "/api/v1/waste",
            json={"meal_item_id": str(ITEM_ID), "quantity": 2, "reason": "eaten-by-cat"},
        )
        self.assertEqual(res.status_code, 422)

    @patch(
        "services.feedback.create_feedback",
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

    @patch("services.menus.cancel_or_remove_menu", return_value=True)
    @patch("services.menus.update_menu_fields")
    @patch(
        "services.menus.get_menu_detail",
        return_value={
            "id": ITEM_ID,
            "menu_date": date.today(),
            "meal_type": "lunch",
            "title": "Updated Harvest",
            "pre_order_open_at": NOW,
            "pre_order_close_at": NOW + timedelta(hours=3),
            "status": "open",
            "window_status": "open",
            "cutoff_remaining": "03:00:00",
            "items": [],
            "pickup_slots": [],
        },
    )
    @patch(
        "services.menus.get_menu_by_id_raw",
        return_value={
            "id": ITEM_ID,
            "menu_date": date.today(),
            "meal_type": "lunch",
            "title": "Midday Harvest",
            "pre_order_open_at": NOW,
            "pre_order_close_at": NOW + timedelta(hours=3),
            "status": "open",
        },
    )
    def test_menu_patch_and_delete(self, _raw, _detail, _update, _remove, *_):
        self._login("KTN-CHEF-04", "kitchen")
        patch_res = self.client.patch(
            f"/api/v1/menus/{ITEM_ID}",
            json={"title": "Updated Harvest", "status": "open"},
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()["title"], "Updated Harvest")

        del_res = self.client.delete(f"/api/v1/menus/{ITEM_ID}")
        self.assertEqual(del_res.status_code, 200)

    @patch("services.menus.delete_pickup_slot", return_value=True)
    @patch(
        "services.menus.create_pickup_slot",
        return_value={
            "id": uuid4(),
            "menu_id": ITEM_ID,
            "label": "12:15 – 12:30 PM",
            "window_start": NOW,
            "window_end": NOW + timedelta(minutes=15),
            "counter": "Counter A",
            "capacity": 60,
            "booked": 0,
        },
    )
    @patch(
        "services.menus.get_menu_by_id_raw",
        return_value={
            "id": ITEM_ID,
            "menu_date": date.today(),
            "meal_type": "lunch",
            "title": "Midday Harvest",
            "pre_order_open_at": NOW,
            "pre_order_close_at": NOW + timedelta(hours=3),
            "status": "open",
        },
    )
    @patch("services.menus.delete_meal_item", return_value=True)
    @patch(
        "services.menus.update_meal_item",
        return_value={
            "id": ITEM_ID,
            "menu_id": ITEM_ID,
            "name": "Updated Millet Bowl",
            "watermark": "Millet",
            "subtitle": "Hot bowl",
            "description": "",
            "category": "Mains",
            "artwork": "khichdi",
            "card_bg": "#C9D89D",
            "portions": ["Half", "Regular"],
            "unit": "bowl",
            "price": 80.0,
            "counter_price": 95.0,
            "calories": 420,
            "dietary_tag": "Veg",
            "prep_tag": "Eco Pick",
            "preorder_quota": 45,
            "remaining_preorder_quota": 45,
            "orderable_in_advance": True,
            "rating": 4.8,
            "review_count": 0,
            "waste_saved_pct": 94,
            "meal_period": "lunch",
        },
    )
    @patch(
        "services.menus.create_meal_item",
        return_value={
            "id": ITEM_ID,
            "menu_id": ITEM_ID,
            "name": "Millet Bowl",
            "watermark": "Millet",
            "subtitle": "Hot bowl",
            "description": "",
            "category": "Mains",
            "artwork": "khichdi",
            "card_bg": "#C9D89D",
            "portions": ["Half", "Regular", "Large"],
            "unit": "bowl",
            "price": 75.0,
            "counter_price": 90.0,
            "calories": 420,
            "dietary_tag": "Veg",
            "prep_tag": "Eco Pick",
            "preorder_quota": 50,
            "remaining_preorder_quota": 50,
            "orderable_in_advance": True,
            "rating": 4.8,
            "review_count": 0,
            "waste_saved_pct": 94,
            "meal_period": "lunch",
        },
    )
    def test_menu_items_and_slots_crud(
        self, _create_item, _update_item, _del_item, _get_menu, _create_slot, _del_slot, *_
    ):
        self._login("CNT-POS-01", "counter")
        dish_body = {"name": "Millet Bowl", "price": 75.0}
        self.assertEqual(
            self.client.post(f"/api/v1/menus/{ITEM_ID}/items", json=dish_body).status_code, 403
        )

        self._login("KTN-CHEF-04", "kitchen")
        added = self.client.post(f"/api/v1/menus/{ITEM_ID}/items", json=dish_body)
        self.assertEqual(added.status_code, 201)
        self.assertEqual(added.json()["name"], "Millet Bowl")

        edited = self.client.patch(
            f"/api/v1/menus/{ITEM_ID}/items/{ITEM_ID}",
            json={"name": "Updated Millet Bowl", "price": 80.0},
        )
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(edited.json()["name"], "Updated Millet Bowl")

        removed = self.client.delete(f"/api/v1/menus/{ITEM_ID}/items/{ITEM_ID}")
        self.assertEqual(removed.status_code, 200)

        slot_added = self.client.post(
            f"/api/v1/menus/{ITEM_ID}/slots",
            json={"start_time": "12:15 PM", "end_time": "12:30 PM", "capacity": 60},
        )
        self.assertEqual(slot_added.status_code, 201)
        slot_id = slot_added.json()["id"]

        slot_deleted = self.client.delete(f"/api/v1/menus/{ITEM_ID}/slots/{slot_id}")
        self.assertEqual(slot_deleted.status_code, 200)

    @patch(
        "services.analytics.get_summary_raw",
        return_value={
            "total_bookings": 20,
            "collected_bookings": 14,
            "cancelled_bookings": 2,
            "no_show_bookings": 1,
            "active_bookings": 3,
            "total_planned": 50,
            "total_prepared": 45,
            "total_served_preorder": 14,
            "total_served_counter": 5,
            "total_wasted": 3,
            "total_redistributed": 4,
        },
    )
    @patch(
        "services.analytics.get_waste_breakdown_raw",
        return_value={
            "total_wasted": 3,
            "by_reason": [{"reason": "overproduction", "quantity": 3}],
            "by_meal": [{"meal_period": "lunch", "quantity": 3}],
            "by_item": [{"item_name": "Garden Grain Thali", "quantity": 3, "unit": "plate"}],
            "trend": [{"day": "Mon", "date": date.today(), "prepared": 40, "wasted": 3}],
        },
    )
    @patch(
        "services.analytics.get_demand_metrics_raw",
        return_value={
            "preorder_units": 12,
            "counter_units": 4,
            "total_bookings": 10,
            "no_show_count": 1,
        },
    )
    @patch(
        "services.analytics.get_operations_metrics_raw",
        return_value={
            "preordered_units": 12,
            "collected_units": 9,
            "prepared_units": 20,
            "served_units": 16,
            "wasted_units": 2,
            "redistributed_units": 2,
        },
    )
    def test_analytics_endpoints(self, _ops, _dem, _waste, _sum, *_):
        self._login("STU-2026-0418", "user")
        self.assertEqual(self.client.get("/api/v1/analytics/summary").status_code, 403)

        self._login("KTN-CHEF-04", "kitchen")
        summary = self.client.get("/api/v1/analytics/summary")
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(summary.json()["total_wasted"], 3)
        self.assertEqual(summary.json()["total_bookings"], 20)

        waste = self.client.get("/api/v1/analytics/waste")
        self.assertEqual(waste.status_code, 200)
        self.assertEqual(waste.json()["total_wasted"], 3)

        demand = self.client.get("/api/v1/analytics/demand")
        self.assertEqual(demand.status_code, 200)
        self.assertEqual(demand.json()["preorder_share_pct"], 75.0)
        self.assertEqual(demand.json()["no_show_rate_pct"], 10.0)

        ops = self.client.get("/api/v1/analytics/operations")
        self.assertEqual(ops.status_code, 200)
        self.assertEqual(ops.json()["collection_rate_pct"], 75.0)
        self.assertEqual(ops.json()["prepared_vs_served_pct"], 80.0)

    @patch("services.notifications.mark_all_notifications_read_raw", return_value=2)
    @patch(
        "services.notifications.list_notifications_raw",
        return_value=[
            {
                "id": uuid4(),
                "type": "ready",
                "title": "Meal Ready",
                "message": "Rack A - Shelf 1",
                "is_read": False,
                "sent_at": NOW,
            }
        ],
    )
    def test_notifications_endpoints(self, _list, _mark, *_):
        self._login("KTN-CHEF-04", "kitchen")
        self.assertEqual(self.client.get("/api/v1/notifications").status_code, 403)

        self._login("STU-2026-0418", "user")
        listed = self.client.get("/api/v1/notifications")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.json()[0]["title"], "Meal Ready")

        read_res = self.client.patch("/api/v1/notifications/read-all")
        self.assertEqual(read_res.status_code, 200)
        self.assertEqual(read_res.json()["marked_read"], 2)

    @patch(
        "api.routes.media.upload_image_to_cloudinary",
        return_value={
            "url": "https://res.cloudinary.com/demo/image/upload/v1/verdant-canteen/dishes/thali.jpg",
            "public_id": "verdant-canteen/dishes/thali",
            "width": 800,
            "height": 600,
        },
    )
    @patch(
        "api.routes.media.get_cloudinary_status",
        return_value={"configured": True, "cloud_name": "demo"},
    )
    def test_cloudinary_media_upload_and_status(self, _status, _upload, *_):
        self._login("CNT-POS-01", "counter")
        self.assertEqual(self.client.get("/api/v1/media/status").status_code, 403)

        self._login("KTN-CHEF-04", "kitchen")
        status_res = self.client.get("/api/v1/media/status")
        self.assertEqual(status_res.status_code, 200)
        self.assertTrue(status_res.json()["configured"])

        upload_res = self.client.post(
            "/api/v1/media/upload",
            data={"category": "dishes"},
            files={"file": ("thali.jpg", b"fake-jpeg-bytes", "image/jpeg")},
        )
        self.assertEqual(upload_res.status_code, 200)
        self.assertIn("res.cloudinary.com", upload_res.json()["url"])


if __name__ == "__main__":
    unittest.main()
