import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const loginSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().optional(),
  demoMode: z.boolean().default(false),
})

export const SESSION_COOKIE_NAME = "swasthyasetu_session"

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      )
    }

    const { email, password, demoMode } = parsed.data
    if (!demoMode) {
      if (!email || !password || password.length < 4) {
        return NextResponse.json(
          { error: "Email and password (min 4 characters) are required." },
          { status: 400 }
        )
      }
    }

    const db = readDatabase()
    if (email && !demoMode) {
      db.profile.email = email
    }

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: demoMode ? "Demo Patient (Quick Sign-In)" : "Patient (Email Sign-In)",
      action: "PROFILE_UPDATED",
      details: demoMode
        ? "Signed into SwasthyaSetu synthetic demo session."
        : `Signed into SwasthyaSetu workspace as ${db.profile.email}.`,
    })
    writeDatabase(db)

    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: db.profile.userId,
        email: db.profile.email,
        fullName: db.profile.fullName,
      },
    })

    response.cookies.set(SESSION_COOKIE_NAME, DEMO_USER_ID, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
