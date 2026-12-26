// In the browser we always hit same-origin /api/v1/* (proxied by Next.js
// to BACKEND_URL / NEXT_PUBLIC_API_URL) so JWT cookies stay first-party.
export const API_BASE_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.BACKEND_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "https://food-waste-management-npc6.onrender.com";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers);
  // Tells the backend to use the student/faculty session cookie.
  headers.set("X-Portal", "user");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      0,
      "Unable to reach the backend server. Please wait a moment and try again."
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const detail =
      payload && typeof payload.detail === "string"
        ? payload.detail
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, detail);
  }

  return payload as T;
}
