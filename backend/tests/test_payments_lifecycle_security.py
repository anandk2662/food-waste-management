from datetime import datetime, timezone
import hashlib
import hmac
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from fastapi.testclient import TestClient

BACKEND_APP_DIR = Path(__file__).resolve().parents[1] / "app"
sys.path.insert(0, str(BACKEND_APP_DIR))

from core.config import settings  # noqa: E402
from core.rate_limit import _BUCKETS  # noqa: E402
from core.security import create_access_token  # noqa: E402
from main import app  # noqa: E402
from services.order_lifecycle import (  # noqa: E402
    assert_fulfilment_transition,
    assert_payment_transition,
)
from services.razorpay_client import (  # noqa: E402
    verify_payment_signature,
    verify_webhook_signature,
)

STUDENT_ID = uuid4()
OTHER_ID = uuid4()
ADMIN_ID = uuid4()
KITCHEN_ID = uuid4()
BOOKING_ID = uuid4()
PAYMENT_ID = uuid4()
NOW = datetime.now(timezone.utc)


def _user(uid, role="student", portal="user"):
    return {
        "id": uid,
        "institutional_id": f"ID-{str(uid)[:6]}",
        "name": f"Test {role}",
        "email": f"{role}@campus.edu",
        "role": role,
        "department": "Test",
        "is_active": True,
        "portal_state": portal,
    }


def _sign(msg: str, secret: str) -> str:
    return hmac.new(secret.encode("utf-8"), msg.encode("utf-8"), hashlib.sha256).hexdigest()


class PaymentsLifecycleSecurityTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        _BUCKETS.clear()

    def _auth_header(self, uid, role="student", portal="user"):
        token = create_access_token(str(uid), role=role, portal_state=portal)
        return {"Authorization": f"Bearer {token}"}

    # 1. Central order & payment state machine
    def test_order_lifecycle_transition_matrix(self):
        assert_fulfilment_transition("pending_payment", "ordered")
        assert_fulfilment_transition("ordered", "preparing")
        assert_fulfilment_transition("preparing", "ready")
        assert_fulfilment_transition("ready", "collected")
        assert_fulfilment_transition("ready", "no_show")
        assert_fulfilment_transition("ordered", "cancelled")

        # Invalid terminal / illegal transitions
        for src, dst in [
            ("collected", "ready"),
            ("cancelled", "collected"),
            ("no_show", "collected"),
            ("pending_payment", "collected"),
            ("expired", "ordered"),
        ]:
            with self.assertRaises(HTTPException) as ctx:
                assert_fulfilment_transition(src, dst)
            self.assertEqual(ctx.exception.status_code, 400)

    def test_payment_lifecycle_transition_matrix(self):
        assert_payment_transition("pending", "paid")
        assert_payment_transition("pending", "failed")
        assert_payment_transition("paid", "refund_pending")
        assert_payment_transition("refund_pending", "refunded")

        # Captured/paid cannot be overwritten by failed; refunded is terminal
        for src, dst in [
            ("paid", "failed"),
            ("refunded", "paid"),
            ("refunded", "failed"),
        ]:
            with self.assertRaises(HTTPException) as ctx:
                assert_payment_transition(src, dst)
            self.assertEqual(ctx.exception.status_code, 400)

    # 2. Razorpay signature verification
    def test_razorpay_payment_and_webhook_signatures(self):
        secret = "rzp_test_secret_123"
        order_id = "order_Test123"
        pay_id = "pay_Test456"
        good_sig = _sign(f"{order_id}|{pay_id}", secret)

        self.assertTrue(
            verify_payment_signature(
                razorpay_order_id=order_id,
                razorpay_payment_id=pay_id,
                razorpay_signature=good_sig,
                key_secret=secret,
            )
        )
        self.assertFalse(
            verify_payment_signature(
                razorpay_order_id=order_id,
                razorpay_payment_id=pay_id,
                razorpay_signature="bad_signature",
                key_secret=secret,
            )
        )

        body = json.dumps({"event": "payment.captured"}).encode("utf-8")
        wh_sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
        self.assertTrue(
            verify_webhook_signature(raw_body=body, signature_header=wh_sig, webhook_secret=secret)
        )
        self.assertFalse(
            verify_webhook_signature(raw_body=body + b" ", signature_header=wh_sig, webhook_secret=secret)
        )

    # 3. Payment config endpoint (never leaks secrets)
    def test_payment_config_does_not_leak_secrets(self):
        res = self.client.get("/api/v1/payments/config")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertIn("payment_mode", body)
        self.assertNotIn("razorpay_key_secret", body)
        self.assertNotIn("razorpay_webhook_secret", body)

    # 4. Create Razorpay order ownership & missing credentials
    def test_create_order_checks_ownership_and_already_paid(self):
        user_map = {str(STUDENT_ID): _user(STUDENT_ID), str(OTHER_ID): _user(OTHER_ID)}
        booking = {
            "id": BOOKING_ID,
            "user_id": STUDENT_ID,
            "status": "pending_payment",
            "payment_status": "pending",
            "payment_mode": "online",
            "total_price": 80.0,
            "total_amount_paise": 8000,
            "token_code": "FWR-LCH-9001",
        }

        with (
            patch("core.dependencies._get_cached_user", side_effect=lambda uid: user_map.get(uid)),
            patch("services.payments.get_booking_for_payment", return_value=booking),
            patch("services.payments.get_active_payment_for_booking", return_value=None),
        ):
            # Wrong owner -> 403
            r_forbidden = self.client.post(
                "/api/v1/payments/razorpay/create-order",
                headers=self._auth_header(OTHER_ID),
                json={"booking_id": str(BOOKING_ID)},
            )
            self.assertEqual(r_forbidden.status_code, 403)

            # Missing Razorpay keys -> 503 (never fakes a payment)
            with (
                patch.object(settings, "razorpay_key_id", ""),
                patch.object(settings, "razorpay_key_secret", ""),
            ):
                r_unconfigured = self.client.post(
                    "/api/v1/payments/razorpay/create-order",
                    headers=self._auth_header(STUDENT_ID),
                    json={"booking_id": str(BOOKING_ID)},
                )
                self.assertEqual(r_unconfigured.status_code, 503)

            # Success with mocked gateway order
            with (
                patch.object(settings, "razorpay_key_id", "rzp_test_pub"),
                patch.object(settings, "razorpay_key_secret", "rzp_test_sec"),
                patch("services.payments.create_gateway_order", return_value={"id": "order_Rzp001"}),
                patch(
                    "services.payments.create_payment_attempt",
                    return_value={
                        "id": PAYMENT_ID,
                        "booking_id": BOOKING_ID,
                        "razorpay_order_id": "order_Rzp001",
                        "amount_paise": 8000,
                        "currency": "INR",
                        "gateway_mode": "test",
                        "status": "created",
                    },
                ),
            ):
                r_ok = self.client.post(
                    "/api/v1/payments/razorpay/create-order",
                    headers=self._auth_header(STUDENT_ID),
                    json={"booking_id": str(BOOKING_ID)},
                )
                self.assertEqual(r_ok.status_code, 200)
                self.assertEqual(r_ok.json()["amount_paise"], 8000)
                self.assertEqual(r_ok.json()["razorpay_order_id"], "order_Rzp001")

    # 5. Verify endpoint rejects tampered signature & captures valid one
    def test_verify_payment_rejects_bad_sig_and_accepts_good_sig(self):
        user_map = {str(STUDENT_ID): _user(STUDENT_ID)}
        booking = {
            "id": BOOKING_ID,
            "user_id": STUDENT_ID,
            "status": "pending_payment",
            "payment_status": "pending",
            "total_amount_paise": 5000,
            "token_code": "FWR-LCH-5001",
        }
        payment = {
            "id": PAYMENT_ID,
            "booking_id": BOOKING_ID,
            "user_id": STUDENT_ID,
            "provider": "razorpay",
            "razorpay_order_id": "order_Verify1",
            "razorpay_payment_id": None,
            "amount_paise": 5000,
            "currency": "INR",
            "status": "created",
            "gateway_mode": "test",
            "failure_reason": "",
            "captured_at": None,
            "created_at": NOW,
        }
        secret = "verify_secret_abc"
        good_sig = _sign("order_Verify1|pay_Good1", secret)

        with (
            patch.object(settings, "razorpay_key_secret", secret),
            patch("core.dependencies._get_cached_user", side_effect=lambda uid: user_map.get(uid)),
            patch("services.payments.get_booking_for_payment", return_value=booking),
            patch("services.payments.get_active_payment_for_booking", return_value=payment),
            patch("services.payments.mark_payment_failed") as mock_failed,
            patch(
                "services.payments.mark_payment_captured",
                return_value={**payment, "status": "captured", "razorpay_payment_id": "pay_Good1"},
            ),
            patch("services.payments.notify_user"),
        ):
            bad = self.client.post(
                "/api/v1/payments/razorpay/verify",
                headers=self._auth_header(STUDENT_ID),
                json={
                    "booking_id": str(BOOKING_ID),
                    "razorpay_payment_id": "pay_Bad1",
                    "razorpay_signature": "0" * 64,
                },
            )
            self.assertEqual(bad.status_code, 400)
            mock_failed.assert_called_once()

            good = self.client.post(
                "/api/v1/payments/razorpay/verify",
                headers=self._auth_header(STUDENT_ID),
                json={
                    "booking_id": str(BOOKING_ID),
                    "razorpay_payment_id": "pay_Good1",
                    "razorpay_signature": good_sig,
                },
            )
            self.assertEqual(good.status_code, 200)
            self.assertEqual(good.json()["status"], "captured")

    # 6. Webhook raw-body HMAC verification & duplicate idempotency
    def test_webhook_rejects_bad_sig_and_deduplicates(self):
        wh_secret = "whsec_test_999"
        body_dict = {
            "event": "payment.captured",
            "created_at": 1700000000,
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_wh_1",
                        "order_id": "order_wh_1",
                        "amount": 5000,
                    }
                }
            },
        }
        raw = json.dumps(body_dict).encode("utf-8")
        good_sig = hmac.new(wh_secret.encode("utf-8"), raw, hashlib.sha256).hexdigest()

        with (
            patch.object(settings, "razorpay_webhook_secret", wh_secret),
            patch("services.payments.record_webhook_event", side_effect=[True, False]),
            patch(
                "services.payments.mark_payment_captured",
                return_value={
                    "id": PAYMENT_ID,
                    "booking_id": BOOKING_ID,
                    "user_id": STUDENT_ID,
                    "amount_paise": 5000,
                },
            ) as mock_capture,
        ):
            r_bad = self.client.post(
                "/api/v1/payments/razorpay/webhook",
                content=raw,
                headers={"X-Razorpay-Signature": "invalid", "X-Razorpay-Event-Id": "evt_1"},
            )
            self.assertEqual(r_bad.status_code, 400)

            r_first = self.client.post(
                "/api/v1/payments/razorpay/webhook",
                content=raw,
                headers={"X-Razorpay-Signature": good_sig, "X-Razorpay-Event-Id": "evt_1"},
            )
            self.assertEqual(r_first.status_code, 200)
            self.assertEqual(r_first.json()["status"], "processed")
            mock_capture.assert_called_once()

            r_dup = self.client.post(
                "/api/v1/payments/razorpay/webhook",
                content=raw,
                headers={"X-Razorpay-Signature": good_sig, "X-Razorpay-Event-Id": "evt_1"},
            )
            self.assertEqual(r_dup.status_code, 200)
            self.assertEqual(r_dup.json()["status"], "duplicate")
            self.assertEqual(mock_capture.call_count, 1)

    # 7. Security headers & RBAC on revenue / audit logs
    def test_security_headers_and_admin_rbac(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(res.headers.get("x-frame-options"), "DENY")

        user_map = {
            str(KITCHEN_ID): _user(KITCHEN_ID, role="kitchen", portal="kitchen"),
            str(ADMIN_ID): _user(ADMIN_ID, role="admin", portal="admin"),
        }
        with (
            patch("core.dependencies._get_cached_user", side_effect=lambda uid: user_map.get(uid)),
            patch(
                "api.routes.analytics.get_revenue_report_raw",
                return_value={"total_revenue_paise": 15000, "online_paise": 10000, "cash_paise": 5000},
            ),
        ):
            r_kitchen = self.client.get(
                "/api/v1/analytics/revenue",
                headers=self._auth_header(KITCHEN_ID, role="kitchen", portal="kitchen"),
            )
            self.assertEqual(r_kitchen.status_code, 403)

            r_admin = self.client.get(
                "/api/v1/analytics/revenue",
                headers=self._auth_header(ADMIN_ID, role="admin", portal="admin"),
            )
            self.assertEqual(r_admin.status_code, 200)
            self.assertEqual(r_admin.json()["total_revenue_paise"], 15000)

    # 8. Refund RBAC
    def test_refund_admin_only(self):
        user_map = {
            str(STUDENT_ID): _user(STUDENT_ID),
            str(ADMIN_ID): _user(ADMIN_ID, role="admin", portal="admin"),
        }
        with (
            patch("core.dependencies._get_cached_user", side_effect=lambda uid: user_map.get(uid)),
            patch(
                "services.payments.get_payment_by_id",
                return_value={
                    "id": PAYMENT_ID,
                    "booking_id": BOOKING_ID,
                    "razorpay_payment_id": "pay_123",
                    "amount_paise": 5000,
                    "status": "captured",
                },
            ),
            patch("services.payments.get_existing_refund", return_value=None),
            patch(
                "services.payments.create_gateway_refund",
                return_value={"id": "rfnd_1", "status": "processed"},
            ),
            patch(
                "services.payments.insert_refund",
                return_value={
                    "id": uuid4(),
                    "payment_id": PAYMENT_ID,
                    "booking_id": BOOKING_ID,
                    "razorpay_refund_id": "rfnd_1",
                    "amount_paise": 5000,
                    "status": "processed",
                    "reason": "Cancelled",
                    "created_at": NOW,
                },
            ),
            patch("services.payments.record_audit_log"),
        ):
            r_stu = self.client.post(
                "/api/v1/payments/razorpay/refund",
                headers=self._auth_header(STUDENT_ID),
                json={"payment_id": str(PAYMENT_ID), "reason": "Test"},
            )
            self.assertEqual(r_stu.status_code, 403)

            r_adm = self.client.post(
                "/api/v1/payments/razorpay/refund",
                headers=self._auth_header(ADMIN_ID, role="admin", portal="admin"),
                json={"payment_id": str(PAYMENT_ID), "reason": "Owner approved"},
            )
            self.assertEqual(r_adm.status_code, 200)
            self.assertEqual(r_adm.json()["status"], "processed")

    # 9. WebSocket rejects unauthenticated connections
    def test_websocket_requires_auth(self):
        with self.assertRaises(Exception):
            with self.client.websocket_connect("/api/v1/ws/updates") as ws:
                ws.receive_text()
