"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  FileDown,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  PhoneCall,
  Send,
  Share2,
  Siren,
} from "lucide-react"

import { AppShell } from "@/components/app-shell"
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
import { Textarea } from "@/components/ui/textarea"
import { createPatientPdfFile } from "@/lib/patient-pdf"
import {
  BLOOD_GROUP_LABELS,
  type HealthPassport,
  type PatientProfile,
  type SOSEvent,
} from "@/lib/types"

const QUICK_SOS_NOTES = [
  "Medical emergency — need immediate assistance",
  "Severe allergic reaction / breathing difficulty",
  "Road accident — please reach location",
]

function digitsOnly(phone: string): string {
  return phone.replace(/[^\d]/g, "")
}

export default function EmergencySosPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [passport, setPassport] = React.useState<HealthPassport | null>(null)
  const [sosEvents, setSosEvents] = React.useState<SOSEvent[]>([])

  const [origin, setOrigin] = React.useState("")
  const [locationLabel, setLocationLabel] = React.useState("Jaipur, Rajasthan")
  const [coords, setCoords] = React.useState<{
    lat: number
    lng: number
    accuracy?: number
  } | null>(null)
  const [locating, setLocating] = React.useState(false)
  const [sosNote, setSosNote] = React.useState(
    "Medical emergency — please contact me or reach my location."
  )
  const [messageDraft, setMessageDraft] = React.useState("")
  const [messageEdited, setMessageEdited] = React.useState(false)
  const [dispatching, setDispatching] = React.useState(false)

  const loadSosData = React.useCallback(async () => {
    const res = await fetch("/api/emergency-sos")
    if (!res.ok) return
    const data = await res.json()
    setOrigin(window.location.origin)
    setProfile(data.profile)
    setPassport(data.passport)
    setSosEvents(data.sosEvents || [])
    if (data.profile?.city) {
      setLocationLabel((prev) => prev || data.profile.city)
    }
  }, [])

  React.useEffect(() => {
    let active = true
    fetch("/api/emergency-sos")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        setOrigin(window.location.origin)
        setProfile(data.profile)
        setPassport(data.passport)
        setSosEvents(data.sosEvents || [])
        if (data.profile?.city) {
          setLocationLabel((prev) => prev || data.profile.city)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const mapUrl = React.useMemo(() => {
    if (coords) {
      return `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`
    }
    return `https://maps.google.com/?q=${encodeURIComponent(
      locationLabel.trim() || profile?.city || "Jaipur, Rajasthan"
    )}`
  }, [coords, locationLabel, profile?.city])

  const embedMapUrl = React.useMemo(() => {
    if (!coords) return ""
    const delta = 0.008
    const bbox = [
      (coords.lng - delta).toFixed(5),
      (coords.lat - delta).toFixed(5),
      (coords.lng + delta).toFixed(5),
      (coords.lat + delta).toFixed(5),
    ].join(",")
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`
  }, [coords])

  const passportVerifyUrl = React.useMemo(() => {
    if (!passport || passport.revokedAt) return ""
    const base = origin || ""
    return `${base}/passport/verify/${passport.activeDemoToken}`
  }, [origin, passport])

  const defaultSosMessage = React.useMemo(() => {
    const name = profile?.fullName.split(" (")[0] || "Patient"
    const blood = profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"
    const severeAllergies =
      profile?.allergies
        .map((a) => `${a.substance} (${a.severity})`)
        .join(", ") || "None reported"
    const lines = [
      `SOS EMERGENCY ALERT - ${name}`,
      `Blood Group: ${blood}`,
      `Allergies: ${severeAllergies}`,
      `Note: ${sosNote.trim() || "Immediate help needed"}`,
      `Location: ${locationLabel.trim() || profile?.city || "Unknown"}`,
      `Map: ${mapUrl}`,
    ]
    if (passportVerifyUrl) {
      lines.push(`Health Passport: ${passportVerifyUrl}`)
    }
    return lines.join("\n")
  }, [locationLabel, mapUrl, passportVerifyUrl, profile, sosNote])

  const activeMessage = messageEdited ? messageDraft : defaultSosMessage

  async function recordSosEvent(
    channel: "CALL" | "MESSAGE" | "SOS_BROADCAST",
    recipients: string[],
    pdfIncluded: boolean
  ) {
    try {
      const res = await fetch("/api/emergency-sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          recipients,
          locationLabel: locationLabel.trim() || profile?.city || "Unknown",
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
          mapUrl,
          pdfIncluded,
          notes: sosNote.trim(),
        }),
      })
      if (res.ok) {
        await loadSosData()
      }
    } catch {
      // Non-blocking audit logging
    }
  }

  function detectLiveLocation() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setCoords({
          lat,
          lng,
          accuracy: Math.round(pos.coords.accuracy),
        })
        setLocationLabel(`${lat.toFixed(5)}, ${lng.toFixed(5)}`)
        setLocating(false)
        toast.success("Live GPS coordinates locked and added to map & message.")
      },
      () => {
        setLocating(false)
        toast.error(
          "Location permission denied. Enter your address/landmark manually or use city pin."
        )
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  function downloadPatientPdf() {
    if (!profile) return
    const file = createPatientPdfFile(profile, {
      locationLabel: locationLabel.trim() || profile.city,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      mapUrl,
      passportUrl: passportVerifyUrl || undefined,
      sosNotes: sosNote.trim() || undefined,
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = file.name
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${file.name}`)
  }

  async function sharePdfAndLocation(
    channel: "MESSAGE" | "SOS_BROADCAST",
    recipients: string[]
  ) {
    if (!profile) return
    const pdfFile = createPatientPdfFile(profile, {
      locationLabel: locationLabel.trim() || profile.city,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      mapUrl,
      passportUrl: passportVerifyUrl || undefined,
      sosNotes: sosNote.trim() || undefined,
    })

    const canShareFiles =
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [pdfFile] })

    if (canShareFiles) {
      try {
        await navigator.share({
          title: "SwasthyaSetu Emergency SOS",
          text: activeMessage,
          files: [pdfFile],
        })
        await recordSosEvent(channel, recipients, true)
        toast.success("Shared SOS message, map link, and patient PDF.")
        return
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return
      }
    }

    // Fallback: download the PDF and copy the SOS message + map link
    downloadPatientPdf()
    await navigator.clipboard?.writeText(activeMessage).catch(() => {})
    await recordSosEvent(channel, recipients, true)
    toast.success(
      "Patient PDF downloaded and SOS message with map link copied—send via SMS or WhatsApp below."
    )
  }

  async function handleTriggerSos() {
    if (!profile) return
    setDispatching(true)
    try {
      const recipients = profile.contacts.map((c) => `${c.name} (${c.phone})`)
      await sharePdfAndLocation(
        "SOS_BROADCAST",
        recipients.length > 0 ? recipients : ["Emergency Services"]
      )
    } finally {
      setDispatching(false)
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.emergencySos}
      pageSubtitle={
        language === "hi"
          ? "आपातकालीन संपर्कों को तुरंत कॉल करें, लाइव लोकेशन भेजें और रोगी विवरण PDF साझा करें।"
          : "Call or message emergency contacts, share your live map location, and send patient details as a PDF."
      }
      actions={
        <Button
          type="button"
          onClick={downloadPatientPdf}
          variant="outline"
          size="sm"
          disabled={!profile}
          className="gap-1.5 text-xs"
        >
          <FileDown className="size-3.5 text-[#1769AA]" />
          {language === "hi" ? "रोगी PDF डाउनलोड करें" : "Download Patient PDF"}
        </Button>
      }
    >
      {/* Top SOS Action Strip */}
      <Card className="border-rose-200 bg-rose-50/70 shadow-xs dark:border-rose-900 dark:bg-rose-950/25">
        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#D92D20] text-white hover:bg-[#D92D20]">
                <Siren className="mr-1 size-3" />
                EMERGENCY SOS
              </Badge>
              <Badge variant="outline" className="bg-card text-xs">
                {profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"}
              </Badge>
              <Badge
                variant="outline"
                className={
                  coords
                    ? "border-[#16A6A1]/40 bg-[#E7F6F5] text-[#0E6F6B]"
                    : "bg-card text-muted-foreground"
                }
              >
                <MapPin className="mr-1 size-3" />
                {coords
                  ? `GPS Locked (±${coords.accuracy ?? 0}m)`
                  : locationLabel || "Location Ready"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_SOS_NOTES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setSosNote(preset)
                    setMessageEdited(false)
                  }}
                  className="rounded-md border border-rose-200 bg-card px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-rose-100/60 dark:border-rose-900"
                >
                  {preset}
                </button>
              ))}
            </div>

            <Input
              value={sosNote}
              onChange={(e) => {
                setSosNote(e.target.value)
                setMessageEdited(false)
              }}
              placeholder="Emergency note included in PDF & SOS message..."
              className="bg-card text-xs"
            />
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:w-56">
            <Button
              type="button"
              disabled={dispatching || !profile}
              onClick={handleTriggerSos}
              className="h-11 w-full bg-[#D92D20] text-sm font-semibold text-white shadow-sm hover:bg-[#B42318]"
            >
              <Siren className="mr-1.5 size-4" />
              {dispatching
                ? t.common.loading
                : language === "hi"
                  ? "SOS अलर्ट + PDF भेजें"
                  : "Send SOS + PDF & Map"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={detectLiveLocation}
              disabled={locating}
              className="w-full gap-1.5 bg-card text-xs"
            >
              <LocateFixed className="size-3.5 text-[#1769AA]" />
              {locating
                ? "Detecting GPS..."
                : coords
                  ? "Refresh GPS Location"
                  : "Detect Live GPS Location"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Primary Sections: Call & Message */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Call Section */}
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <PhoneCall className="size-4 text-[#D92D20]" />
              {language === "hi"
                ? "कॉल करें — आपातकालीन संपर्क"
                : "Call Emergency Contacts"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "तुरंत फोन कॉल करने के लिए संपर्क चुनें।"
                : "Tap Call Now to dial a family contact or emergency helpline."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {profile?.contacts.length ? (
              profile.contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {contact.name}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {contact.relationship}
                      </Badge>
                      {contact.isPrimary ? (
                        <Badge className="bg-[#1769AA] text-[10px] text-white">
                          Primary
                        </Badge>
                      ) : null}
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      {contact.phone}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(contact.phone)
                        toast.success(`Copied ${contact.phone}`)
                      }}
                      aria-label={`Copy ${contact.name} phone`}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                    <a
                      href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                      onClick={() =>
                        void recordSosEvent("CALL", [`${contact.name} (${contact.phone})`], false)
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D92D20] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#B42318]"
                    >
                      <Phone className="size-3.5" />
                      Call Now
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">
                No emergency contacts saved. Add contacts in{" "}
                <Link href="/settings/profile" className="text-[#1769AA] underline">
                  Profile Settings
                </Link>
                .
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href="tel:108"
                onClick={() => void recordSosEvent("CALL", ["108 Ambulance"], false)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-[#B42318] transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
              >
                <PhoneCall className="size-3.5" />
                Dial 108 (Ambulance)
              </a>
              <a
                href="tel:112"
                onClick={() =>
                  void recordSosEvent("CALL", ["112 National Emergency"], false)
                }
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-[#B42318] transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
              >
                <PhoneCall className="size-3.5" />
                Dial 112 (Helpline)
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Message Section */}
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <MessageSquare className="size-4 text-[#1769AA]" />
                  {language === "hi"
                    ? "संदेश भेजें — लोकेशन व विवरण"
                    : "Message Emergency Contacts"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {language === "hi"
                    ? "SMS, WhatsApp या PDF शेयर के माध्यम से मैप लिंक भेजें।"
                    : "Send alert with live map link via SMS, WhatsApp, or share with PDF."}
                </CardDescription>
              </div>
              {messageEdited ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setMessageEdited(false)}
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="sos-msg" className="text-xs">
                SOS Message Preview (includes live map link)
              </Label>
              <Textarea
                id="sos-msg"
                rows={5}
                value={activeMessage}
                onChange={(e) => {
                  setMessageDraft(e.target.value)
                  setMessageEdited(true)
                }}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-2">
              {profile?.contacts.map((contact) => {
                const cleanPhone = contact.phone.replace(/\s+/g, "")
                const waPhone = digitsOnly(contact.phone)
                const encoded = encodeURIComponent(activeMessage)
                return (
                  <div
                    key={contact.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-[#F5F8FC] px-3 py-2 text-xs dark:bg-muted/30"
                  >
                    <span className="font-medium text-foreground">
                      {contact.name} ({contact.relationship})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={`sms:${cleanPhone}?body=${encoded}`}
                        onClick={() =>
                          void recordSosEvent(
                            "MESSAGE",
                            [`${contact.name} (SMS)`],
                            false
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <Send className="size-3 text-[#1769AA]" />
                        SMS
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=${encoded}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() =>
                          void recordSosEvent(
                            "MESSAGE",
                            [`${contact.name} (WhatsApp)`],
                            false
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[#16A6A1] px-2.5 text-xs font-medium text-white hover:bg-[#16A6A1]/90"
                      >
                        <MessageSquare className="size-3" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(activeMessage)
                  toast.success("Copied SOS message and map link.")
                }}
                className="flex-1 gap-1.5 text-xs"
              >
                <Copy className="size-3.5" />
                Copy Message + Map
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!profile}
                onClick={() =>
                  void sharePdfAndLocation(
                    "MESSAGE",
                    profile?.contacts.map((c) => c.name) || ["Emergency Contact"]
                  )
                }
                className="flex-1 gap-1.5 bg-[#1769AA] text-xs text-white hover:bg-[#1769AA]/90"
              >
                <Share2 className="size-3.5" />
                Share Message + PDF
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Patient PDF Summary & Map / Location */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Patient Details PDF Section */}
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <FileDown className="size-4 text-[#1769AA]" />
              {language === "hi"
                ? "रोगी विवरण PDF पैकेज"
                : "Patient Emergency Details (PDF)"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "ब्लड ग्रुप, एलर्जी, दवाएं, संपर्क और लाइव लोकेशन सहित PDF।"
                : "Includes blood group, allergies, medications, contacts, and live map URL."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="divide-y divide-border/70 rounded-xl border border-border bg-[#F5F8FC] dark:bg-muted/30">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <span className="text-muted-foreground">Patient & Blood Group</span>
                <span className="font-semibold text-foreground">
                  {profile?.fullName.split(" (")[0] || "Aarav Sharma"} •{" "}
                  {profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                <span className="shrink-0 text-muted-foreground">Allergies</span>
                <span className="text-right font-medium text-[#B42318]">
                  {profile?.allergies
                    .map((a) => `${a.substance} (${a.severity})`)
                    .join(", ") || "None reported"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                <span className="shrink-0 text-muted-foreground">Medications</span>
                <span className="text-right text-foreground">
                  {profile?.medications
                    .map((m) => `${m.name} (${m.dosage})`)
                    .join(", ") || "None listed"}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                <span className="shrink-0 text-muted-foreground">Location in PDF</span>
                <span className="truncate font-mono text-[#1769AA]">
                  {locationLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={downloadPatientPdf}
                disabled={!profile}
                className="flex-1 gap-1.5 bg-[#1769AA] text-xs text-white hover:bg-[#1769AA]/90"
              >
                <FileDown className="size-3.5" />
                Download Patient PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!profile}
                onClick={() =>
                  void sharePdfAndLocation(
                    "SOS_BROADCAST",
                    profile?.contacts.map((c) => c.name) || ["Emergency Contact"]
                  )
                }
                className="flex-1 gap-1.5 text-xs"
              >
                <Share2 className="size-3.5 text-[#16A6A1]" />
                Send / Share PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Map & Location Section */}
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <MapPin className="size-4 text-[#16A6A1]" />
              {language === "hi"
                ? "रोगी की लाइव लोकेशन और मैप"
                : "Patient Map & Live Location"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "GPS लोकेशन प्राप्त करें या पता दर्ज कर मैप लिंक भेजें।"
                : "Detect GPS coordinates or enter a landmark to attach a live map link."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="sos-location" className="text-xs">
                Location / Landmark <span className="text-[#D92D20]">*</span>
              </Label>
              <div className="flex gap-2">
                <Input
                  id="sos-location"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="Address, landmark, or GPS coordinates"
                  className="min-w-0 flex-1 text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={detectLiveLocation}
                  disabled={locating}
                  className="shrink-0 gap-1 text-xs"
                >
                  <LocateFixed className="size-3.5 text-[#1769AA]" />
                  {locating ? "Locating..." : "Use GPS"}
                </Button>
              </div>
            </div>

            {embedMapUrl ? (
              <div className="overflow-hidden rounded-xl border border-border">
                <iframe
                  title="Patient Live Location Map"
                  src={embedMapUrl}
                  className="h-44 w-full border-0"
                  loading="lazy"
                />
              </div>
            ) : (
              <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-[#F5F8FC] p-4 text-center dark:bg-muted/30">
                <Navigation className="size-6 text-[#1769AA]" />
                <p className="text-xs text-muted-foreground">
                  Click <strong>Use GPS</strong> to pin exact coordinates on the map, or share your current address via Google Maps below.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted"
              >
                <ExternalLink className="size-3.5 text-[#1769AA]" />
                Open in Maps
              </a>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(mapUrl)
                  toast.success("Copied patient map link.")
                }}
                className="flex-1 gap-1.5 text-xs"
              >
                <Copy className="size-3.5" />
                Copy Map Link
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent SOS Dispatch Log */}
      {sosEvents.length > 0 ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="size-4 text-amber-600" />
              Recent SOS Activity ({sosEvents.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sosEvents.slice(0, 5).map((evt) => (
              <div
                key={evt.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={evt.channel === "CALL" ? "destructive" : "secondary"}
                      className="text-[10px]"
                    >
                      {evt.channel}
                    </Badge>
                    <span className="truncate font-medium text-foreground">
                      {evt.recipients.join(", ")}
                    </span>
                    {evt.pdfIncluded ? (
                      <Badge variant="outline" className="text-[10px]">
                        PDF Attached
                      </Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-muted-foreground">
                    Location: {evt.locationLabel}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {new Date(evt.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </AppShell>
  )
}
