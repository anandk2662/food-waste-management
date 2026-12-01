"""Meal token payload helpers.

Students currently show their token code and staff type it in by hand.
A QR code will encode `build_qr_payload(...)`; a scanner just needs to send the
scanned text to the verify endpoint, which runs it through `parse_token_input`.
Both plain codes and QR payloads are accepted, so no other change is needed.
"""

QR_PREFIX = "VERDANT"


def build_qr_payload(token_code: str, booking_id: str) -> str:
    return f"{QR_PREFIX}:{token_code}:{booking_id}"


def parse_token_input(raw: str) -> str:
    """Return the token code from a typed code (`fwr-lch-1234`) or a QR payload."""
    value = raw.strip()
    if value.upper().startswith(f"{QR_PREFIX}:"):
        parts = value.split(":")
        value = parts[1] if len(parts) > 1 else ""
    return value.strip().upper()
