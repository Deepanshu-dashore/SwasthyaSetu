"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  RotateCcw,
  Send,
  Siren,
  Square,
} from "lucide-react"

import { useLanguage } from "@/components/language-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createPatientPdfFile } from "@/lib/patient-pdf"
import {
  BLOOD_GROUP_LABELS,
  type HealthPassport,
  type PatientProfile,
} from "@/lib/types"

type SimulationPhase =
  | "IDLE"
  | "INITIALIZING"
  | "CALLING"
  | "MESSAGING"
  | "COMPLETED"
  | "CANCELLED"

function digitsOnly(phone: string): string {
  return phone.replace(/[^\d]/g, "")
}

export function HeaderSosButton({ label }: { label: string }) {
  const { language } = useLanguage()
  const [open, setOpen] = React.useState(false)
  const [phase, setPhase] = React.useState<SimulationPhase>("IDLE")
  const [callSeconds, setCallSeconds] = React.useState(0)
  const [loggedEvent, setLoggedEvent] = React.useState(false)
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [passport, setPassport] = React.useState<HealthPassport | null>(null)
  const [origin, setOrigin] = React.useState("")
  const [locationLabel, setLocationLabel] = React.useState("Jaipur, Rajasthan")
  const [coords, setCoords] = React.useState<{
    lat: number
    lng: number
  } | null>(null)

  const timersRef = React.useRef<number[]>([])
  const intervalRef = React.useRef<number | null>(null)
  const runIdRef = React.useRef(0)

  const clearTimers = React.useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  React.useEffect(() => {
    return () => {
      clearTimers()
    }
  }, [clearTimers])

  const primaryContact = React.useMemo(() => {
    if (!profile?.contacts?.length) return null
    return profile.contacts.find((c) => c.isPrimary) ?? profile.contacts[0]
  }, [profile])

  const mapUrl = React.useMemo(() => {
    if (coords) {
      return `https://maps.google.com/?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`
    }
    return `https://maps.google.com/?q=${encodeURIComponent(
      locationLabel.trim() || profile?.city || "Jaipur, Rajasthan"
    )}`
  }, [coords, locationLabel, profile?.city])

  const passportVerifyUrl = React.useMemo(() => {
    if (!passport || passport.revokedAt) return ""
    return `${origin}/passport/verify/${passport.activeDemoToken}`
  }, [origin, passport])

  const sosMessage = React.useMemo(() => {
    const name = profile?.fullName.split(" (")[0] || "Patient"
    const blood = profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"
    const allergies =
      profile?.allergies
        .map((a) => `${a.substance} (${a.severity})`)
        .join(", ") || "None reported"
    const lines = [
      `SOS EMERGENCY ALERT - ${name}`,
      `Blood Group: ${blood}`,
      `Allergies: ${allergies}`,
      `Note: Direct Header SOS Trigger — immediate help needed`,
      `Location: ${locationLabel.trim() || profile?.city || "Unknown"}`,
      `Map: ${mapUrl}`,
    ]
    if (passportVerifyUrl) {
      lines.push(`Health Passport: ${passportVerifyUrl}`)
    }
    return lines.join("\n")
  }, [locationLabel, mapUrl, passportVerifyUrl, profile])

  async function logSosEvent(
    channel: "CALL" | "MESSAGE" | "SOS_BROADCAST",
    recipients: string[],
    locLabel: string,
    locCoords: { lat: number; lng: number } | null,
    locMapUrl: string,
    notes: string
  ) {
    try {
      await fetch("/api/emergency-sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          recipients,
          locationLabel: locLabel,
          latitude: locCoords?.lat ?? null,
          longitude: locCoords?.lng ?? null,
          mapUrl: locMapUrl,
          pdfIncluded: false,
          notes,
        }),
      })
    } catch {
      // Non-blocking audit log
    }
  }

  async function startSosSimulation() {
    clearTimers()
    const currentRun = ++runIdRef.current
    setOpen(true)
    setPhase("INITIALIZING")
    setCallSeconds(0)
    setLoggedEvent(false)
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin)
    }

    let loadedProfile = profile
    let loadedPassport = passport

    try {
      const res = await fetch("/api/emergency-sos")
      if (res.ok) {
        const data = await res.json()
        if (runIdRef.current !== currentRun) return
        loadedProfile = data.profile ?? null
        loadedPassport = data.passport ?? null
        setProfile(loadedProfile)
        setPassport(loadedPassport)
        if (loadedProfile?.city && !coords) {
          setLocationLabel(loadedProfile.city)
        }
      }
    } catch {
      // Fall back to existing state if fetch fails
    }

    if (runIdRef.current !== currentRun) return

    let resolvedCoords = coords
    let resolvedLocation = loadedProfile?.city || locationLabel || "Jaipur, Rajasthan"

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (runIdRef.current !== currentRun) return
          resolvedCoords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }
          resolvedLocation = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
          setCoords(resolvedCoords)
          setLocationLabel(resolvedLocation)
        },
        () => {
          // Keep city fallback if location denied/unavailable
        },
        { enableHighAccuracy: true, timeout: 3000 }
      )
    }

    const t1 = window.setTimeout(() => {
      if (runIdRef.current !== currentRun) return
      setPhase("CALLING")
      intervalRef.current = window.setInterval(() => {
        setCallSeconds((prev) => prev + 1)
      }, 1000)
    }, 450)

    const t2 = window.setTimeout(() => {
      if (runIdRef.current !== currentRun) return
      setPhase("MESSAGING")
    }, 2000)

    const t3 = window.setTimeout(async () => {
      if (runIdRef.current !== currentRun) return
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      setPhase("COMPLETED")

      const recipients = loadedProfile?.contacts?.length
        ? loadedProfile.contacts.map((c) => `${c.name} (${c.phone})`)
        : ["108 / 112 Emergency Helpline"]
      const finalMapUrl = resolvedCoords
        ? `https://maps.google.com/?q=${resolvedCoords.lat.toFixed(6)},${resolvedCoords.lng.toFixed(6)}`
        : `https://maps.google.com/?q=${encodeURIComponent(resolvedLocation)}`

      await logSosEvent(
        "SOS_BROADCAST",
        recipients,
        resolvedLocation,
        resolvedCoords,
        finalMapUrl,
        "[Header SOS Direct Trigger] Simulated emergency call + SOS message broadcast."
      )
      if (runIdRef.current !== currentRun) return
      setLoggedEvent(true)
      toast.success(
        language === "hi"
          ? "SOS कॉल और संदेश सिमुलेशन पूरा हुआ।"
          : "SOS call & message simulation completed and logged."
      )
    }, 3400)

    timersRef.current.push(t1, t2, t3)
  }

  function stopSimulation() {
    runIdRef.current += 1
    clearTimers()
    setPhase("CANCELLED")
    toast.info("SOS simulation stopped.")
  }

  function handleDownloadPdf() {
    if (!profile) return
    const file = createPatientPdfFile(profile, {
      locationLabel: locationLabel.trim() || profile.city,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      mapUrl,
      passportUrl: passportVerifyUrl || undefined,
      sosNotes: "Triggered from Header SOS Quick Button",
    })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = file.name
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Downloaded ${file.name}`)
  }

  const isRunning =
    phase === "INITIALIZING" || phase === "CALLING" || phase === "MESSAGING"
  const callDone = phase === "MESSAGING" || phase === "COMPLETED"
  const msgDone = phase === "COMPLETED"

  return (
    <>
      <Button
        type="button"
        onClick={() => void startSosSimulation()}
        className="h-auto inline-flex items-center gap-1.5 rounded-lg bg-[#D92D20] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B42318]"
        aria-label="Trigger Emergency SOS Call and Message Simulation"
      >
        <Siren className="size-3.5 animate-pulse" />
        <span>{label}</span>
      </Button>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            runIdRef.current += 1
            clearTimers()
          }
          setOpen(nextOpen)
        }}
      >
        <DialogContent className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden p-0 sm:max-w-xl">
          <div className="flex max-h-[88dvh] min-w-0 flex-col">
            <div className="border-b border-border bg-rose-50/50 px-5 py-4 pr-11 dark:bg-rose-950/20">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <Badge className="bg-[#D92D20] text-[10px] text-white hover:bg-[#D92D20]">
                  <Siren className="mr-1 size-3" />
                  DIRECT SOS TRIGGER
                </Badge>
                <Badge
                  variant="outline"
                  className="border-amber-300 bg-amber-50 text-[10px] text-amber-900"
                >
                  CALL & MSG SIMULATION
                </Badge>
                {loggedEvent ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-300 bg-emerald-50 text-[10px] text-emerald-800"
                  >
                    Logged to Audit
                  </Badge>
                ) : null}
              </div>

              <DialogHeader className="gap-1 text-left">
                <DialogTitle className="text-base leading-snug font-semibold break-words text-foreground">
                  {language === "hi"
                    ? "आपातकालीन SOS — कॉल और संदेश सिमुलेशन"
                    : "Emergency SOS — Call & Message Simulation"}
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                  {language === "hi"
                    ? "हेडर SOS बटन सीधे आपातकालीन कॉल और संदेश अलर्ट का सिमुलेशन चलाता है और वास्तविक कॉल/SMS/WhatsApp लिंक प्रदान करता है।"
                    : "Simulates an immediate emergency call to your primary contact and SOS message broadcast, with one-tap real dial, SMS, and WhatsApp controls."}
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="min-w-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs">
              {/* Step 1: Call Simulation */}
              <div
                className={`min-w-0 rounded-xl border p-3.5 transition-colors ${
                  phase === "CALLING"
                    ? "border-[#D92D20] bg-rose-50/70 dark:bg-rose-950/25"
                    : callDone
                      ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20"
                      : "border-border bg-muted/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    {phase === "CALLING" ? (
                      <PhoneCall className="mt-0.5 size-4 shrink-0 animate-bounce text-[#D92D20]" />
                    ) : callDone ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold break-words text-foreground">
                        1. Emergency Voice Call Trigger{" "}
                        {phase === "CALLING"
                          ? `(Ringing ${callSeconds}s...)`
                          : callDone
                            ? "— Simulated Call Connected"
                            : phase === "CANCELLED"
                              ? "— Stopped"
                              : "— Initializing..."}
                      </p>
                      <p className="mt-0.5 break-words text-muted-foreground">
                        {primaryContact
                          ? `Target: ${primaryContact.name} (${primaryContact.relationship}) • ${primaryContact.phone}`
                          : "Target: 108 Ambulance / 112 National Helpline"}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {phase === "CALLING"
                      ? "DIALING"
                      : callDone
                        ? "SIMULATED"
                        : phase === "CANCELLED"
                          ? "STOPPED"
                          : "QUEUED"}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {primaryContact ? (
                    <a
                      href={`tel:${primaryContact.phone.replace(/\s+/g, "")}`}
                      onClick={() =>
                        void logSosEvent(
                          "CALL",
                          [`${primaryContact.name} (${primaryContact.phone})`],
                          locationLabel,
                          coords,
                          mapUrl,
                          "[Header SOS] Real tel: dial initiated"
                        )
                      }
                      className="inline-flex h-7 items-center gap-1 rounded-md bg-[#D92D20] px-2.5 text-[11px] font-semibold text-white hover:bg-[#B42318]"
                    >
                      <Phone className="size-3" />
                      Call {primaryContact.name.split(" ")[0]} Now
                    </a>
                  ) : null}
                  <a
                    href="tel:108"
                    onClick={() =>
                      void logSosEvent(
                        "CALL",
                        ["108 Ambulance"],
                        locationLabel,
                        coords,
                        mapUrl,
                        "[Header SOS] Dialed 108 Ambulance"
                      )
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-card px-2.5 text-[11px] font-semibold text-[#B42318] hover:bg-rose-50"
                  >
                    <PhoneCall className="size-3" />
                    Dial 108
                  </a>
                  <a
                    href="tel:112"
                    onClick={() =>
                      void logSosEvent(
                        "CALL",
                        ["112 National Emergency"],
                        locationLabel,
                        coords,
                        mapUrl,
                        "[Header SOS] Dialed 112 Helpline"
                      )
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-card px-2.5 text-[11px] font-semibold text-[#B42318] hover:bg-rose-50"
                  >
                    <PhoneCall className="size-3" />
                    Dial 112
                  </a>
                </div>
              </div>

              {/* Step 2: Message Simulation */}
              <div
                className={`min-w-0 rounded-xl border p-3.5 transition-colors ${
                  phase === "MESSAGING"
                    ? "border-[#1769AA] bg-[#EEF5FC] dark:bg-muted/30"
                    : msgDone
                      ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20"
                      : "border-border bg-muted/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    {phase === "MESSAGING" ? (
                      <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-[#1769AA]" />
                    ) : msgDone ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold break-words text-foreground">
                        2. Emergency Message & Location Broadcast{" "}
                        {phase === "MESSAGING"
                          ? "— Dispatching SMS & WhatsApp..."
                          : msgDone
                            ? `— Simulated Sent (${profile?.contacts.length || 1} Contact(s))`
                            : phase === "CANCELLED"
                              ? "— Stopped"
                              : "— Waiting for Call Trigger"}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 break-words text-muted-foreground">
                        <MapPin className="size-3 shrink-0 text-[#16A6A1]" />
                        <span className="min-w-0 break-words">
                          Location: {locationLabel}
                        </span>
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {phase === "MESSAGING"
                      ? "SENDING"
                      : msgDone
                        ? "SENT (SIM)"
                        : phase === "CANCELLED"
                          ? "STOPPED"
                          : "PENDING"}
                  </Badge>
                </div>

                <pre className="mt-2.5 rounded-lg border border-border bg-card p-3 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-muted-foreground">
                  {sosMessage}
                </pre>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {primaryContact ? (
                    <>
                      <a
                        href={`sms:${primaryContact.phone.replace(/\s+/g, "")}?body=${encodeURIComponent(sosMessage)}`}
                        onClick={() =>
                          void logSosEvent(
                            "MESSAGE",
                            [`${primaryContact.name} (SMS)`],
                            locationLabel,
                            coords,
                            mapUrl,
                            "[Header SOS] Real SMS opened"
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <Send className="size-3 text-[#1769AA]" />
                        Send SMS
                      </a>
                      <a
                        href={`https://wa.me/${digitsOnly(primaryContact.phone)}?text=${encodeURIComponent(sosMessage)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() =>
                          void logSosEvent(
                            "MESSAGE",
                            [`${primaryContact.name} (WhatsApp)`],
                            locationLabel,
                            coords,
                            mapUrl,
                            "[Header SOS] Real WhatsApp opened"
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[#16A6A1] px-2.5 text-[11px] font-medium text-white hover:bg-[#16A6A1]/90"
                      >
                        <MessageSquare className="size-3" />
                        Send WhatsApp
                      </a>
                    </>
                  ) : null}
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(sosMessage)
                      toast.success("Copied SOS alert message & map link.")
                    }}
                    className="h-7 gap-1 px-2.5 text-[11px]"
                  >
                    <Copy className="size-3" />
                    Copy Alert
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={!profile}
                    onClick={handleDownloadPdf}
                    className="h-7 gap-1 px-2.5 text-[11px]"
                  >
                    <FileDown className="size-3 text-[#1769AA]" />
                    Patient PDF
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href="/emergency/sos"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-[#1769AA] hover:bg-muted sm:w-auto"
              >
                <ExternalLink className="size-3.5" />
                Open Full SOS Console
              </Link>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {isRunning ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={stopSimulation}
                    className="gap-1 text-xs"
                  >
                    <Square className="size-3" />
                    Stop Simulation
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void startSosSimulation()}
                    className="gap-1 text-xs"
                  >
                    <RotateCcw className="size-3.5" />
                    Re-trigger Simulation
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    runIdRef.current += 1
                    clearTimers()
                    setOpen(false)
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
