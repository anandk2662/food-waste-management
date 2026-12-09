/**
 * Token entry helper.
 *
 * Staff type the student's token code by hand today. A future QR scanner only
 * needs to pass the scanned text through `parseTokenInput` (or POST it to
 * /api/v1/kitchen/tokens/verify, which applies the same rule server-side).
 * QR payload format, set by the backend: "VERDANT:<token code>:<booking id>".
 */
const QR_PREFIX = "VERDANT:";

export function parseTokenInput(raw: string): string {
  let value = raw.trim();
  if (value.toUpperCase().startsWith(QR_PREFIX)) {
    value = value.split(":")[1] ?? "";
  }
  return value.trim().toUpperCase();
}
