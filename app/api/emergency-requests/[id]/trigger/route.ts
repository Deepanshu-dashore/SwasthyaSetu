import { NextResponse } from "next/server"
import { z } from "zod"

import {
  appendAuditLog,
  DEMO_PATIENT_ID,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const triggerSchema = z.object({
  channel: z
    .enum(["WHATSAPP", "SMS", "SHARE", "COPY", "TRIGGER"])
    .default("TRIGGER"),
})

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json().catch(() => ({}))
    const parsed = triggerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid trigger payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const item = db.emergencyRequests.find(
      (r) => r.id === id && r.patientId === DEMO_PATIENT_ID
    )

    if (!item) {
      return NextResponse.json(
        { error: "Blood request trigger not found" },
        { status: 404 }
      )
    }

    const now = new Date().toISOString()
    item.triggerCount = (item.triggerCount ?? 0) + 1
    item.lastTriggeredAt = now
    item.updatedAt = now

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "EMERGENCY_TRIGGER_SENT",
      details: `Dispatched blood request trigger ${item.id} via ${parsed.data.channel} (${item.bloodGroup}, ${item.unitsNeeded} unit(s)).`,
    })

    writeDatabase(db)
    return NextResponse.json({ request: item })
  } catch {
    return NextResponse.json(
      { error: "Failed to dispatch blood request trigger" },
      { status: 500 }
    )
  }
}
