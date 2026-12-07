"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  AlertTriangle,
  Ban,
  ExternalLink,
  KeyRound,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { QrCodePreview } from "@/components/qr-code-preview"
import { SafetyBanner } from "@/components/safety-banner"
import { useLanguage } from "@/components/language-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  BLOOD_GROUP_LABELS,
  type AuditLog,
  type HealthPassport,
  type PassportShareScope,
  type PatientProfile,
} from "@/lib/types"

export default function HealthPassportPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [passport, setPassport] = React.useState<HealthPassport | null>(null)
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([])
  const [pinInput, setPinInput] = React.useState("4829")
  const [expiryDays, setExpiryDays] = React.useState("7")
  const [origin, setOrigin] = React.useState("")
  const [nowMs, setNowMs] = React.useState(0)
  const [busy, setBusy] = React.useState(false)

  const loadPassportData = React.useCallback(async () => {
    const [passRes, audRes] = await Promise.all([
      fetch("/api/passport"),
      fetch("/api/audit-logs"),
    ])
    setOrigin(window.location.origin)
    setNowMs(Date.now())
    if (passRes.ok) {
      const d = await passRes.json()
      setProfile(d.profile)
      setPassport(d.passport)
      if (d.passport?.verificationPin) {
        setPinInput(d.passport.verificationPin)
      }
    }
    if (audRes.ok) {
      const a = await audRes.json()
      setAuditLogs(
        (a.auditLogs || []).filter((l: AuditLog) =>
          l.action.startsWith("PASSPORT_")
        )
      )
    }
  }, [])

  React.useEffect(() => {
    let active = true
    Promise.all([fetch("/api/passport"), fetch("/api/audit-logs")])
      .then(async ([passRes, audRes]) => {
        if (!active) return
        setOrigin(window.location.origin)
        setNowMs(Date.now())
        if (passRes.ok) {
          const d = await passRes.json()
          setProfile(d.profile)
          setPassport(d.passport)
          if (d.passport?.verificationPin) {
            setPinInput(d.passport.verificationPin)
          }
        }
        if (audRes.ok) {
          const a = await audRes.json()
          setAuditLogs(
            (a.auditLogs || []).filter((l: AuditLog) =>
              l.action.startsWith("PASSPORT_")
            )
          )
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const isRevoked = Boolean(passport?.revokedAt)
  const isExpired = passport
    ? nowMs > 0 && new Date(passport.expiresAt).getTime() <= nowMs
    : true
  const isActive = Boolean(passport && !isRevoked && !isExpired)

  const verifyPath = passport
    ? `/passport/verify/${passport.activeDemoToken}`
    : ""
  const qrPayload = verifyPath ? `${origin}${verifyPath}` : ""

  async function handleGenerateOrRotate() {
    if (!/^\d{4}$/.test(pinInput)) {
      toast.error("Verification PIN must be exactly 4 digits.")
      return
    }
    setBusy(true)
    try {
      const res = await fetch("/api/passport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiryDays: Number(expiryDays),
          verificationPin: pinInput,
          shareScope: passport?.shareScope,
        }),
      })
      if (!res.ok) {
        toast.error("Failed to generate Health Passport token")
        return
      }
      toast.success(
        "Generated new unguessable QR token (SHA-256 hashed in backend)."
      )
      await loadPassportData()
    } finally {
      setBusy(false)
    }
  }

  async function handleRevoke() {
    setBusy(true)
    try {
      const res = await fetch("/api/passport", { method: "DELETE" })
      if (res.ok) {
        toast.warning("Emergency Health Passport QR revoked immediately.")
        await loadPassportData()
      }
    } finally {
      setBusy(false)
    }
  }

  async function toggleScope(key: keyof PassportShareScope, value: boolean) {
    if (!passport) return
    const res = await fetch("/api/passport", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareScope: { [key]: value },
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setPassport(d.passport)
      toast.success("Sharing preference updated.")
    }
  }

  async function updatePinOnly() {
    if (!/^\d{4}$/.test(pinInput)) {
      toast.error("PIN must be 4 digits.")
      return
    }
    const res = await fetch("/api/passport", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationPin: pinInput }),
    })
    if (res.ok) {
      const d = await res.json()
      setPassport(d.passport)
      toast.success("Responder verification PIN updated.")
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.healthPassport}
      pageSubtitle={
        language === "hi"
          ? "आपातकालीन मेडिकल कार्ड और नियंत्रण योग्य QR टोकन—QR में कोई निजी डेटा संग्रहीत नहीं होता।"
          : "Signature Emergency Health Card with revocable QR token, separate responder verification, and audit logging."
      }
      actions={
        isActive ? (
          <Link
            href={verifyPath}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#16A6A1] px-3 text-xs font-medium text-white hover:bg-[#16A6A1]/90"
          >
            <ExternalLink className="size-3.5" />
            {language === "hi"
              ? "उत्तरदाता स्कैन प्रवाह का परीक्षण करें"
              : "Test Responder Scan Flow"}
          </Link>
        ) : null
      }
    >
      <SafetyBanner
        title={
          language === "hi"
            ? "QR सुरक्षा एवं सत्यापन नीति"
            : "QR Token Security & Clinical Accuracy Notice"
        }
        message={
          language === "hi"
            ? "QR कोड में केवल एक अस्थायी, रद्द करने योग्य टोकन URL होता है (कोई मेडिकल डेटा नहीं)। डेटा देखने से पहले 4-अंकीय पिन या लॉग किया गया आपातकालीन सत्यापन आवश्यक है।"
            : "No medical data is stored inside the QR code itself—only an unguessable revocable URL whose SHA-256 hash is stored server-side. Blood group and allergies are labeled Patient-Reported or Clinician-Verified."
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Digital Emergency Health Card + QR */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1769AA] px-4 py-4 text-white sm:px-5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="size-5" />
                <div>
                  <p className="text-xs font-medium tracking-wider text-white/80 uppercase">
                    SwasthyaSetu Emergency Health Card
                  </p>
                  <h2 className="text-lg font-bold">
                    {profile?.fullName || "Aarav Sharma (Demo Patient)"}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-white text-base font-bold text-[#1769AA] hover:bg-white">
                  {profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-white/40 bg-white/10 text-[10px] text-white"
                >
                  {profile?.bloodGroupVerification === "CLINICIAN_VERIFIED"
                    ? t.common.clinicianVerified
                    : t.common.patientReported}
                </Badge>
              </div>
            </div>

            <CardContent className="grid gap-5 p-4 sm:grid-cols-3 sm:p-5">
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-[#F5F8FC] p-4 dark:bg-muted/30">
                <QrCodePreview
                  value={qrPayload}
                  size={156}
                  disabled={!isActive}
                />
                <Badge
                  className={
                    isActive
                      ? "mt-3 bg-[#E7F6F5] text-[#0E6F6B] hover:bg-[#E7F6F5]"
                      : "mt-3 bg-destructive/10 text-destructive"
                  }
                >
                  {isActive
                    ? "Active QR Token"
                    : isRevoked
                      ? "Token Revoked"
                      : "Token Expired"}
                </Badge>
                {passport ? (
                  <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
                    Expires: {new Date(passport.expiresAt).toLocaleDateString()}
                  </p>
                ) : null}
              </div>

              <div className="space-y-3 text-xs sm:col-span-2">
                {passport?.shareScope.showAllergies ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-amber-950 dark:text-amber-200">
                        <AlertTriangle className="size-3.5" />
                        Allergies
                      </span>
                      <span className="text-[10px] text-amber-800 dark:text-amber-300">
                        Patient-Reported
                      </span>
                    </div>
                    <p className="text-amber-950 dark:text-amber-100">
                      {profile?.allergies
                        .map((a) => `${a.substance} (${a.severity})`)
                        .join(" • ") || "None reported"}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs italic text-muted-foreground">
                    Allergies hidden by patient privacy toggle.
                  </p>
                )}

                {passport?.shareScope.showConditions ? (
                  <div>
                    <p className="font-semibold text-foreground">
                      Existing Conditions
                    </p>
                    <p className="text-muted-foreground">
                      {profile?.conditions
                        .map(
                          (c) =>
                            `${c.name} [${
                              c.verification === "CLINICIAN_VERIFIED"
                                ? "Verified"
                                : "Patient-Reported"
                            }]`
                        )
                        .join("; ") || "None listed"}
                    </p>
                  </div>
                ) : null}

                {passport?.shareScope.showMedications ? (
                  <div>
                    <p className="font-semibold text-foreground">
                      Current Medications
                    </p>
                    <p className="text-muted-foreground">
                      {profile?.medications
                        .map((m) => `${m.name} (${m.frequency})`)
                        .join(" • ") || "None listed"}
                    </p>
                  </div>
                ) : null}

                {passport?.shareScope.showEmergencyContacts ? (
                  <div>
                    <p className="font-semibold text-foreground">
                      Authorized Emergency Contacts
                    </p>
                    <div className="mt-1 space-y-1">
                      {profile?.contacts.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-col gap-1 rounded-md bg-[#F5F8FC] px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between dark:bg-muted/30"
                        >
                          <span className="font-medium text-foreground">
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

                {passport?.shareScope.showImportantNotes &&
                profile?.importantNotes ? (
                  <div className="rounded-md border border-border p-2.5">
                    <p className="font-semibold text-foreground">
                      Important Patient Notes
                    </p>
                    <p className="text-muted-foreground">
                      {profile.importantNotes}
                    </p>
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Controls (Sharing Scope, Expiry, PIN, Rotate/Revoke) */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <QrCode className="size-4 text-[#1769AA]" />
                {language === "hi"
                  ? "QR टोकन और सत्यापन नियंत्रण"
                  : "QR Token & Responder Verification"}
              </CardTitle>
              <CardDescription className="text-xs">
                {language === "hi"
                  ? "टोकन की समय-सीमा बदलें, नया QR बनाएं या तुरंत रद्द करें।"
                  : "Rotate unguessable token, set expiry, or revoke access instantly."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pin-input" className="text-xs">
                    Responder PIN (4 digits)
                  </Label>
                  <div className="flex gap-1.5">
                    <Input
                      id="pin-input"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                      className="font-mono"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={updatePinOnly}
                      title="Save PIN"
                    >
                      <KeyRound className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Token Expiry</Label>
                  <Select
                    value={expiryDays}
                    onValueChange={(v) => {
                      if (v) setExpiryDays(v)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">24 Hours</SelectItem>
                      <SelectItem value="7">7 Days</SelectItem>
                      <SelectItem value="30">30 Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={handleGenerateOrRotate}
                  className="bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                >
                  <RefreshCw className="mr-1.5 size-3.5" />
                  {isActive ? "Rotate QR Token" : "Generate New QR"}
                </Button>
                <Button
                  type="button"
                  disabled={busy || !isActive}
                  variant="destructive"
                  onClick={handleRevoke}
                >
                  <Ban className="mr-1.5 size-3.5" />
                  Revoke Access
                </Button>
              </div>

              {passport ? (
                <div className="rounded-lg bg-[#F5F8FC] p-2.5 font-mono text-[11px] text-muted-foreground dark:bg-muted/30">
                  <p className="truncate">
                    Stored Token Hash (SHA-256): {passport.tokenHash.slice(0, 28)}...
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                {language === "hi"
                  ? "रोगी-नियंत्रित साझाकरण अनुमतियां"
                  : "Patient-Controlled Sharing Scope"}
              </CardTitle>
              <CardDescription className="text-xs">
                Choose exactly which fields emergency responders can view after verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["showBloodGroup", "Blood Group"],
                  ["showAllergies", "Allergies & Severity"],
                  ["showConditions", "Existing Conditions"],
                  ["showMedications", "Current Medications"],
                  ["showEmergencyContacts", "Emergency Contacts"],
                  ["showImportantNotes", "Important Patient Notes"],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-foreground">{label}</span>
                  <Switch
                    checked={Boolean(passport?.shareScope[key])}
                    onCheckedChange={(checked) => toggleScope(key, checked)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="border-border bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {language === "hi"
              ? "हेल्थ पासपोर्ट एक्सेस ऑडिट लॉग"
              : "Health Passport Access & Audit Log"}
          </CardTitle>
          <CardDescription className="text-xs">
            Every QR generation, verified responder access, failed PIN attempt, and revocation is recorded.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No passport events yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {log.action}
                      </Badge>
                      <span className="font-semibold text-foreground">
                        {log.actorLabel}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{log.details}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  )
}
