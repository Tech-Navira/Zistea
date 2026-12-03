import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side proxy to the shared ZISTEA API.
 *
 * Admin components keep calling same-origin `/api/...`. The proxy forwards the
 * session cookie to the API and forwards Set-Cookie (login/logout) back so the
 * httpOnly session lives on the admin portal's own domain.
 */
const API_URL = (process.env.ZISTEA_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function proxy(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await params;
  const target = `${API_URL}/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  headers.delete("connection");
  headers.delete("accept-encoding");
  // Prevent client-supplied forwarding headers from spoofing upstream rate limits
  headers.delete("x-forwarded-for");
  headers.delete("x-real-ip");

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
    cache: "no-store",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Reservation service is temporarily unavailable." },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  const cacheControl = upstream.headers.get("cache-control");
  if (cacheControl) responseHeaders.set("cache-control", cacheControl);
  upstream.headers.getSetCookie?.().forEach((cookie) => {
    responseHeaders.append("set-cookie", cookie);
  });

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const dynamic = "force-dynamic";
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
