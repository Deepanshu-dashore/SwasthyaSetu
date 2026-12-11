import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { explainMedicineInfo } from "@/lib/server/ai"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"
import type { MedicationItem } from "@/lib/types"

const explainMedicineSchema = z.object({
  medicineName: z.string().min(2).max(120),
  language: z.enum(["en", "hi"]).default("en"),
  consentAccepted: z.boolean(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = explainMedicineSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid medicine request", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    if (!parsed.data.consentAccepted) {
      return NextResponse.json(
        {
          error:
            "Explicit consent is required before requesting AI-assisted medicine information.",
        },
        { status: 403 }
      )
    }

    const db = readDatabase()
    const result = await explainMedicineInfo({
      medicineName: parsed.data.medicineName,
      language: parsed.data.language,
    })

    const normalizedName = result.medicineName.trim().toLowerCase()
    const existingMedication = db.profile.medications.find(
      (m) => m.name.trim().toLowerCase() === normalizedName
    )

    let addedToMedications = false
    let medicationItem = existingMedication ?? null

    if (!existingMedication) {
      const doseMatch = result.medicineName.match(
        /\b(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu))\b/i
      )
      const newMedication: MedicationItem = {
        id: `med-${crypto.randomUUID().slice(0, 8)}`,
        name: result.medicineName.trim(),
        dosage: doseMatch ? doseMatch[1] : "As directed",
        frequency: "As prescribed",
        prescribedFor: result.category || "Ongoing care",
        verification: "PATIENT_REPORTED",
      }
      db.profile.medications.unshift(newMedication)
      db.profile.updatedAt = new Date().toISOString()
      addedToMedications = true
      medicationItem = newMedication
    }

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "AI_EXPLANATION_RUN",
      details: `Requested ${parsed.data.language.toUpperCase()} medicine info (${result.mode}) for '${parsed.data.medicineName}'.`,
    })
    writeDatabase(db)

    return NextResponse.json({
      medicine: result,
      addedToMedications,
      medication: medicationItem,
    })
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch medicine information" },
      { status: 500 }
    )
  }
}
