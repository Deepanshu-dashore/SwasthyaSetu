import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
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
  importantNotes: z.string().max(600).optional(),
  aiConsentGranted: z.boolean().optional(),
  preferredLanguage: z.enum(["en", "hi"]).optional(),
  contacts: z
    .array(
      z.object({
        id: z.string(),
        patientId: z.string(),
        name: z.string().min(1),
        phone: z.string().min(4),
        relationship: z.string().min(1),
        isPrimary: z.boolean(),
      })
    )
    .optional(),
  allergies: z
    .array(
      z.object({
        id: z.string(),
        substance: z.string().min(1),
        reaction: z.string().min(1),
        severity: z.enum(["MILD", "MODERATE", "SEVERE"]),
        verification: z.enum(["PATIENT_REPORTED", "CLINICIAN_VERIFIED"]),
      })
    )
    .optional(),
  conditions: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().min(1),
        diagnosedYear: z.string(),
        status: z.enum(["ACTIVE", "MANAGED", "RESOLVED"]),
        verification: z.enum(["PATIENT_REPORTED", "CLINICIAN_VERIFIED"]),
      })
    )
    .optional(),
  medications: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().min(1),
        dosage: z.string(),
        frequency: z.string(),
        prescribedFor: z.string(),
        verification: z.enum(["PATIENT_REPORTED", "CLINICIAN_VERIFIED"]),
      })
    )
    .optional(),
})

export async function GET() {
  const db = readDatabase()
  return NextResponse.json({ profile: db.profile })
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const parsed = updateProfileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const updates = parsed.data
    const now = new Date().toISOString()

    const consentChanged =
      typeof updates.aiConsentGranted === "boolean" &&
      updates.aiConsentGranted !== db.profile.aiConsentGranted

    db.profile = {
      ...db.profile,
      ...updates,
      aiConsentUpdatedAt: consentChanged ? now : db.profile.aiConsentUpdatedAt,
      updatedAt: now,
    }

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: consentChanged && updates.aiConsentGranted ? "AI_CONSENT_GRANTED" : "PROFILE_UPDATED",
      details: consentChanged
        ? `AI document processing consent updated to ${updates.aiConsentGranted ? "Granted" : "Revoked"}.`
        : "Updated patient profile or medical history.",
    })

    writeDatabase(db)
    return NextResponse.json({ profile: db.profile })
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
  }
}
