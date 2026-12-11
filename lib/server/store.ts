import crypto from "crypto"
import fs from "fs"
import path from "path"
import type {
  AIAnalysis,
  AuditLog,
  EmergencyRequest,
  HealthPassport,
  MedicalRecord,
  PassportShareScope,
  PatientProfile,
  SOSEvent,
} from "@/lib/types"

export const DEMO_USER_ID = "demo-user-001"
export const DEMO_PATIENT_ID = "6b5a90f2-4a2b-4d4a-9f8e-1b2c3d4e5f01"

export interface SwasthyaDatabase {
  profile: PatientProfile
  records: MedicalRecord[]
  passport: HealthPassport | null
  emergencyRequests: EmergencyRequest[]
  sosEvents?: SOSEvent[]
  aiAnalyses: AIAnalysis[]
  auditLogs: AuditLog[]
}

export function hashPassportToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex")
}

export function generateSecureToken(): string {
  return crypto.randomBytes(24).toString("base64url")
}

function createInitialSeed(): SwasthyaDatabase {
  const now = new Date()
  const isoNow = now.toISOString()
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const initialToken = "sws_demo_passport_v1_98a7f6d5c4b3"

  return {
    profile: {
      id: DEMO_PATIENT_ID,
      userId: DEMO_USER_ID,
      email: "demo.patient@swasthyasetu.example",
      fullName: "Aarav Sharma (Demo Patient)",
      dateOfBirth: "1994-08-14",
      phone: "+91 98000 12345",
      city: "Jaipur, Rajasthan",
      bloodGroup: "B_POSITIVE",
      bloodGroupVerification: "PATIENT_REPORTED",
      importantNotes:
        "Carry inhaler for mild seasonal asthma. Prefer notification to primary family contact before procedures.",
      aiConsentGranted: false,
      aiConsentUpdatedAt: null,
      preferredLanguage: "en",
      isSyntheticDemo: true,
      contacts: [
        {
          id: "ec-1",
          patientId: DEMO_PATIENT_ID,
          name: "Priya Sharma",
          phone: "+91 98000 54321",
          relationship: "Spouse",
          isPrimary: true,
        },
        {
          id: "ec-2",
          patientId: DEMO_PATIENT_ID,
          name: "Rajesh Sharma",
          phone: "+91 98000 67890",
          relationship: "Father",
          isPrimary: false,
        },
      ],
      allergies: [
        {
          id: "alg-1",
          substance: "Penicillin",
          reaction: "Hives and facial swelling",
          severity: "SEVERE",
          verification: "PATIENT_REPORTED",
        },
        {
          id: "alg-2",
          substance: "Dust / Pollen",
          reaction: "Mild wheezing",
          severity: "MILD",
          verification: "PATIENT_REPORTED",
        },
      ],
      conditions: [
        {
          id: "cond-1",
          name: "Type 2 Diabetes Mellitus (Early)",
          diagnosedYear: "2023",
          status: "MANAGED",
          verification: "CLINICIAN_VERIFIED",
        },
        {
          id: "cond-2",
          name: "Mild Seasonal Asthma",
          diagnosedYear: "2019",
          status: "MANAGED",
          verification: "PATIENT_REPORTED",
        },
      ],
      medications: [
        {
          id: "med-1",
          name: "Metformin 500 mg",
          dosage: "500 mg",
          frequency: "Once daily after dinner",
          prescribedFor: "Blood glucose management",
          verification: "CLINICIAN_VERIFIED",
        },
        {
          id: "med-2",
          name: "Salbutamol Inhaler (100 mcg)",
          dosage: "2 puffs as needed",
          frequency: "PRN (Rescue)",
          prescribedFor: "Seasonal wheezing",
          verification: "PATIENT_REPORTED",
        },
      ],
      vitalsHistory: [
        { date: "Jul 2026", hemoglobin: 13.8, fastingGlucose: 124, systolicBp: 126, diastolicBp: 82 },
        { date: "Aug 2026", hemoglobin: 14.0, fastingGlucose: 119, systolicBp: 124, diastolicBp: 80 },
        { date: "Sep 2026", hemoglobin: 14.1, fastingGlucose: 116, systolicBp: 122, diastolicBp: 80 },
        { date: "Oct 2026", hemoglobin: 13.9, fastingGlucose: 112, systolicBp: 120, diastolicBp: 78 },
        { date: "Nov 2026", hemoglobin: 14.3, fastingGlucose: 108, systolicBp: 118, diastolicBp: 78 },
        { date: "Dec 2026", hemoglobin: 14.5, fastingGlucose: 105, systolicBp: 118, diastolicBp: 76 },
      ],
      createdAt: "2026-10-01T09:00:00.000Z",
      updatedAt: isoNow,
    },
    records: [
      {
        id: "rec-001",
        patientId: DEMO_PATIENT_ID,
        title: "Complete Blood Count (CBC) & Lipid Panel",
        category: "LAB_REPORT",
        filePath: "private/patients/demo/cbc_dec_2026.pdf",
        fileName: "cbc_lipid_panel_dec_2026.pdf",
        mimeType: "application/pdf",
        language: "en",
        recordDate: "2026-12-01",
        hospitalOrLab: "CityCare Diagnostics (Sample Lab)",
        extractedText: [
          "COMPLETE BLOOD COUNT (CBC) & GLYCEMIC PANEL - SAMPLE SYNTHETIC REPORT",
          "Hemoglobin: 14.5 g/dL (Ref: 13.0 - 17.0 g/dL) - Normal",
          "Total Leukocyte Count (WBC): 6,400 /cumm (Ref: 4,000 - 11,000 /cumm) - Normal",
          "Platelet Count: 2.45 lakhs/cumm (Ref: 1.5 - 4.5 lakhs/cumm) - Normal",
          "Fasting Blood Glucose: 105 mg/dL (Ref: 70 - 99 mg/dL) - Borderline / Slightly High",
          "HbA1c: 6.3% (Ref: < 5.7% Normal, 5.7 - 6.4% Prediabetes)",
          "LDL Cholesterol: 118 mg/dL (Optimal: < 100 mg/dL) - Mildly Elevated",
          "Vitamin D (25-OH): 19 ng/mL (Ref: 30 - 100 ng/mL) - Low",
        ].join("\n"),
        ocrConfirmed: true,
        signedAccessToken: "signed_demo_cbc_001",
        createdAt: "2026-12-01T10:15:00.000Z",
      },
      {
        id: "rec-002",
        patientId: DEMO_PATIENT_ID,
        title: "Outpatient Follow-up Prescription",
        category: "PRESCRIPTION",
        filePath: "private/patients/demo/rx_nov_2026.pdf",
        fileName: "outpatient_rx_nov_2026.pdf",
        mimeType: "application/pdf",
        language: "en",
        recordDate: "2026-11-18",
        hospitalOrLab: "Sawai Man Singh Community Clinic (Demo)",
        extractedText: [
          "OUTPATIENT PRESCRIPTION - SYNTHETIC SAMPLE",
          "Diagnosis: Controlled Glycemia / Vitamin D Insufficiency",
          "1. Tab. Metformin 500 mg — 1 tablet orally once daily after dinner",
          "2. Cholecalciferol (Vitamin D3) 60,000 IU — 1 sachet weekly for 8 weeks",
          "Advice: 30 minutes brisk walking daily, repeat HbA1c in 3 months.",
        ].join("\n"),
        ocrConfirmed: true,
        signedAccessToken: "signed_demo_rx_002",
        createdAt: "2026-11-18T14:30:00.000Z",
      },
      {
        id: "rec-003",
        patientId: DEMO_PATIENT_ID,
        title: "Daycare Observation Discharge Summary",
        category: "DISCHARGE_SUMMARY",
        filePath: "private/patients/demo/discharge_aug_2026.pdf",
        fileName: "daycare_discharge_aug_2026.pdf",
        mimeType: "application/pdf",
        language: "en",
        recordDate: "2026-08-22",
        hospitalOrLab: "Metro General Hospital (Demo)",
        extractedText: [
          "DISCHARGE SUMMARY - SYNTHETIC SAMPLE",
          "Presenting Complaint: Acute seasonal bronchospasm following dust exposure.",
          "Treatment Given: Nebulized Salbutamol, hydration, observation for 6 hours.",
          "Condition at Discharge: Stable, SpO2 99% on room air.",
          "Allergy Alert Noted: Patient reports severe penicillin allergy.",
        ].join("\n"),
        ocrConfirmed: true,
        signedAccessToken: "signed_demo_ds_003",
        createdAt: "2026-08-22T18:45:00.000Z",
      },
    ],
    passport: {
      id: "pass-001",
      patientId: DEMO_PATIENT_ID,
      tokenHash: hashPassportToken(initialToken),
      activeDemoToken: initialToken,
      verificationPin: "4829",
      expiresAt,
      revokedAt: null,
      shareScope: {
        showBloodGroup: true,
        showAllergies: true,
        showConditions: true,
        showMedications: true,
        showEmergencyContacts: true,
        showImportantNotes: true,
      },
      lastAccessedAt: "2026-12-05T11:20:00.000Z",
      accessCount: 1,
      createdAt: "2026-12-01T08:00:00.000Z",
    },
    emergencyRequests: [
      {
        id: "er-001",
        patientId: DEMO_PATIENT_ID,
        bloodGroup: "B_POSITIVE",
        unitsNeeded: 2,
        urgency: "URGENT",
        hospitalName: "SMS Government Medical Center (Sample)",
        location: "JLN Marg, Jaipur, Rajasthan",
        contactPhone: "+91 98000 54321",
        verificationRef: "HOSP-REQ-2026-441",
        moderationStatus: "VERIFIED",
        notes: "Scheduled orthopedic procedure backup requirement (synthetic demo request).",
        status: "IN_PROGRESS",
        triggerCount: 1,
        lastTriggeredAt: "2026-12-05T09:15:00.000Z",
        receivedFromType: null,
        receivedFromName: "",
        receivedNotes: "",
        fulfilledAt: null,
        createdAt: "2026-12-05T09:10:00.000Z",
        updatedAt: "2026-12-05T12:30:00.000Z",
      },
      {
        id: "er-002",
        patientId: DEMO_PATIENT_ID,
        bloodGroup: "O_POSITIVE",
        unitsNeeded: 1,
        urgency: "STANDARD",
        hospitalName: "City General Hospital (Sample)",
        location: "Malviya Nagar, Jaipur",
        contactPhone: "+91 98000 12345",
        verificationRef: "HOSP-REQ-2026-189",
        moderationStatus: "VERIFIED",
        notes: "Family assistance coordination completed (synthetic demo record).",
        status: "FULFILLED",
        triggerCount: 2,
        lastTriggeredAt: "2026-10-14T15:15:00.000Z",
        receivedFromType: "ORGANIZATION",
        receivedFromName: "Red Cross Regional Blood Centre (Sample)",
        receivedNotes: "1 unit received and cross-matched at hospital.",
        fulfilledAt: "2026-10-15T10:00:00.000Z",
        createdAt: "2026-10-14T15:00:00.000Z",
        updatedAt: "2026-10-15T10:00:00.000Z",
      },
    ],
    sosEvents: [],
    aiAnalyses: [
      {
        id: "ai-001",
        recordId: "rec-001",
        kind: "REPORT",
        subjectTitle: "Complete Blood Count (CBC) & Lipid Panel",
        language: "en",
        summary:
          "Your core blood cell counts (hemoglobin, white blood cells, and platelets) are within standard reference ranges. Fasting blood glucose (105 mg/dL) and HbA1c (6.3%) indicate mildly elevated blood sugar consistent with monitored glycemic management, while Vitamin D (19 ng/mL) is below the typical sufficiency range.",
        findings: [
          {
            parameter: "Hemoglobin",
            value: "14.5 g/dL",
            normalRange: "13.0 - 17.0 g/dL",
            status: "NORMAL",
            explanation: "Oxygen-carrying protein in red blood cells is in a healthy range.",
          },
          {
            parameter: "Fasting Glucose",
            value: "105 mg/dL",
            normalRange: "70 - 99 mg/dL",
            status: "HIGH",
            explanation: "Slightly above standard fasting range; review ongoing diet and medication timing with your doctor.",
          },
          {
            parameter: "Vitamin D (25-OH)",
            value: "19 ng/mL",
            normalRange: "30 - 100 ng/mL",
            status: "LOW",
            explanation: "Below typical sufficiency levels; clinicians often evaluate supplementation or safe sunlight exposure.",
          },
          {
            parameter: "Platelet Count",
            value: "2.45 lakhs/cumm",
            normalRange: "1.5 - 4.5 lakhs/cumm",
            status: "NORMAL",
            explanation: "Blood clotting cell count is normal.",
          },
        ],
        doctorQuestions: [
          "Should I adjust my Vitamin D3 dosage after completing the 8-week course?",
          "Is my current HbA1c of 6.3% on target for my treatment plan?",
          "Do I need dietary changes or repeat lipid testing for my LDL of 118 mg/dL?",
        ],
        limitations:
          "Educational summary only. Lab reference ranges vary by laboratory and clinical history. Always confirm interpretations with a qualified physician.",
        sources: [
          "National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK) — A1C & Blood Glucose",
          "MedlinePlus Medical Encyclopedia — Complete Blood Count & Vitamin D",
        ],
        mode: "FALLBACK_DEMO",
        createdAt: "2026-12-01T10:25:00.000Z",
      },
    ],
    auditLogs: [
      {
        id: "aud-001",
        patientId: DEMO_PATIENT_ID,
        actorId: DEMO_USER_ID,
        actorLabel: "Patient (Self)",
        action: "PASSPORT_GENERATED",
        details: "Generated QR Health Passport token (SHA-256 hashed, 7-day expiry).",
        createdAt: "2026-12-01T08:00:00.000Z",
      },
      {
        id: "aud-002",
        patientId: DEMO_PATIENT_ID,
        actorId: DEMO_USER_ID,
        actorLabel: "Patient (Self)",
        action: "RECORD_UPLOADED",
        details: "Confirmed OCR text and saved record 'Complete Blood Count (CBC) & Lipid Panel'.",
        createdAt: "2026-12-01T10:15:00.000Z",
      },
      {
        id: "aud-003",
        patientId: DEMO_PATIENT_ID,
        actorId: "responder-demo-ems",
        actorLabel: "Emergency Responder (PIN Verified)",
        action: "PASSPORT_VERIFIED_ACCESS",
        details: "Accessed limited emergency passport profile after PIN verification.",
        createdAt: "2026-12-05T11:20:00.000Z",
      },
    ],
  }
}

