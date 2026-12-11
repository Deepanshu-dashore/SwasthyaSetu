"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  BellRing,
  Building2,
  CheckCircle2,
  Copy,
  Droplets,
  Hospital,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  UserCheck,
} from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { useLanguage } from "@/components/language-provider"
import { SafetyBanner } from "@/components/safety-banner"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import {
  buildBloodTriggerMessage,
  getFulfillmentSourceLabel,
} from "@/lib/blood-trigger"
import {
  BLOOD_GROUP_LABELS,
  type BloodFulfillmentSource,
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

const STATUS_LABEL: Record<EmergencyStatus, string> = {
  OPEN: "TRIGGER ACTIVE",
  IN_PROGRESS: "IN PROGRESS",
  FULFILLED: "BLOOD RECEIVED",
  CLOSED: "CLOSED",
  CANCELLED: "CANCELLED",
}

export default function MyEmergencyRequestsPage() {
  const { language, t } = useLanguage()
  const [requests, setRequests] = React.useState<EmergencyRequest[]>([])
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null)

  const [fulfillTarget, setFulfillTarget] =
    React.useState<EmergencyRequest | null>(null)
  const [sourceType, setSourceType] =
    React.useState<BloodFulfillmentSource>("DONOR")
  const [sourceName, setSourceName] = React.useState("")
  const [receivedNotes, setReceivedNotes] = React.useState("")
  const [savingFulfillment, setSavingFulfillment] = React.useState(false)

  const loadRequests = React.useCallback(async () => {
    const res = await fetch("/api/emergency-requests")
    if (res.ok) {
      const d = await res.json()
      setRequests(d.requests || [])
    }
  }, [])

  React.useEffect(() => {
    let active = true
    const created =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("created")
        : null

    fetch("/api/emergency-requests")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!active || !d) return
        setRequests(d.requests || [])
        if (created) setHighlightedId(created)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  function openFulfillmentDialog(req: EmergencyRequest) {
    setFulfillTarget(req)
    setSourceType(req.receivedFromType || "DONOR")
    setSourceName(req.receivedFromName || "")
    setReceivedNotes(req.receivedNotes || "")
  }

  async function updateStatus(
    id: string,
    status: EmergencyStatus,
    extra?: {
      receivedFromType?: BloodFulfillmentSource
      receivedFromName?: string
      receivedNotes?: string
    }
  ) {
    const res = await fetch(`/api/emergency-requests/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...extra }),
    })
    if (!res.ok) {
      toast.error("Failed to update blood request status.")
      return false
    }
    toast.success(
      status === "FULFILLED"
        ? "Status updated: Blood received and request marked fulfilled."
        : `Status updated to ${STATUS_LABEL[status]}.`
    )
    await loadRequests()
    return true
  }

  async function handleConfirmFulfilled(e: React.FormEvent) {
    e.preventDefault()
    if (!fulfillTarget) return
    setSavingFulfillment(true)
    try {
      const ok = await updateStatus(fulfillTarget.id, "FULFILLED", {
        receivedFromType: sourceType,
        receivedFromName: sourceName.trim(),
        receivedNotes: receivedNotes.trim(),
      })
      if (ok) {
        setFulfillTarget(null)
      }
    } finally {
      setSavingFulfillment(false)
    }
  }

  async function recordTriggerDispatch(
    req: EmergencyRequest,
    channel: "WHATSAPP" | "SMS" | "SHARE" | "COPY"
  ) {
    try {
      const res = await fetch(`/api/emergency-requests/${req.id}/trigger`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
      })
      if (res.ok) {
        await loadRequests()
      }
    } catch {
      // Non-blocking trigger audit log
    }
  }

  async function shareOrCopyTrigger(req: EmergencyRequest) {
    const message = buildBloodTriggerMessage(req)
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Blood Request Trigger (${BLOOD_GROUP_LABELS[req.bloodGroup]})`,
          text: message,
        })
        await recordTriggerDispatch(req, "SHARE")
        toast.success("Blood request trigger shared.")
        return
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return
      }
    }
    await navigator.clipboard?.writeText(message).catch(() => {})
    await recordTriggerDispatch(req, "COPY")
    toast.success("Copied blood request trigger alert to clipboard.")
  }

  return (
    <AppShell
      pageTitle={t.nav.myRequests}
      pageSubtitle={
        language === "hi"
          ? "रक्त अनुरोध ट्रिगर साझा करें और किसी भी डोनर या संगठन से रक्त मिलने के बाद स्थिति अपडेट करें।"
          : "Share your blood request triggers and update status once blood is received from any donor or organization."
      }
      actions={
        <Link
          href="/emergency/request"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D92D20] px-3 text-xs font-semibold text-white hover:bg-[#B42318]"
        >
          <Plus className="size-3.5" />
          {language === "hi" ? "नया ट्रिगर बनाएं" : "Create Blood Trigger"}
        </Link>
      }
    >
      <SafetyBanner
        tone="info"
        title={
          language === "hi"
            ? "रक्त मिलने के बाद स्थिति अपडेट करें"
            : "How Blood Request Triggers Work"
        }
        message={
          language === "hi"
            ? "स्वास्थ्यसेतु सीधे रक्त प्रदान नहीं करता। यह केवल डोनर और संगठनों को सूचित करने के लिए ट्रिगर बनाता है। किसी भी डोनर या संगठन से रक्त मिलने पर नीचे 'रक्त प्राप्त हुआ' बटन दबाकर स्थिति अपडेट करें।"
            : "SwasthyaSetu does not directly supply blood — it creates triggers so donors and organizations can respond. Once the person in need receives blood from any donor or organization, click 'Blood Received' on that card to update the status."
        }
      />

      <div className="space-y-4">
        {requests.length === 0 ? (
          <Card className="border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No blood request triggers created yet.
          </Card>
        ) : (
          requests.map((req) => {
            const triggerMessage = buildBloodTriggerMessage(req)
            const isActive = req.status === "OPEN" || req.status === "IN_PROGRESS"
            const isHighlighted = highlightedId === req.id
            const triggerCount = req.triggerCount ?? 1

            return (
              <Card
                key={req.id}
                className={`border-border bg-card shadow-xs ${
                  isHighlighted
                    ? "border-[#D92D20]/60 ring-2 ring-[#D92D20]/15"
                    : ""
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-[#D92D20] text-sm font-bold text-white hover:bg-[#D92D20]">
                        <Droplets className="mr-1 size-3.5" />
                        {BLOOD_GROUP_LABELS[req.bloodGroup]} • {req.unitsNeeded}{" "}
                        Unit(s)
                      </Badge>
                      <Badge className={STATUS_STYLE[req.status]}>
                        {STATUS_LABEL[req.status]}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-[#16A6A1]/40 bg-[#E7F6F5] text-[10px] text-[#0E6F6B]"
                      >
                        <ShieldCheck className="mr-1 size-3" />
                        {req.moderationStatus} ({req.verificationRef})
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-border bg-muted/40 text-[10px] text-muted-foreground"
                      >
                        <BellRing className="mr-1 size-3 text-[#D92D20]" />
                        Triggered {triggerCount}x
                      </Badge>
                      {isHighlighted ? (
                        <Badge className="bg-[#1769AA] text-[10px] text-white">
                          New Trigger Created
                        </Badge>
                      ) : null}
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

                <CardContent className="space-y-4 border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    {req.notes || "No additional coordination notes provided."}
                  </p>

                  {req.status === "FULFILLED" ? (
                    <div className="flex flex-col justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/25 sm:flex-row sm:items-center">
                      <div className="space-y-0.5">
                        <p className="flex items-center gap-1.5 font-semibold text-emerald-900 dark:text-emerald-200">
                          {req.receivedFromType === "ORGANIZATION" ? (
                            <Building2 className="size-3.5" />
                          ) : (
                            <UserCheck className="size-3.5" />
                          )}
                          Blood Received •{" "}
                          {getFulfillmentSourceLabel(
                            req.receivedFromType,
                            language
                          )}
                        </p>
                        {req.receivedFromName ? (
                          <p className="text-emerald-800 dark:text-emerald-300">
                            Provided by: <span className="font-medium">{req.receivedFromName}</span>
                          </p>
                        ) : null}
                        {req.receivedNotes ? (
                          <p className="text-muted-foreground">
                            {req.receivedNotes}
                          </p>
                        ) : null}
                        {req.fulfilledAt ? (
                          <p className="text-[11px] text-muted-foreground">
                            Confirmed on{" "}
                            {new Date(req.fulfilledAt).toLocaleString()}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openFulfillmentDialog(req)}
                        className="shrink-0 bg-card text-xs"
                      >
                        Edit Donor / Org Details
                      </Button>
                    </div>
                  ) : null}

                  {isActive ? (
                    <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-[#F5F8FC] p-3 dark:bg-muted/30 sm:flex-row sm:items-center">
                      <div className="text-xs">
                        <p className="font-semibold text-foreground">
                          Dispatch Trigger to Donors & Organizations
                        </p>
                        <p className="text-muted-foreground">
                          Send this alert via WhatsApp, SMS, or copy to share in blood donor groups.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(triggerMessage)}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => void recordTriggerDispatch(req, "WHATSAPP")}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                        >
                          <Send className="size-3" />
                          WhatsApp Trigger
                        </a>
                        <a
                          href={`sms:?body=${encodeURIComponent(triggerMessage)}`}
                          onClick={() => void recordTriggerDispatch(req, "SMS")}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted/40"
                        >
                          <MessageSquare className="size-3 text-[#1769AA]" />
                          SMS Trigger
                        </a>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void shareOrCopyTrigger(req)}
                          className="gap-1 bg-card text-xs"
                        >
                          <Share2 className="size-3.5" />
                          Share / Copy Trigger
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                    <div className="text-[11px] text-muted-foreground">
                      {req.lastTriggeredAt
                        ? `Last trigger alert sent: ${new Date(req.lastTriggeredAt).toLocaleString()}`
                        : "Trigger created"}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={req.status}
                        onValueChange={(val) => {
                          if (!val) return
                          const next = val as EmergencyStatus
                          if (next === "FULFILLED") {
                            openFulfillmentDialog(req)
                          } else {
                            void updateStatus(req.id, next)
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 w-full text-xs sm:w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OPEN">Trigger Active</SelectItem>
                          <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                          <SelectItem value="FULFILLED">
                            Blood Received (Fulfilled)
                          </SelectItem>
                          <SelectItem value="CLOSED">Closed</SelectItem>
                          <SelectItem value="CANCELLED">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard?.writeText(triggerMessage)
                          toast.success(
                            "Copied blood request trigger summary to clipboard."
                          )
                        }}
                        className="gap-1 text-xs"
                      >
                        <Copy className="size-3.5" />
                        Copy Alert
                      </Button>

                      {req.status !== "FULFILLED" ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openFulfillmentDialog(req)}
                          className="gap-1 bg-[#16A6A1] text-xs text-white hover:bg-[#16A6A1]/90"
                        >
                          <CheckCircle2 className="size-3.5" />
                          Blood Received (Donor / Org)
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}

        <Card className="border-dashed border-[#1769AA]/35 bg-[#EEF5FC]/50 shadow-xs dark:bg-muted/20">
          <CardContent className="flex flex-col justify-between gap-2 p-4 text-xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Hospital className="mt-0.5 size-4 shrink-0 text-[#1769AA]" />
              <div>
                <p className="font-semibold text-foreground">
                  Future Expansion: Connected Blood Banks & Hospitals
                </p>
                <p className="text-muted-foreground">
                  In future releases, SwasthyaSetu will connect directly with blood banks and hospitals to support automated blood availability matching and fulfillment.
                </p>
              </div>
            </div>
            <Badge className="w-fit shrink-0 bg-[#1769AA] text-[10px] text-white">
              FUTURE ROADMAP
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(fulfillTarget)}
        onOpenChange={(open) => {
          if (!open) setFulfillTarget(null)
        }}
      >
        <DialogContent className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden p-0 sm:max-w-lg">
          <div className="flex max-h-[88dvh] min-w-0 flex-col">
            <div className="border-b border-border bg-[#F5F8FC] px-5 py-4 pr-11 dark:bg-muted/30">
              <DialogHeader className="gap-1 text-left">
                <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                  <CheckCircle2 className="size-4 shrink-0 text-[#16A6A1]" />
                  <span>Confirm Blood Received</span>
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed">
                  Update this request status after receiving blood from an individual donor or an organization / blood bank.
                </DialogDescription>
              </DialogHeader>
            </div>

            <form
              onSubmit={handleConfirmFulfilled}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-w-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                <div className="space-y-2">
                  <Label className="text-xs">
                    Blood Received From <span className="text-[#D92D20]">*</span>
                  </Label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSourceType("DONOR")}
                      aria-pressed={sourceType === "DONOR"}
                      className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                        sourceType === "DONOR"
                          ? "border-[#16A6A1] bg-[#E7F6F5] text-foreground ring-1 ring-[#16A6A1]"
                          : "border-border bg-card text-muted-foreground hover:bg-muted/40"
                      }`}
                    >
                      <UserCheck className="size-4 text-[#16A6A1]" />
                      <span className="font-semibold text-foreground">
                        Individual Donor
                      </span>
                      <span className="text-[11px] leading-snug text-muted-foreground">
                        Voluntary donor, family, or community responder
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSourceType("ORGANIZATION")}
                      aria-pressed={sourceType === "ORGANIZATION"}
                      className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-xs transition-colors ${
                        sourceType === "ORGANIZATION"
                          ? "border-[#1769AA] bg-[#EEF5FC] text-foreground ring-1 ring-[#1769AA]"
                          : "border-border bg-card text-muted-foreground hover:bg-muted/40"
                      }`}
                    >
                      <Building2 className="size-4 text-[#1769AA]" />
                      <span className="font-semibold text-foreground">
                        Organization / Bank
                      </span>
                      <span className="text-[11px] leading-snug text-muted-foreground">
                        Blood bank, NGO, hospital, or donor society
                      </span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fulfill-name" className="text-xs">
                    {sourceType === "DONOR"
                      ? "Donor Name (Optional)"
                      : "Organization / Blood Bank Name (Optional)"}
                  </Label>
                  <Input
                    id="fulfill-name"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    placeholder={
                      sourceType === "DONOR"
                        ? "e.g., Rohan Verma (Voluntary Donor)"
                        : "e.g., Red Cross Blood Centre / Rotary Club"
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fulfill-notes" className="text-xs">
                    Confirmation Note (Optional)
                  </Label>
                  <Textarea
                    id="fulfill-notes"
                    rows={2}
                    value={receivedNotes}
                    onChange={(e) => setReceivedNotes(e.target.value)}
                    placeholder="e.g., Received 2 units and verified at hospital blood bank."
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFulfillTarget(null)}
                >
                  {t.common.cancel}
                </Button>
                <Button
                  type="submit"
                  disabled={savingFulfillment}
                  className="bg-[#16A6A1] text-white hover:bg-[#16A6A1]/90"
                >
                  {savingFulfillment
                    ? t.common.loading
                    : "Confirm Blood Received"}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
