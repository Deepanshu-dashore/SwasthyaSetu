import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const createProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  dateOfBirth: z.string().nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  city: z.string().max(120).optional(),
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
    .optional(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createProfileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    db.profile = {
      ...db.profile,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    }

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "PROFILE_UPDATED",
      details: "Created/initialized patient health profile.",
    })

    writeDatabase(db)
    return NextResponse.json({ profile: db.profile }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 })
  }
}
