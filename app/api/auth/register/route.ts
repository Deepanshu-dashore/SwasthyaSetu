import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"
import { SESSION_COOKIE_NAME } from "../login/route"

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6),
  bloodGroup: z
    .enum([
      "A_POSITIVE",
      "A_NEGATIVE",
      "B_POSITIVE",
      "B_NEGATIVE",
      "AB_POSITIVE",
      "AB_NEGATIVE",
      "O_POSITIVE",
      "O_NEGATIVE",
      "UNKNOWN",
    ])
    .default("UNKNOWN"),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required registration fields (password min 6 chars)." },
        { status: 400 }
      )
    }

    const db = readDatabase()
    // Never store raw passwords in patient profile tables
    db.profile.fullName = parsed.data.fullName.trim()
    db.profile.email = parsed.data.email.trim()
    db.profile.bloodGroup = parsed.data.bloodGroup
    db.profile.updatedAt = new Date().toISOString()

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Registered)",
      action: "PROFILE_UPDATED",
      details: `Registered/updated SwasthyaSetu account (${db.profile.email}).`,
    })
    writeDatabase(db)

    const response = NextResponse.json(
      {
        authenticated: true,
        profile: db.profile,
      },
      { status: 201 }
    )

    response.cookies.set(SESSION_COOKIE_NAME, DEMO_USER_ID, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 })
  }
}
