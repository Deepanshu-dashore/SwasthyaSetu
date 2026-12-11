"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import { toast } from "@/components/ui/sonner"
import {
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  Lock,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BLOOD_GROUP_LABELS,
  type AllergyItem,
  type BloodGroup,
  type ConditionItem,
  type EmergencyContact,
  type MedicationItem,
  type VerificationLabel,
} from "@/lib/types"

interface VerifiedEmergencyProfile {
  fullName: string
  city: string
  isSyntheticDemo: boolean
  bloodGroup: BloodGroup | null
  bloodGroupVerification: VerificationLabel | null
  allergies: AllergyItem[] | null
  conditions: ConditionItem[] | null
  medications: MedicationItem[] | null
  contacts: EmergencyContact[] | null
  importantNotes: string | null
}

export default function PassportVerifyPage() {
  const params = useParams<{ token: string }>()
  const token = params?.token || ""

  const [checking, setChecking] = React.useState(true)
  const [tokenMeta, setTokenMeta] = React.useState<{
    valid: boolean
    reason?: string
    expiresAt?: string
    demoPinHint?: string
  } | null>(null)

  const [responderName, setResponderName] = React.useState("")
  const [responderRole, setResponderRole] = React.useState<
    "EMS_PARAMEDIC" | "ER_DOCTOR" | "CAREGIVER" | "COORDINATOR" | "OTHER"
  >("ER_DOCTOR")
  const [customResponderRole, setCustomResponderRole] = React.useState("")
  const [pin, setPin] = React.useState("")
  const [emergencyOverride, setEmergencyOverride] = React.useState(false)
  const [verifying, setVerifying] = React.useState(false)

  const [verifiedData, setVerifiedData] = React.useState<{
    accessMethod: string
    responderName?: string
    responderRole?: string
    accessedAt: string
    disclaimer: string
    emergencyProfile: VerifiedEmergencyProfile
  } | null>(null)

  React.useEffect(() => {
    if (!token) return
    let active = true
    fetch(`/api/passport/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const d = await res.json()
        if (active) setTokenMeta(d)
      })
      .catch(() => {
        if (active) setTokenMeta({ valid: false, reason: "NETWORK_ERROR" })
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [token])

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!responderName.trim() || responderName.trim().length < 2) {
      toast.error("Please enter a custom responder name (at least 2 characters).")
      return
    }
    if (responderRole === "OTHER" && !customResponderRole.trim()) {
      toast.error("Please specify the custom responder role or organization.")
      return
    }
    setVerifying(true)
    try {
      const res = await fetch(`/api/passport/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: pin.trim(),
          responderName: responderName.trim(),
          responderRole,
          customResponderRole:
            responderRole === "OTHER" ? customResponderRole.trim() : undefined,
          emergencyOverride,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Verification failed.")
        return
      }
      setVerifiedData(data)
      toast.success("Emergency access verified and logged to patient Audit Log.")
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] px-4 py-8 text-[#172B4D] dark:bg-background dark:text-foreground">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Image
              src="/swasthyasetu-icon.png"
              alt="SwasthyaSetu"
              width={38}
              height={38}
              priority
              className="size-9 shrink-0 object-contain"
            />
            <div>
              <h1 className="text-base font-bold">SwasthyaSetu Emergency Verification</h1>
              <p className="text-xs text-muted-foreground">
                Controlled QR Health Passport Access Gateway
              </p>
            </div>
          </div>
          <Link
            href="/passport"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1769AA] hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Back to Patient View
          </Link>
        </div>

        {checking ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Validating revocable QR passport token...
          </Card>
        ) : !tokenMeta?.valid ? (
          <Card className="border-destructive/40 bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="size-5" />
                Passport Access Unavailable
              </CardTitle>
              <CardDescription>
                Reason: {tokenMeta?.reason || "INVALID_TOKEN"}. The patient may have rotated or revoked this QR code, or the token has expired.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/passport"
                className="inline-flex h-8 items-center rounded-lg bg-[#1769AA] px-3 text-xs font-medium text-white"
              >
                Return to Health Passport Settings
              </Link>
            </CardContent>
          </Card>
        ) : !verifiedData ? (
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="size-4 text-[#1769AA]" />
                  Step 2: Responder Verification Required
                </CardTitle>
                <Badge className="bg-[#E7F6F5] text-[#0E6F6B] hover:bg-[#E7F6F5]">
                  Valid Token
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Medical information is hidden until verification completes. Every access attempt is recorded in the patient&apos;s security audit log.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="resp-name" className="text-xs">
                        Custom Responder Name / Badge ID{" "}
                        <span className="text-[#D92D20]">*</span>
                      </Label>
                      <button
                        type="button"
                        onClick={() => setResponderName("Dr. Ananya (ER Demo)")}
                        className="text-[11px] font-medium text-[#1769AA] hover:underline"
                      >
                        Use Demo Name
                      </button>
                    </div>
                    <Input
                      id="resp-name"
                      placeholder="Enter custom responder name (e.g., Dr. Mehta / EMS-108)"
                      value={responderName}
                      onChange={(e) => setResponderName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      Responder Role <span className="text-[#D92D20]">*</span>
                    </Label>
                    <Select
                      value={responderRole}
                      onValueChange={(v) => {
                        if (v)
                          setResponderRole(
                            v as
                              | "EMS_PARAMEDIC"
                              | "ER_DOCTOR"
                              | "CAREGIVER"
                              | "COORDINATOR"
                              | "OTHER"
                          )
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ER_DOCTOR">ER Physician</SelectItem>
                        <SelectItem value="EMS_PARAMEDIC">EMS / Paramedic</SelectItem>
                        <SelectItem value="COORDINATOR">Care Coordinator</SelectItem>
                        <SelectItem value="CAREGIVER">Authorized Caregiver</SelectItem>
                        <SelectItem value="OTHER">Custom / Other Role</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {responderRole === "OTHER" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="resp-custom-role" className="text-xs">
                      Custom Responder Role / Organization{" "}
                      <span className="text-[#D92D20]">*</span>
                    </Label>
                    <Input
                      id="resp-custom-role"
                      placeholder="e.g., Blood Bank Coordinator, Police, Volunteer"
                      value={customResponderRole}
                      onChange={(e) => setCustomResponderRole(e.target.value)}
                    />
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="resp-pin" className="text-xs">
                      4-Digit Patient Access PIN <span className="text-[#D92D20]">*</span>
                    </Label>
                    {tokenMeta.demoPinHint ? (
                      <span className="rounded bg-[#EEF5FC] px-2 py-0.5 font-mono text-[11px] text-[#1769AA]">
                        Demo Hint PIN: {tokenMeta.demoPinHint}
                      </span>
                    ) : null}
                  </div>
                  <Input
                    id="resp-pin"
                    maxLength={4}
                    placeholder="Enter 4-digit PIN"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                    className="font-mono"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/30">
                  <Checkbox
                    checked={emergencyOverride}
                    onCheckedChange={(c) => setEmergencyOverride(Boolean(c))}
                  />
                  <span className="leading-snug text-amber-950 dark:text-amber-100">
                    <strong>Break-Glass Emergency Override:</strong> Patient is unconscious/unable to share PIN. Log my identity and release patient-approved emergency summary.
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={verifying}
                  className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                >
                  <KeyRound className="mr-1.5 size-4" />
                  {verifying
                    ? "Verifying..."
                    : "Verify & View Approved Emergency Profile"}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1769AA] px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-medium text-white/80 uppercase">
                  Verified Limited Emergency Profile • {verifiedData.accessMethod}
                </p>
                <h2 className="text-lg font-bold">
                  {verifiedData.emergencyProfile.fullName}
                </h2>
                <p className="text-xs text-white/85">
                  {verifiedData.emergencyProfile.city}
                </p>
                {verifiedData.responderName ? (
                  <p className="mt-1 text-[11px] text-white/90">
                    Accessed by: <span className="font-semibold">{verifiedData.responderName}</span>
                    {verifiedData.responderRole ? ` (${verifiedData.responderRole})` : ""}
                  </p>
                ) : null}
              </div>
              {verifiedData.emergencyProfile.bloodGroup ? (
                <div className="text-right">
                  <Badge className="bg-white text-lg font-bold text-[#1769AA] hover:bg-white">
                    {BLOOD_GROUP_LABELS[verifiedData.emergencyProfile.bloodGroup]}
                  </Badge>
                  <p className="mt-1 text-[10px] text-white/90">
                    {verifiedData.emergencyProfile.bloodGroupVerification ===
                    "CLINICIAN_VERIFIED"
                      ? "Clinician-Verified"
                      : "Patient-Reported"}
                  </p>
                </div>
              ) : null}
            </div>

            <CardContent className="space-y-4 p-5 text-xs">
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50/80 p-3 text-amber-950">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <p>{verifiedData.disclaimer}</p>
              </div>

              {verifiedData.emergencyProfile.allergies ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3">
                  <p className="mb-1 flex items-center gap-1 font-semibold text-rose-900">
                    <AlertTriangle className="size-3.5" />
                    Allergies (Patient-Reported)
                  </p>
                  <ul className="space-y-1 text-rose-950">
                    {verifiedData.emergencyProfile.allergies.map((a) => (
                      <li key={a.id}>
                        <strong>{a.substance}</strong> — {a.reaction} ({a.severity})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {verifiedData.emergencyProfile.conditions ? (
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 font-semibold text-foreground">
                    Existing Conditions
                  </p>
                  <ul className="space-y-1 text-muted-foreground">
                    {verifiedData.emergencyProfile.conditions.map((c) => (
                      <li key={c.id}>
                        {c.name} ({c.status}) —{" "}
                        <span className="font-medium">
                          {c.verification === "CLINICIAN_VERIFIED"
                            ? "Clinician-Verified"
                            : "Patient-Reported"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {verifiedData.emergencyProfile.medications ? (
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 font-semibold text-foreground">
                    Current Medications
                  </p>
                  <ul className="space-y-1 text-muted-foreground">
                    {verifiedData.emergencyProfile.medications.map((m) => (
                      <li key={m.id}>
                        {m.name} — {m.dosage} ({m.frequency})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {verifiedData.emergencyProfile.contacts ? (
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-2 font-semibold text-foreground">
                    Authorized Emergency Contacts
                  </p>
                  <div className="space-y-1.5">
                    {verifiedData.emergencyProfile.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded bg-[#F5F8FC] px-2.5 py-1.5"
                      >
                        <span className="font-medium">
                          {c.name} ({c.relationship})
                        </span>
                        <span className="flex items-center gap-1 font-mono text-[#1769AA]">
                          <Phone className="size-3" />
                          {c.phone}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {verifiedData.emergencyProfile.importantNotes ? (
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 font-semibold text-foreground">
                    Patient-Approved Notes
                  </p>
                  <p className="text-muted-foreground">
                    {verifiedData.emergencyProfile.importantNotes}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
