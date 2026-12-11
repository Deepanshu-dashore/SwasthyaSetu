import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_PATIENT_ID,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"
import type { EmergencyRequest } from "@/lib/types"

const createEmergencySchema = z.object({
  bloodGroup: z.enum([
    "A_POSITIVE",
    "A_NEGATIVE",
    "B_POSITIVE",
    "B_NEGATIVE",
    "AB_POSITIVE",
    "AB_NEGATIVE",
    "O_POSITIVE",
    "O_NEGATIVE",
    "UNKNOWN",
  ]),
  unitsNeeded: z.number().int().min(1).max(10),
  urgency: z.enum(["CRITICAL", "URGENT", "STANDARD"]),
  hospitalName: z.string().min(2).max(160),
  location: z.string().min(2).max(180),
  contactPhone: z.string().min(6).max(30),
  verificationRef: z.string().min(3).max(80),
  notes: z.string().max(500).default(""),
})

export async function GET() {
  const db = readDatabase()
  const requests = db.emergencyRequests.filter(
    (r) => r.patientId === DEMO_PATIENT_ID
  )
  return NextResponse.json({ requests })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createEmergencySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid emergency request", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const now = new Date().toISOString()
    const hasValidRef = parsed.data.verificationRef.trim().length >= 5

    const created: EmergencyRequest = {
      id: `er-${crypto.randomUUID().slice(0, 8)}`,
      patientId: db.profile.id,
      bloodGroup: parsed.data.bloodGroup,
      unitsNeeded: parsed.data.unitsNeeded,
      urgency: parsed.data.urgency,
      hospitalName: parsed.data.hospitalName,
      location: parsed.data.location,
      contactPhone: parsed.data.contactPhone,
      verificationRef: parsed.data.verificationRef,
      moderationStatus: hasValidRef ? "VERIFIED" : "PENDING_REVIEW",
      notes: parsed.data.notes,
      status: "OPEN",
      triggerCount: 1,
      lastTriggeredAt: now,
      receivedFromType: null,
      receivedFromName: "",
      receivedNotes: "",
      fulfilledAt: null,
      createdAt: now,
      updatedAt: now,
    }

    db.emergencyRequests.unshift(created)

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "EMERGENCY_REQUEST_CREATED",
      details: `Created ${created.urgency} blood request trigger (${created.bloodGroup}, ${created.unitsNeeded} unit(s)) at ${created.hospitalName}.`,
    })

    writeDatabase(db)
    return NextResponse.json({ request: created }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Failed to create emergency request" },
      { status: 500 }
    )
  }
}
