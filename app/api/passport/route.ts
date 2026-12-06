import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_USER_ID,
  generateSecureToken,
  hashPassportToken,
  readDatabase,
  updatePassportScope,
  writeDatabase,
} from "@/lib/server/store"
import type { HealthPassport } from "@/lib/types"

const createPassportSchema = z.object({
  expiryDays: z.number().int().min(1).max(90).default(7),
  verificationPin: z
    .string()
    .regex(/^\d{4}$/, "PIN must be exactly 4 digits")
    .default("4829"),
  shareScope: z
    .object({
      showBloodGroup: z.boolean(),
      showAllergies: z.boolean(),
      showConditions: z.boolean(),
      showMedications: z.boolean(),
      showEmergencyContacts: z.boolean(),
      showImportantNotes: z.boolean(),
    })
    .optional(),
})

const patchScopeSchema = z.object({
  verificationPin: z
    .string()
    .regex(/^\d{4}$/, "PIN must be exactly 4 digits")
    .optional(),
  shareScope: z
    .object({
      showBloodGroup: z.boolean().optional(),
      showAllergies: z.boolean().optional(),
      showConditions: z.boolean().optional(),
      showMedications: z.boolean().optional(),
      showEmergencyContacts: z.boolean().optional(),
      showImportantNotes: z.boolean().optional(),
    })
    .optional(),
})

export async function GET() {
  const db = readDatabase()
  return NextResponse.json({
    passport: db.passport,
    profile: db.profile,
  })
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const parsed = createPassportSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid passport settings", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const rawToken = `sws_${generateSecureToken()}`
    const tokenHash = hashPassportToken(rawToken)
    const now = new Date()
    const expiresAt = new Date(
      now.getTime() + parsed.data.expiryDays * 24 * 60 * 60 * 1000
    ).toISOString()

    const passport: HealthPassport = {
      id: `pass-${crypto.randomUUID().slice(0, 8)}`,
      patientId: db.profile.id,
      tokenHash,
      activeDemoToken: rawToken,
      verificationPin: parsed.data.verificationPin,
      expiresAt,
      revokedAt: null,
      shareScope: parsed.data.shareScope ??
        db.passport?.shareScope ?? {
          showBloodGroup: true,
          showAllergies: true,
          showConditions: true,
          showMedications: true,
          showEmergencyContacts: true,
          showImportantNotes: true,
        },
      lastAccessedAt: null,
      accessCount: 0,
      createdAt: now.toISOString(),
    }

    db.passport = passport

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "PASSPORT_GENERATED",
      details: `Generated new QR Health Passport token (SHA-256 hashed, ${parsed.data.expiryDays}-day expiry).`,
    })

    writeDatabase(db)
    return NextResponse.json({ passport }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Failed to generate health passport" },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const parsed = patchScopeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    if (!db.passport) {
      return NextResponse.json(
        { error: "No active passport found" },
        { status: 404 }
      )
    }

    if (parsed.data.shareScope) {
      db.passport = updatePassportScope(db.passport, parsed.data.shareScope)
    }
    if (parsed.data.verificationPin) {
      db.passport.verificationPin = parsed.data.verificationPin
    }

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "PROFILE_UPDATED",
      details: "Updated Health Passport sharing scope or verification PIN.",
    })

    writeDatabase(db)
    return NextResponse.json({ passport: db.passport })
  } catch {
    return NextResponse.json(
      { error: "Failed to update passport settings" },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  const db = readDatabase()
  if (!db.passport) {
    return NextResponse.json({ error: "No passport found" }, { status: 404 })
  }

  db.passport.revokedAt = new Date().toISOString()
  appendAuditLog(db, {
    actorId: DEMO_USER_ID,
    actorLabel: "Patient (Self)",
    action: "PASSPORT_REVOKED",
    details: "Revoked active QR Health Passport access token immediately.",
  })

  writeDatabase(db)
  return NextResponse.json({ passport: db.passport })
}
