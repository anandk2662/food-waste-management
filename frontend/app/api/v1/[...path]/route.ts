import { NextRequest, NextResponse } from "next/server";

const BACKEND_ORIGIN = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://food-waste-management-npc6.onrender.com"
).replace(/\/+$/, "");

function rewriteCookieForFirstParty(
  rawCookie: string,
  isHttps: boolean
): string {
  const parts = rawCookie
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return rawCookie;

  const [nameValue, ...attrs] = parts;
  const filtered: string[] = [nameValue];
  let hasSameSite = false;
  let hasPath = false;

  for (const attr of attrs) {
    const lower = attr.toLowerCase();
    // Always bind cookie to the frontend host (first-party), never backend domain.
    if (lower.startsWith("domain=")) continue;
    if (lower === "secure") {
      if (isHttps) filtered.push("Secure");
      continue;
    }
    if (lower.startsWith("samesite=")) {
      hasSameSite = true;
      filtered.push("SameSite=Lax");
      continue;
    }
    if (lower.startsWith("path=")) {
      hasPath = true;
    }
    filtered.push(attr);
  }

  if (!hasPath) filtered.push("Path=/");
  if (!hasSameSite) filtered.push("SameSite=Lax");
  if (isHttps && !filtered.some((a) => a.toLowerCase() === "secure")) {
    filtered.push("Secure");
  }
  return filtered.join("; ");
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetUrl = new URL(
    `${BACKEND_ORIGIN}/api/v1/${path.join("/")}${req.nextUrl.search}`
  );

  const forwardHeaders = new Headers();
  const passthroughHeaders = [
    "content-type",
    "accept",
    "cookie",
    "authorization",
    "x-portal",
  ];
  for (const name of passthroughHeaders) {
    const val = req.headers.get(name);
    if (val) forwardHeaders.set(name, val);
  }

  const init: RequestInit = {
    method: req.method,
    headers: forwardHeaders,
    redirect: "manual",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (err) {
    return NextResponse.json(
      {
        detail:
          err instanceof Error
            ? `Unable to reach backend server (${err.message}).`
            : "Unable to reach backend server.",
      },
      { status: 502 }
    );
  }

  const resHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) resHeaders.set("content-type", contentType);

  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  const setCookies =
    typeof upstream.headers.getSetCookie === "function"
      ? upstream.headers.getSetCookie()
      : [];
  for (const cookieStr of setCookies) {
    resHeaders.append(
      "set-cookie",
      rewriteCookieForFirstParty(cookieStr, isHttps)
    );
  }

  const payload = await upstream.arrayBuffer();
  return new NextResponse(payload, {
    status: upstream.status,
    headers: resHeaders,
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}
