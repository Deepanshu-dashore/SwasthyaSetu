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
import type { MedicalRecord } from "@/lib/types"

const createRecordSchema = z.object({
  title: z.string().min(2).max(150),
  category: z.enum(["PRESCRIPTION", "LAB_REPORT", "DISCHARGE_SUMMARY", "OTHER"]),
  fileName: z.string().min(1).max(180),
  mimeType: z.string().default("application/pdf"),
  language: z.enum(["en", "hi"]).default("en"),
  recordDate: z.string().min(4),
  hospitalOrLab: z.string().max(150).default("Self-Uploaded"),
  extractedText: z.string().min(1).max(10000),
  ocrConfirmed: z.boolean().refine((val) => val === true, {
    message: "User confirmation of extracted OCR text is required.",
  }),
})

export async function GET() {
  const db = readDatabase()
  const records = db.records.filter((r) => r.patientId === DEMO_PATIENT_ID)
  return NextResponse.json({ records })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createRecordSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const db = readDatabase()
    const id = `rec-${crypto.randomUUID().slice(0, 8)}`
    const safeFileName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_")

    const newRecord: MedicalRecord = {
      id,
      patientId: db.profile.id,
      title: parsed.data.title,
      category: parsed.data.category,
      filePath: `private/patients/${db.profile.id}/${id}_${safeFileName}`,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      language: parsed.data.language,
      recordDate: parsed.data.recordDate,
      hospitalOrLab: parsed.data.hospitalOrLab,
      extractedText: parsed.data.extractedText,
      ocrConfirmed: parsed.data.ocrConfirmed,
      signedAccessToken: `signed_${crypto.randomBytes(8).toString("hex")}`,
      createdAt: new Date().toISOString(),
    }

    db.records.unshift(newRecord)

    // Never log raw medical document text in audit logs
    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "RECORD_UPLOADED",
      details: `Uploaded & OCR-confirmed record (${newRecord.category}) titled '${newRecord.title}'.`,
    })

    writeDatabase(db)
    return NextResponse.json({ record: newRecord }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to save medical record" }, { status: 500 })
  }
}