const DB_DIR = path.join(process.cwd(), ".data")
const DB_PATH = path.join(DB_DIR, "swasthyasetu-db.json")

declare global {
  var __swasthyaMemoryDb: SwasthyaDatabase | undefined
}

export function readDatabase(): SwasthyaDatabase {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8")
      const parsed = JSON.parse(raw) as SwasthyaDatabase
      globalThis.__swasthyaMemoryDb = parsed
      return parsed
    }
  } catch {
    // Fall back to in-memory database if filesystem read fails
  }

  if (!globalThis.__swasthyaMemoryDb) {
    globalThis.__swasthyaMemoryDb = createInitialSeed()
    writeDatabase(globalThis.__swasthyaMemoryDb)
  }

  return globalThis.__swasthyaMemoryDb
}

export function writeDatabase(db: SwasthyaDatabase): void {
  globalThis.__swasthyaMemoryDb = db
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true })
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8")
  } catch {
    // In read-only deployment environments, keep in-memory state
  }
}

export function appendAuditLog(
  db: SwasthyaDatabase,
  entry: Omit<AuditLog, "id" | "patientId" | "createdAt">
): AuditLog {
  const log: AuditLog = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    patientId: db.profile.id,
    createdAt: new Date().toISOString(),
    ...entry,
  }
  db.auditLogs.unshift(log)
  if (db.auditLogs.length > 100) {
    db.auditLogs = db.auditLogs.slice(0, 100)
  }
  return log
}

export function updatePassportScope(
  passport: HealthPassport,
  scope: Partial<PassportShareScope>
): HealthPassport {
  return {
    ...passport,
    shareScope: {
      ...passport.shareScope,
      ...scope,
    },
  }
}
