"use client"

import * as React from "react"
import { toast } from "@/components/ui/sonner"
import { Lock, ShieldCheck } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { SafetyBanner } from "@/components/safety-banner"
import { useLanguage } from "@/components/language-provider"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import type { AuditLog, PatientProfile } from "@/lib/types"

export default function SecuritySettingsPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([])

  const load = React.useCallback(async () => {
    const [pRes, aRes] = await Promise.all([
      fetch("/api/patients/me"),
      fetch("/api/audit-logs"),
    ])
    if (pRes.ok) {
      const p = await pRes.json()
      setProfile(p.profile)
    }
    if (aRes.ok) {
      const a = await aRes.json()
      setAuditLogs(a.auditLogs || [])
    }
  }, [])

  React.useEffect(() => {
    let active = true
    Promise.all([fetch("/api/patients/me"), fetch("/api/audit-logs")])
      .then(async ([pRes, aRes]) => {
        if (!active) return
        if (pRes.ok) {
          const p = await pRes.json()
          setProfile(p.profile)
        }
        if (aRes.ok) {
          const a = await aRes.json()
          setAuditLogs(a.auditLogs || [])
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function toggleAiConsent(granted: boolean) {
    const res = await fetch("/api/patients/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiConsentGranted: granted }),
    })
    if (res.ok) {
      toast.success(
        granted ? "AI processing consent granted." : "AI processing consent revoked."
      )
      await load()
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.privacySecurity}
      pageSubtitle={
        language === "hi"
          ? "AI सहमति, टोकन सुरक्षा नियंत्रण और संपूर्ण एक्सेस ऑडिट लॉग।"
          : "Manage explicit AI consent, review data safeguards, and inspect the full security audit log."
      }
    >
      <SafetyBanner
        title="Privacy-by-Design Architecture"
        message="Passwords are never stored in patient profile tables; QR tokens are SHA-256 hashed before storage; sensitive medical record text is excluded from application audit logs; demo uses synthetic patient data only."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="size-4 text-[#16A6A1]" />
              Consent & Data Safeguards
            </CardTitle>
            <CardDescription className="text-xs">
              Control external AI processing permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div className="pr-3">
                <p className="font-semibold text-foreground">
                  External AI Document Consent
                </p>
                <p className="text-muted-foreground">
                  Required before running Report Explainer or Medicine Info.
                </p>
              </div>
              <Switch
                checked={Boolean(profile?.aiConsentGranted)}
                onCheckedChange={toggleAiConsent}
              />
            </div>

            <div className="space-y-2 rounded-lg bg-[#F5F8FC] p-3 dark:bg-muted/30">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Lock className="size-3.5 text-[#1769AA]" />
                Active Security Controls
              </div>
              <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                <li>SHA-256 hashed QR Health Passport tokens</li>
                <li>Separate responder PIN / override verification</li>
                <li>Ownership enforcement on medical record endpoints</li>
                <li>No raw document text stored in audit logs</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Full Security & Access Audit Log ({auditLogs.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Chronological record of profile updates, consent changes, record access, and QR passport scans.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {auditLogs.map((log) => (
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
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
