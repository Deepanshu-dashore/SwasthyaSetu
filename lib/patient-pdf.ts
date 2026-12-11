import { BLOOD_GROUP_LABELS, type PatientProfile } from "@/lib/types"

export interface PatientPdfOptions {
  locationLabel?: string
  latitude?: number | null
  longitude?: number | null
  mapUrl?: string
  passportUrl?: string
  sosNotes?: string
}

/** Normalize text to printable ASCII for standard PDF Type1 Helvetica encoding. */
function toPdfAscii(input: string): string {
  return input
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[\u2022]/g, "*")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function escapePdfString(input: string): string {
  return toPdfAscii(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
}

function wrapText(text: string, maxChars = 78): string[] {
  const clean = toPdfAscii(text)
  if (!clean) return [""]
  const words = clean.split(" ")
  const lines: string[] = []
  let current = ""

  for (const word of words) {
    if (!current) {
      current = word
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

/** Generate a valid PDF 1.4 document containing emergency patient details and location. */
export function buildPatientEmergencyPdf(
  profile: PatientProfile,
  options: PatientPdfOptions = {}
): Uint8Array {
  const ops: string[] = []
  let y = 742

  const drawText = (
    x: number,
    font: "F1" | "F2",
    size: number,
    colorRgb: string,
    text: string
  ) => {
    ops.push(
      `BT /${font} ${size} Tf ${colorRgb} rg 1 0 0 1 ${x} ${y} Tm (${escapePdfString(text)}) Tj ET`
    )
  }

  const drawSectionHeader = (title: string) => {
    y -= 8
    ops.push(`0.86 0.90 0.95 RG 0.8 w 42 ${y + 12} m 570 ${y + 12} l S`)
    drawText(42, "F2", 11, "0.09 0.41 0.67", title)
    y -= 16
  }

  const drawParagraph = (label: string, value: string, highlight = false) => {
    const wrapped = wrapText(`${label}: ${value}`, 82)
    for (const line of wrapped) {
      if (y < 54) break
      drawText(
        48,
        highlight ? "F2" : "F1",
        9.5,
        highlight ? "0.75 0.14 0.11" : "0.12 0.18 0.28",
        line
      )
      y -= 13
    }
  }

  // Top emergency header banner
  ops.push("0.85 0.18 0.13 rg 42 730 528 38 re f")
  ops.push("BT /F2 14 Tf 1 1 1 rg 1 0 0 1 54 745 Tm (SWASTHYASETU - EMERGENCY SOS PATIENT BRIEF) Tj ET")
  y = 708

  drawText(
    42,
    "F1",
    8.5,
    "0.35 0.42 0.52",
    `Generated: ${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC`
  )
  y -= 14

  drawSectionHeader("PATIENT IDENTITY & CRITICAL INFO")
  drawParagraph("Full Name", profile.fullName)
  drawParagraph("Blood Group", BLOOD_GROUP_LABELS[profile.bloodGroup] || "Unknown", true)
  if (profile.dateOfBirth) drawParagraph("Date of Birth", profile.dateOfBirth)
  if (profile.phone) drawParagraph("Patient Phone", profile.phone)
  drawParagraph("City / Home Base", profile.city)

  if (options.sosNotes) {
    drawParagraph("SOS Alert Note", options.sosNotes, true)
  }

  drawSectionHeader("LIVE LOCATION & MAP")
  drawParagraph("Location", options.locationLabel || profile.city)
  if (
    typeof options.latitude === "number" &&
    typeof options.longitude === "number"
  ) {
    drawParagraph(
      "GPS Coordinates",
      `${options.latitude.toFixed(6)}, ${options.longitude.toFixed(6)}`
    )
  }
  if (options.mapUrl) {
    drawParagraph("Google Maps Link", options.mapUrl)
  }

  drawSectionHeader("ALLERGIES & CLINICAL ALERTS")
  if (profile.allergies.length === 0) {
    drawParagraph("Allergies", "None reported")
  } else {
    for (const alg of profile.allergies) {
      drawParagraph(
        `${alg.substance} [${alg.severity}]`,
        `${alg.reaction} (${alg.verification === "CLINICIAN_VERIFIED" ? "Verified" : "Patient-Reported"})`,
        alg.severity === "SEVERE"
      )
    }
  }

  drawSectionHeader("CONDITIONS & ACTIVE MEDICATIONS")
  if (profile.conditions.length === 0) {
    drawParagraph("Conditions", "None listed")
  } else {
    drawParagraph(
      "Conditions",
      profile.conditions.map((c) => `${c.name} (${c.status})`).join("; ")
    )
  }
  if (profile.medications.length === 0) {
    drawParagraph("Medications", "None listed")
  } else {
    drawParagraph(
      "Medications",
      profile.medications
        .map((m) => `${m.name} - ${m.dosage} (${m.frequency})`)
        .join("; ")
    )
  }
  if (profile.importantNotes) {
    drawParagraph("Important Notes", profile.importantNotes)
  }

  drawSectionHeader("EMERGENCY CONTACTS")
  for (const contact of profile.contacts) {
    drawParagraph(
      `${contact.name} (${contact.relationship}${contact.isPrimary ? " - Primary" : ""})`,
      contact.phone
    )
  }

  if (options.passportUrl) {
    drawSectionHeader("EMERGENCY HEALTH PASSPORT")
    drawParagraph("Verification URL", options.passportUrl)
  }

  const streamContent = ops.join("\n")
  const encoder = new TextEncoder()
  const streamByteLen = encoder.encode(streamContent).length

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ]

  let pdf = "%PDF-1.4\n"
  const offsets: number[] = [0]

  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length)
    pdf += obj
  }

  const xrefOffset = encoder.encode(pdf).length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += "0000000000 65535 f \n"
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  return encoder.encode(pdf)
}

export function createPatientPdfFile(
  profile: PatientProfile,
  options: PatientPdfOptions = {}
): File {
  const bytes = buildPatientEmergencyPdf(profile, options)
  const safeName = toPdfAscii(profile.fullName.split(" (")[0] || "Patient")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy.buffer], { type: "application/pdf" })
  return new File([blob], `SwasthyaSetu_SOS_${safeName || "Patient"}.pdf`, {
    type: "application/pdf",
  })
}
