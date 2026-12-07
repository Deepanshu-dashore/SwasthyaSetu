"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  CheckCircle2,
  Copy,
  Droplets,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BLOOD_GROUP_LABELS,
  type EmergencyRequest,
  type EmergencyStatus,
} from "@/lib/types"

const STATUS_STYLE: Record<EmergencyStatus, string> = {
  OPEN: "bg-rose-100 text-rose-800 hover:bg-rose-100",
  IN_PROGRESS: "bg-amber-100 text-amber-900 hover:bg-amber-100",
  FULFILLED: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  CLOSED: "bg-slate-100 text-slate-800 hover:bg-slate-100",
  CANCELLED: "bg-muted text-muted-foreground hover:bg-muted",
}

export default function MyEmergencyRequestsPage() {
  const { language, t } = useLanguage()
  const [requests, setRequests] = React.useState<EmergencyRequest[]>([])

  const loadRequests = React.useCallback(async () => {
    const res = await fetch("/api/emergency-requests")
    if (res.ok) {
      const d = await res.json()
      setRequests(d.requests || [])
    }
  }, [])

  React.useEffect(() => {
    let active = true
    fetch("/api/emergency-requests")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (active && d) setRequests(d.requests || [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function updateStatus(id: string, status: EmergencyStatus) {
    const res = await fetch(`/api/emergency-requests/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    if (!res.ok) {
      toast.error("Failed to update request status.")
      return
    }
    toast.success(`Status updated to ${status}.`)
    await loadRequests()
  }

  function copyShareSummary(req: EmergencyRequest) {
    const summary = [
      `SwasthyaSetu Emergency Assistance Request (${req.moderationStatus})`,
      `Blood Group: ${BLOOD_GROUP_LABELS[req.bloodGroup]} (${req.unitsNeeded} unit(s))`,
      `Urgency: ${req.urgency}`,
      `Hospital: ${req.hospitalName}, ${req.location}`,
      `Contact: ${req.contactPhone}`,
      `Hospital Ref: ${req.verificationRef}`,
    ].join("\n")
    navigator.clipboard?.writeText(summary)
    toast.success("Copied emergency coordination summary to clipboard.")
  }

  return (
    <AppShell
      pageTitle={t.nav.myRequests}
      pageSubtitle={
        language === "hi"
          ? "अपने सभी रक्त और आपातकालीन अनुरोधों की स्थिति ट्रैक और अपडेट करें।"
          : "Track verification status, update coordination progress, and share emergency contact cards."
      }
      actions={
        <Link
          href="/emergency/request"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D92D20] px-3 text-xs font-semibold text-white hover:bg-[#B42318]"
        >
          <Plus className="size-3.5" />
          {t.nav.bloodRequest}
        </Link>
      }
    >
      <SafetyBanner />

      <div className="space-y-4">
        {requests.length === 0 ? (
          <Card className="border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No emergency requests created yet.
          </Card>
        ) : (
          requests.map((req) => (
            <Card key={req.id} className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-[#D92D20] text-sm font-bold text-white hover:bg-[#D92D20]">
                      <Droplets className="mr-1 size-3.5" />
                      {BLOOD_GROUP_LABELS[req.bloodGroup]} • {req.unitsNeeded}{" "}
                      Unit(s)
                    </Badge>
                    <Badge className={STATUS_STYLE[req.status]}>
                      {req.status.replace("_", " ")}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-[#16A6A1]/40 bg-[#E7F6F5] text-[10px] text-[#0E6F6B]"
                    >
                      <ShieldCheck className="mr-1 size-3" />
                      {req.moderationStatus} ({req.verificationRef})
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Updated: {new Date(req.updatedAt).toLocaleString()}
                  </span>
                </div>
                <CardTitle className="pt-2 text-base font-semibold">
                  {req.hospitalName}
                </CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {req.location}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[#1769AA]">
                    <Phone className="size-3.5" />
                    {req.contactPhone}
                  </span>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
                <p className="text-xs text-muted-foreground">
                  {req.notes || "No additional notes provided."}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={req.status}
                    onValueChange={(val) => {
                      if (val) updateStatus(req.id, val as EmergencyStatus)
                    }}
                  >
                    <SelectTrigger className="h-8 w-full text-xs sm:w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">Open</SelectItem>
                      <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                      <SelectItem value="FULFILLED">Fulfilled</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyShareSummary(req)}
                    className="gap-1 text-xs"
                  >
                    <Copy className="size-3.5" />
                    Share Card
                  </Button>

                  {req.status !== "FULFILLED" ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => updateStatus(req.id, "FULFILLED")}
                      className="gap-1 bg-[#16A6A1] text-xs text-white hover:bg-[#16A6A1]/90"
                    >
                      <CheckCircle2 className="size-3.5" />
                      Mark Fulfilled
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </AppShell>
  )
}
