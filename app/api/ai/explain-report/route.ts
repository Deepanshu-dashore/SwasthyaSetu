import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { explainMedicalReport } from "@/lib/server/ai"
import {
  appendAuditLog,
  DEMO_USER_ID,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"
import type { AIAnalysis } from "@/lib/types"

const explainReportSchema = z.object({
  recordId: z.string().nullable().optional(),
  title: z.string().min(1).max(160).default("Uploaded Medical Document"),
  confirmedText: z.string().min(10).max(8000),
  language: z.enum(["en", "hi"]).default("en"),
  consentAccepted: z.boolean(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = explainReportSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    if (!parsed.data.consentAccepted) {
      return NextResponse.json(
        {
          error:
            "Explicit patient consent is required before sending medical document text to AI services.",
        },
        { status: 403 }
      )
    }

    const db = readDatabase()
    if (!db.profile.aiConsentGranted) {
      db.profile.aiConsentGranted = true
      db.profile.aiConsentUpdatedAt = new Date().toISOString()
      appendAuditLog(db, {
        actorId: DEMO_USER_ID,
        actorLabel: "Patient (Self)",
        action: "AI_CONSENT_GRANTED",
        details: "Patient explicitly consented to external AI report explanation.",
      })
    }

    const result = await explainMedicalReport({
      title: parsed.data.title,
      confirmedText: parsed.data.confirmedText,
      language: parsed.data.language,
    })

    const analysis: AIAnalysis = {
      id: `ai-${crypto.randomUUID().slice(0, 8)}`,
      recordId: parsed.data.recordId ?? null,
      kind: "REPORT",
      subjectTitle: parsed.data.title,
      language: parsed.data.language,
      summary: result.summary,
      findings: result.findings,
      doctorQuestions: result.doctorQuestions,
      limitations: result.limitations,
      sources: result.sources,
      mode: result.mode,
      createdAt: new Date().toISOString(),
    }

    db.aiAnalyses.unshift(analysis)

    // Privacy check: never store raw medical text inside application audit logs
    appendAuditLog(db, {
      actorId: DEMO_USER_ID,
      actorLabel: "Patient (Self)",
      action: "AI_EXPLANATION_RUN",
      details: `Generated ${parsed.data.language.toUpperCase()} AI report explanation (${result.mode}) for '${parsed.data.title}'.`,
    })

    writeDatabase(db)
    return NextResponse.json({ analysis })
  } catch {
    return NextResponse.json(
      { error: "Failed to explain report" },
      { status: 500 }
    )
  }
}
