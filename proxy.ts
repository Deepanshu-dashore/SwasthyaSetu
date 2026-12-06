import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const SESSION_COOKIE_NAME = "swasthyasetu_session"

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/records",
  "/history",
  "/my-health",
  "/assistant",
  "/emergency",
  "/appointments",
  "/settings",
]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public QR responder verification must remain accessible without patient login
  if (pathname.startsWith("/passport/verify/")) {
    return NextResponse.next()
  }

  const isProtected =
    pathname === "/passport" ||
    PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )

  if (!isProtected) {
    return NextResponse.next()
  }

  const session = request.cookies.get(SESSION_COOKIE_NAME)?.value
  if (!session) {
    const loginUrl = new URL("/", request.url)
    loginUrl.searchParams.set("next", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/records/:path*",
    "/history/:path*",
    "/my-health/:path*",
    "/passport",
    "/passport/:path*",
    "/assistant/:path*",
    "/emergency/:path*",
    "/appointments/:path*",
    "/settings/:path*",
  ],
}
