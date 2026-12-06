import { NextResponse } from "next/server"
import {
  appendAuditLog,
  DEMO_PATIENT_ID,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const db = readDatabase()
  const record = db.records.find((r) => r.id === id)

  if (!record || record.patientId !== DEMO_PATIENT_ID) {
    return NextResponse.json({ error: "Medical record not found" }, { status: 404 })
  }

  appendAuditLog(db, {
    actorId: DEMO_USER_ID,
    actorLabel: "Patient (Self)",
    action: "RECORD_VIEWED",
    details: `Viewed medical record '${record.title}' via short-lived signed access.`,
  })
  writeDatabase(db)

  return NextResponse.json({
    record,
    shortLivedUrlNote: `Simulated private signed URL (expires in 120s): /private-signed/${record.signedAccessToken}`,
  })
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const db = readDatabase()
  const index = db.records.findIndex(
    (r) => r.id === id && r.patientId === DEMO_PATIENT_ID
  )

  if (index === -1) {
    return NextResponse.json({ error: "Medical record not found" }, { status: 404 })
  }

  const [removed] = db.records.splice(index, 1)
  appendAuditLog(db, {
    actorId: DEMO_USER_ID,
    actorLabel: "Patient (Self)",
    action: "RECORD_VIEWED",
    details: `Deleted medical record '${removed.title}'.`,
  })
  writeDatabase(db)

  return NextResponse.json({ deleted: true, id })
}
