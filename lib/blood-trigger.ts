import {
  BLOOD_GROUP_LABELS,
  type BloodFulfillmentSource,
  type EmergencyRequest,
  type LanguageCode,
} from "@/lib/types"

export function buildBloodTriggerMessage(req: EmergencyRequest): string {
  return [
    `BLOOD REQUEST TRIGGER (${req.urgency} • ${req.moderationStatus})`,
    `SwasthyaSetu Coordination Alert — Verified Request ID: ${req.verificationRef}`,
    `Blood Group Needed: ${BLOOD_GROUP_LABELS[req.bloodGroup]} (${req.unitsNeeded} unit(s))`,
    `Hospital: ${req.hospitalName}`,
    `Location: ${req.location}`,
    `Contact Coordinator: ${req.contactPhone}`,
    req.notes ? `Notes: ${req.notes}` : null,
    `Note: SwasthyaSetu connects & alerts only; please contact the coordinator directly if a donor or blood organization can fulfill.`,
  ]
    .filter(Boolean)
    .join("\n")
}

export function getFulfillmentSourceLabel(
  sourceType: BloodFulfillmentSource | null | undefined,
  language: LanguageCode
): string {
  if (sourceType === "DONOR") {
    return language === "hi" ? "व्यक्तिगत डोनर (Individual Donor)" : "Individual Donor"
  }
  if (sourceType === "ORGANIZATION") {
    return language === "hi"
      ? "संगठन / ब्लड बैंक / NGO"
      : "Organization / Blood Bank / NGO"
  }
  return language === "hi" ? "डोनर या संगठन" : "Donor or Organization"
}
