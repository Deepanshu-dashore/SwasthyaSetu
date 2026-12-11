"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "@/components/ui/sonner"
import {
  Building2,
  Droplets,
  ExternalLink,
  PhoneCall,
  ShieldCheck,
  Siren,
} from "lucide-react"

import { AppShell } from "@/components/app-shell"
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
import { Textarea } from "@/components/ui/textarea"
import { BLOOD_GROUP_LABELS, type BloodGroup } from "@/lib/types"

const SAMPLE_BLOOD_BANKS = [
  {
    name: "SMS Hospital Blood Bank (Sample Entry)",
    city: "Jaipur, Rajasthan",
    phone: "+91 141 251 8388 (Sample)",
    availability: "Sample Directory — Call or check e-RaktKosh for live stock",
  },
  {
    name: "Red Cross Regional Blood Centre (Sample Entry)",
    city: "Jaipur, Rajasthan",
    phone: "+91 141 237 0000 (Sample)",
    availability: "Sample Directory — Verify stock before travel",
  },
]

export default function BloodRequestPage() {
  const router = useRouter()
  const { language, t } = useLanguage()

  const [bloodGroup, setBloodGroup] = React.useState<BloodGroup>("B_POSITIVE")
  const [unitsNeeded, setUnitsNeeded] = React.useState("2")
  const [urgency, setUrgency] = React.useState<"CRITICAL" | "URGENT" | "STANDARD">(
    "URGENT"
  )
  const [hospitalName, setHospitalName] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [contactPhone, setContactPhone] = React.useState("+91 98000 54321")
  const [verificationRef, setVerificationRef] = React.useState("HOSP-REQ-2026-908")
  const [notes, setNotes] = React.useState("")
  const [attestation, setAttestation] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!hospitalName.trim() || !location.trim() || !contactPhone.trim()) {
      toast.error("Please fill hospital name, location, and contact phone.")
      return
    }
    if (!attestation) {
      toast.error(
        "Please complete the anti-abuse verification attestation before submitting."
      )
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/emergency-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bloodGroup,
          unitsNeeded: Number(unitsNeeded),
          urgency,
          hospitalName: hospitalName.trim(),
          location: location.trim(),
          contactPhone: contactPhone.trim(),
          verificationRef: verificationRef.trim(),
          notes: notes.trim(),
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "Could not create request.")
        return
      }
      toast.success("Emergency request created and routed through verification.")
      router.push("/emergency/requests")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.bloodRequest}
      pageSubtitle={
        language === "hi"
          ? "अस्पताल सत्यापन संदर्भ के साथ रक्त सहायता अनुरोध बनाएं।"
          : "Submit a blood request with hospital requisition verification."
      }
    >
      <SafetyBanner
        tone="warning"
        title={
          language === "hi"
            ? "लाइव ब्लड स्टॉक सूचना"
            : "Blood Stock Disclaimer"
        }
        message={
          language === "hi"
            ? "स्वास्थ्यसेतु में लाइव ब्लड स्टॉक नहीं है। लाइव उपलब्धता के लिए e-RaktKosh देखें या 108/112 पर कॉल करें।"
            : "SwasthyaSetu does not hold live blood inventory. Verify live stock via e-RaktKosh below or call 108 / 112."
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Droplets className="size-4 text-[#D92D20]" />
              {language === "hi"
                ? "नया रक्त / आपातकालीन सहायता अनुरोध"
                : "New Blood Assistance Request"}
            </CardTitle>
            <CardDescription className="text-xs">
              Tracked in My Requests.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Required Blood Group <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Select
                    value={bloodGroup}
                    onValueChange={(v) => {
                      if (v) setBloodGroup(v as BloodGroup)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(BLOOD_GROUP_LABELS) as BloodGroup[])
                        .filter((g) => g !== "UNKNOWN")
                        .map((g) => (
                          <SelectItem key={g} value={g}>
                            {BLOOD_GROUP_LABELS[g]}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Units Needed <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Select
                    value={unitsNeeded}
                    onValueChange={(v) => {
                      if (v) setUnitsNeeded(v)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["1", "2", "3", "4", "5"].map((n) => (
                        <SelectItem key={n} value={n}>
                          {n} Unit(s)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Urgency Level <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Select
                    value={urgency}
                    onValueChange={(v) => {
                      if (v)
                        setUrgency(v as "CRITICAL" | "URGENT" | "STANDARD")
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CRITICAL">Critical (Immediate)</SelectItem>
                      <SelectItem value="URGENT">Urgent (Within 24h)</SelectItem>
                      <SelectItem value="STANDARD">Standard / Planned</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="er-hosp" className="text-xs">
                    Hospital Name <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Input
                    id="er-hosp"
                    placeholder="e.g., SMS Medical Center (Sample)"
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="er-loc" className="text-xs">
                    City / Ward Location <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Input
                    id="er-loc"
                    placeholder="e.g., JLN Marg, Jaipur"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="er-phone" className="text-xs">
                    Coordinator / Family Contact Phone{" "}
                    <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Input
                    id="er-phone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="er-ref" className="text-xs">
                    Hospital Slip / Verification Reference ID{" "}
                    <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Input
                    id="er-ref"
                    value={verificationRef}
                    onChange={(e) => setVerificationRef(e.target.value)}
                    placeholder="e.g., HOSP-REQ-2026-908"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="er-notes" className="text-xs">
                  Additional Coordination Notes (Optional)
                </Label>
                <Textarea
                  id="er-notes"
                  rows={3}
                  placeholder="Ward number, blood component (PRBC/Platelets), or coordinator instructions..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-[#F5F8FC] p-3 text-xs dark:bg-muted/30">
                <Checkbox
                  checked={attestation}
                  onCheckedChange={(c) => setAttestation(Boolean(c))}
                />
                <span className="leading-snug text-foreground">
                  I confirm this is a genuine coordination request backed by a valid hospital requisition reference.{" "}
                  <span className="text-[#D92D20]">*</span>
                </span>
              </label>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#D92D20] text-white hover:bg-[#B42318]"
              >
                <Siren className="mr-1.5 size-4" />
                {submitting
                  ? t.common.loading
                  : language === "hi"
                    ? "सत्यापित रक्त अनुरोध सबमिट करें"
                    : "Submit Verified Blood Request"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="size-4 text-[#16A6A1]" />
                {language === "hi"
                  ? "आधिकारिक रक्त एवं आपातकालीन संसाधन"
                  : "Official Blood & Emergency Resources"}
              </CardTitle>
              <CardDescription className="text-xs">
                Always verify live blood unit availability through official portals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <a
                href="https://eraktkosh.mohfw.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/40"
              >
                <div>
                  <p className="font-semibold text-[#1769AA]">
                    e-RaktKosh (MoHFW Official Portal)
                  </p>
                  <p className="text-muted-foreground">
                    Live national blood bank stock & donor directory
                  </p>
                </div>
                <ExternalLink className="size-4 text-[#1769AA]" />
              </a>

              <a
                href="https://nbtc.naco.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/40"
              >
                <div>
                  <p className="font-semibold text-[#1769AA]">
                    National Blood Transfusion Council (NBTC)
                  </p>
                  <p className="text-muted-foreground">
                    Official blood transfusion safety guidelines
                  </p>
                </div>
                <ExternalLink className="size-4 text-[#1769AA]" />
              </a>

              <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900 dark:bg-rose-950/30">
                <div className="flex items-center gap-2">
                  <PhoneCall className="size-4 text-[#D92D20]" />
                  <div>
                    <p className="font-semibold text-foreground">
                      Emergency Ambulance & Helpline
                    </p>
                    <p className="text-muted-foreground">
                      Dial 108 (Ambulance) or 112 (National Emergency)
                    </p>
                  </div>
                </div>
                <Badge variant="destructive">108 / 112</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Building2 className="size-4 text-[#1769AA]" />
                  Regional Blood Centres
                </CardTitle>
                <Badge
                  variant="outline"
                  className="border-amber-300 bg-amber-50 text-[10px] text-amber-900"
                >
                  SAMPLE DATA ONLY
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Sample directory only — not live stock.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {SAMPLE_BLOOD_BANKS.map((bank) => (
                <div
                  key={bank.name}
                  className="rounded-lg border border-border p-3"
                >
                  <p className="font-semibold text-foreground">{bank.name}</p>
                  <p className="text-muted-foreground">
                    {bank.city} • {bank.phone}
                  </p>
                  <p className="mt-1 text-[11px] text-[#16A6A1]">
                    {bank.availability}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
