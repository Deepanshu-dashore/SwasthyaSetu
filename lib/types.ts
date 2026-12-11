export type BloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE"
  | "UNKNOWN"

export type EmergencyStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "FULFILLED"
  | "CLOSED"
  | "CANCELLED"

export type BloodFulfillmentSource = "DONOR" | "ORGANIZATION"

export type RecordCategory =
  | "PRESCRIPTION"
  | "LAB_REPORT"
  | "DISCHARGE_SUMMARY"
  | "OTHER"

export type LanguageCode = "en" | "hi"

export type VerificationLabel = "PATIENT_REPORTED" | "CLINICIAN_VERIFIED"

export interface EmergencyContact {
  id: string
  patientId: string
  name: string
  phone: string
  relationship: string
  isPrimary: boolean
}

export interface AllergyItem {
  id: string
  substance: string
  reaction: string
  severity: "MILD" | "MODERATE" | "SEVERE"
  verification: VerificationLabel
}

export interface ConditionItem {
  id: string
  name: string
  diagnosedYear: string
  status: "ACTIVE" | "MANAGED" | "RESOLVED"
  verification: VerificationLabel
}

export interface MedicationItem {
  id: string
  name: string
  dosage: string
  frequency: string
  prescribedFor: string
  verification: VerificationLabel
}

export interface VitalsPoint {
  date: string
  hemoglobin: number
  fastingGlucose: number
  systolicBp: number
  diastolicBp: number
}

export interface PatientProfile {
  id: string
  userId: string
  email: string
  fullName: string
  dateOfBirth: string | null
  phone: string | null
  city: string
  bloodGroup: BloodGroup
  bloodGroupVerification: VerificationLabel
  importantNotes: string
  aiConsentGranted: boolean
  aiConsentUpdatedAt: string | null
  preferredLanguage: LanguageCode
  isSyntheticDemo: boolean
  contacts: EmergencyContact[]
  allergies: AllergyItem[]
  conditions: ConditionItem[]
  medications: MedicationItem[]
  vitalsHistory: VitalsPoint[]
  createdAt: string
  updatedAt: string
}

export interface MedicalRecord {
  id: string
  patientId: string
  title: string
  category: RecordCategory
  filePath: string
  fileName: string
  mimeType: string
  language: LanguageCode
  recordDate: string
  hospitalOrLab: string
  extractedText: string
  ocrConfirmed: boolean
  signedAccessToken: string
  createdAt: string
}

export interface PassportShareScope {
  showBloodGroup: boolean
  showAllergies: boolean
  showConditions: boolean
  showMedications: boolean
  showEmergencyContacts: boolean
  showImportantNotes: boolean
}

export interface HealthPassport {
  id: string
  patientId: string
  tokenHash: string
  /** Stored only for the active demo patient session so the QR can be rendered; never embedded in public logs. */
  activeDemoToken: string
  verificationPin: string
  expiresAt: string
  revokedAt: string | null
  shareScope: PassportShareScope
  lastAccessedAt: string | null
  accessCount: number
  createdAt: string
}

export interface EmergencyRequest {
  id: string
  patientId: string
  bloodGroup: BloodGroup
  unitsNeeded: number
  urgency: "CRITICAL" | "URGENT" | "STANDARD"
  hospitalName: string
  location: string
  contactPhone: string
  verificationRef: string
  moderationStatus: "VERIFIED" | "PENDING_REVIEW"
  notes: string
  status: EmergencyStatus
  triggerCount?: number
  lastTriggeredAt?: string | null
  receivedFromType?: BloodFulfillmentSource | null
  receivedFromName?: string
  receivedNotes?: string
  fulfilledAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface ReportFinding {
  parameter: string
  value: string
  normalRange: string
  status: "NORMAL" | "HIGH" | "LOW" | "ATTENTION"
  explanation: string
}

export interface AIAnalysis {
  id: string
  recordId: string | null
  kind: "REPORT" | "MEDICINE"
  subjectTitle: string
  language: LanguageCode
  summary: string
  findings: ReportFinding[]
  doctorQuestions: string[]
  limitations: string
  sources: string[]
  mode: "GEMINI_LIVE" | "FALLBACK_DEMO"
  createdAt: string
}

export interface SOSEvent {
  id: string
  patientId: string
  channel: "CALL" | "MESSAGE" | "SOS_BROADCAST"
  recipients: string[]
  locationLabel: string
  latitude: number | null
  longitude: number | null
  mapUrl: string
  pdfIncluded: boolean
  notes: string
  createdAt: string
}

export interface AuditLog {
  id: string
  patientId: string
  actorId: string
  actorLabel: string
  action:
  | "PROFILE_UPDATED"
  | "RECORD_UPLOADED"
  | "RECORD_VIEWED"
  | "AI_CONSENT_GRANTED"
  | "AI_EXPLANATION_RUN"
  | "PASSPORT_GENERATED"
  | "PASSPORT_VERIFIED_ACCESS"
  | "PASSPORT_FAILED_PIN"
  | "PASSPORT_REVOKED"
  | "EMERGENCY_REQUEST_CREATED"
  | "EMERGENCY_TRIGGER_SENT"
  | "EMERGENCY_STATUS_UPDATED"
  | "EMERGENCY_SOS_SENT"
  details: string
  createdAt: string
}

export interface MedicineInfoResult {
  medicineName: string
  genericName: string
  category: string
  language: LanguageCode
  purpose: string
  howToTakeSafely: string
  commonSideEffects: string[]
  warningsAndInteractions: string[]
  questionsForDoctor: string[]
  references: { label: string; url: string }[]
  disclaimer: string
  mode: "GEMINI_LIVE" | "FALLBACK_DEMO"
}

export const BLOOD_GROUP_LABELS: Record<BloodGroup, string> = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
  UNKNOWN: "Unknown",
}
