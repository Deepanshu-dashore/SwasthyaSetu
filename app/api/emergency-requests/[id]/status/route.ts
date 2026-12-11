import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  DEMO_PATIENT_ID,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const updateStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "FULFILLED", "CLOSED", "CANCELLED"]),
  receivedFromType: z.enum(["DONOR", "ORGANIZATION"]).nullable().optional(),
  receivedFromName: z.string().max(160).optional(),
  receivedNotes: z.string().max(400).optional(),
})

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const parsed = updateStatusSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const item = db.emergencyRequests.find(
      (r) => r.id === id && r.patientId === DEMO_PATIENT_ID
    )

    if (!item) {
      return NextResponse.json(
        { error: "Emergency request not found" },
        { status: 404 }
      )
    }

    const now = new Date().toISOString()
    item.status = parsed.data.status
    item.updatedAt = now

    if (parsed.data.status === "FULFILLED") {
      item.fulfilledAt = item.fulfilledAt || now
      if (parsed.data.receivedFromType !== undefined) {
        item.receivedFromType = parsed.data.receivedFromType
      }
      if (parsed.data.receivedFromName !== undefined) {
        item.receivedFromName = parsed.data.receivedFromName.trim()
      }
      if (parsed.data.receivedNotes !== undefined) {
        item.receivedNotes = parsed.data.receivedNotes.trim()
      }
    } else if (parsed.data.status === "OPEN" || parsed.data.status === "IN_PROGRESS") {
      item.fulfilledAt = null
    }

    const sourceSummary =
      item.status === "FULFILLED" && item.receivedFromType
        ? ` (received via ${item.receivedFromType}${item.receivedFromName ? `: ${item.receivedFromName}` : ""})`
        : ""

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "EMERGENCY_STATUS_UPDATED",
      details: `Updated blood request ${item.id} status to ${item.status}${sourceSummary}.`,
    })

    writeDatabase(db)
    return NextResponse.json({ request: item })
  } catch {
    return NextResponse.json(
      { error: "Failed to update request status" },
      { status: 500 }
    )
  }
}
