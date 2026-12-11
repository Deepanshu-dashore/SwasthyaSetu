import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"

import { buildPatientEmergencyPdf } from "@/lib/patient-pdf"
import {
  appendAuditLog,
  DEMO_PATIENT_ID,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"
import type { SOSEvent } from "@/lib/types"

const createSosSchema = z.object({
  channel: z.enum(["CALL", "MESSAGE", "SOS_BROADCAST"]),
  recipients: z.array(z.string().min(1).max(120)).min(1),
  locationLabel: z.string().min(1).max(200),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  mapUrl: z.string().max(400).default(""),
  pdfIncluded: z.boolean().default(false),
  notes: z.string().max(400).default(""),
})

export async function GET(request: Request) {
  const db = readDatabase()
  const url = new URL(request.url)

  if (url.searchParams.get("format") === "pdf") {
    const latParam = url.searchParams.get("lat")
    const lngParam = url.searchParams.get("lng")
    const latitude = latParam !== null && latParam !== "" ? Number(latParam) : null
    const longitude = lngParam !== null && lngParam !== "" ? Number(lngParam) : null
    const locationLabel = url.searchParams.get("location") || db.profile.city
    const mapUrl =
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
        ? `https://maps.google.com/?q=${latitude},${longitude}`
        : `https://maps.google.com/?q=${encodeURIComponent(locationLabel)}`

    const pdfBytes = buildPatientEmergencyPdf(db.profile, {
      locationLabel,
      latitude: Number.isFinite(latitude) ? latitude : null,
      longitude: Number.isFinite(longitude) ? longitude : null,
      mapUrl,
      passportUrl: db.passport
        ? `${url.origin}/passport/verify/${db.passport.activeDemoToken}`
        : undefined,
      sosNotes: url.searchParams.get("notes") || undefined,
    })

    const buffer = Buffer.from(pdfBytes)
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="SwasthyaSetu_SOS_Patient_Details.pdf"',
        "Cache-Control": "no-store",
      },
    })
  }

  const sosEvents = (db.sosEvents ?? []).filter(
    (event) => event.patientId === DEMO_PATIENT_ID
  )

  return NextResponse.json({
    profile: db.profile,
    passport: db.passport,
    sosEvents,
  })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createSosSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid SOS payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const now = new Date().toISOString()

    const event: SOSEvent = {
      id: `sos-${crypto.randomUUID().slice(0, 8)}`,
      patientId: db.profile.id,
      channel: parsed.data.channel,
      recipients: parsed.data.recipients,
      locationLabel: parsed.data.locationLabel,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      mapUrl: parsed.data.mapUrl,
      pdfIncluded: parsed.data.pdfIncluded,
      notes: parsed.data.notes,
      createdAt: now,
    }

    db.sosEvents = [event, ...(db.sosEvents ?? [])].slice(0, 50)

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "EMERGENCY_SOS_SENT",
      details: `Dispatched ${event.channel} SOS to ${event.recipients.length} contact(s) with location (${event.locationLabel})${event.pdfIncluded ? " + PDF brief" : ""}.`,
    })

    writeDatabase(db)
    return NextResponse.json({ event }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Failed to record SOS dispatch" },
      { status: 500 }
    )
  }
}
