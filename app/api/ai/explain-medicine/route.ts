import { NextResponse } from "next/server"
import { z } from "zod"
import { explainMedicineInfo } from "@/lib/server/ai"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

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

    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "AI_EXPLANATION_RUN",
      details: `Requested ${parsed.data.language.toUpperCase()} medicine info (${result.mode}) for '${parsed.data.medicineName}'.`,
    })
    writeDatabase(db)

    return NextResponse.json({ medicine: result })
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch medicine information" },
      { status: 500 }
    )
  }
}
