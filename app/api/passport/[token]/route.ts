import { NextResponse } from "next/server"
import { z } from "zod"
import {
  appendAuditLog,
  hashPassportToken,
  readDatabase,
  writeDatabase,
} from "@/lib/server/store"

const verifyAccessSchema = z.object({
  pin: z.string().optional(),
  responderName: z.string().trim().min(2).max(100),
  responderRole: z.enum([
    "EMS_PARAMEDIC",
    "ER_DOCTOR",
    "CAREGIVER",
    "COORDINATOR",
    "OTHER",
  ]),
  customResponderRole: z.string().trim().max(80).optional(),
  emergencyOverride: z.boolean().default(false),
})

function validateToken(token: string) {
  const db = readDatabase()
  const passport = db.passport
  if (!passport) {
    return { status: "NOT_FOUND" as const, db }
  }

  const incomingHash = hashPassportToken(token)
  if (incomingHash !== passport.tokenHash) {
    return { status: "NOT_FOUND" as const, db }
  }

  if (passport.revokedAt) {
    return { status: "REVOKED" as const, db, passport }
  }

  if (new Date(passport.expiresAt).getTime() <= Date.now()) {
    return { status: "EXPIRED" as const, db, passport }
  }

  return { status: "VALID" as const, db, passport }
}

/**
 * Step 1: Non-sensitive token status check.
 * Does NOT return any medical information prior to verification!
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params
  const result = validateToken(token)

  if (result.status === "NOT_FOUND") {
    return NextResponse.json(
      { valid: false, reason: "INVALID_OR_UNKNOWN_TOKEN" },
      { status: 404 }
    )
  }

  if (result.status === "REVOKED") {
    return NextResponse.json(
      {
        valid: false,
        reason: "TOKEN_REVOKED",
        revokedAt: result.passport.revokedAt,
      },
      { status: 410 }
    )
  }

  if (result.status === "EXPIRED") {
    return NextResponse.json(
      {
        valid: false,
        reason: "TOKEN_EXPIRED",
        expiresAt: result.passport.expiresAt,
      },
      { status: 410 }
    )
  }

  return NextResponse.json({
    valid: true,
    requiresVerification: true,
    expiresAt: result.passport.expiresAt,
    isSyntheticDemo: result.db.profile.isSyntheticDemo,
    demoPinHint: result.passport.verificationPin,
  })
}

/**
 * Step 2: Verification & Audit-logged release of limited emergency fields.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params
    const body = await request.json()
    const parsed = verifyAccessSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid verification details", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const result = validateToken(token)
    if (result.status !== "VALID") {
      return NextResponse.json(
        { error: "Passport token is invalid, expired, or revoked", reason: result.status },
        { status: 403 }
      )
    }

    const { db, passport } = result
    const pinMatches = parsed.data.pin?.trim() === passport.verificationPin
    const roleDisplay =
      parsed.data.responderRole === "OTHER" && parsed.data.customResponderRole
        ? parsed.data.customResponderRole
        : parsed.data.responderRole

    if (!pinMatches && !parsed.data.emergencyOverride) {
      appendAuditLog(db, {
        actorId: `responder-${parsed.data.responderRole.toLowerCase()}`,
        actorLabel: `${parsed.data.responderName} (${roleDisplay})`,
        action: "PASSPORT_FAILED_PIN",
        details: "Failed PIN verification attempt on QR Health Passport.",
      })
      writeDatabase(db)
      return NextResponse.json(
        { error: "Verification PIN did not match. Check PIN or use Emergency Break-Glass Override." },
        { status: 401 }
      )
    }

    passport.lastAccessedAt = new Date().toISOString()
    passport.accessCount += 1

    appendAuditLog(db, {
      actorId: `responder-${parsed.data.responderRole.toLowerCase()}`,
      actorLabel: `${parsed.data.responderName} (${roleDisplay})`,
      action: "PASSPORT_VERIFIED_ACCESS",
      details: pinMatches
        ? "Verified PIN and accessed limited emergency passport fields."
        : "Accessed limited emergency passport fields via logged Emergency Override.",
    })
    writeDatabase(db)

    const { shareScope } = passport
    const { profile } = db

    return NextResponse.json({
      verified: true,
      accessMethod: pinMatches ? "PIN_VERIFIED" : "EMERGENCY_OVERRIDE",
      responderName: parsed.data.responderName,
      responderRole: roleDisplay,
      accessedAt: passport.lastAccessedAt,
      expiresAt: passport.expiresAt,
      disclaimer:
        "Patient-reported and verified flags are shown explicitly. A QR Health Passport is not proof of clinical accuracy—confirm critical allergies and blood group before transfusion or treatment.",
      emergencyProfile: {
        fullName: profile.fullName,
        city: profile.city,
        isSyntheticDemo: profile.isSyntheticDemo,
        bloodGroup: shareScope.showBloodGroup ? profile.bloodGroup : null,
        bloodGroupVerification: shareScope.showBloodGroup
          ? profile.bloodGroupVerification
          : null,
        allergies: shareScope.showAllergies ? profile.allergies : null,
        conditions: shareScope.showConditions ? profile.conditions : null,
        medications: shareScope.showMedications ? profile.medications : null,
        contacts: shareScope.showEmergencyContacts ? profile.contacts : null,
        importantNotes: shareScope.showImportantNotes ? profile.importantNotes : null,
      },
    })
  } catch {
    return NextResponse.json(
      { error: "Verification failed" },
      { status: 500 }
    )
  }
}
