import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { readDatabase } from "@/lib/server/store"
import { SESSION_COOKIE_NAME } from "../login/route"

export async function GET() {
  const cookieStore = await cookies()
  const session = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const db = readDatabase()

  return NextResponse.json({
    authenticated: Boolean(session),
    user: session
      ? {
          id: db.profile.userId,
          email: db.profile.email,
          fullName: db.profile.fullName,
        }
      : null,
    activeDemoPassportToken: db.passport?.revokedAt
      ? null
      : (db.passport?.activeDemoToken ?? null),
  })
}
