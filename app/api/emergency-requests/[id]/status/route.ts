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

    item.status = parsed.data.status
    item.updatedAt = new Date().toISOString()

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "EMERGENCY_STATUS_UPDATED",
      details: `Updated emergency request ${item.id} status to ${item.status}.`,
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
