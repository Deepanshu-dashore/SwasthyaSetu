"use client"

import * as React from "react"
import Link from "next/link"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Droplets,
  FileText,
  QrCode,
  ShieldCheck,
  Upload,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { AppShell } from "@/components/app-shell"
import { QrCodePreview } from "@/components/qr-code-preview"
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
  BLOOD_GROUP_LABELS,
  type AuditLog,
  type EmergencyRequest,
  type HealthPassport,
  type MedicalRecord,
  type PatientProfile,
} from "@/lib/types"

export default function DashboardPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [records, setRecords] = React.useState<MedicalRecord[]>([])
  const [passport, setPassport] = React.useState<HealthPassport | null>(null)
  const [requests, setRequests] = React.useState<EmergencyRequest[]>([])
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([])
  const [metric, setMetric] = React.useState<"fastingGlucose" | "hemoglobin" | "systolicBp">(
    "fastingGlucose"
  )
  const [origin, setOrigin] = React.useState("")
  const [nowMs, setNowMs] = React.useState(0)

  React.useEffect(() => {
    let active = true
    async function loadDashboard() {
      const [pRes, rRes, passRes, erRes, audRes] = await Promise.all([
        fetch("/api/patients/me"),
        fetch("/api/medical-records"),
        fetch("/api/passport"),
        fetch("/api/emergency-requests"),
        fetch("/api/audit-logs"),
      ])
      if (!active) return
      setOrigin(window.location.origin)
      setNowMs(Date.now())
      if (pRes.ok) {
        const d = await pRes.json()
        setProfile(d.profile)
      }
      if (rRes.ok) {
        const d = await rRes.json()
        setRecords(d.records || [])
      }
      if (passRes.ok) {
        const d = await passRes.json()
        setPassport(d.passport)
      }
      if (erRes.ok) {
        const d = await erRes.json()
        setRequests(d.requests || [])
      }
      if (audRes.ok) {
        const d = await audRes.json()
        setAuditLogs(d.auditLogs || [])
      }
    }
    void loadDashboard()
    return () => {
      active = false
    }
  }, [])

  const passportActive =
    passport &&
    !passport.revokedAt &&
    nowMs > 0 &&
    new Date(passport.expiresAt).getTime() > nowMs

  const activeEmergencyCount = requests.filter(
    (r) => r.status === "OPEN" || r.status === "IN_PROGRESS"
  ).length

  const verifyUrl =
    passport && origin
      ? `${origin}/passport/verify/${passport.activeDemoToken}`
      : passport
        ? `/passport/verify/${passport.activeDemoToken}`
        : ""

  const metricConfig = {
    fastingGlucose: {
      label: language === "hi" ? "फास्टिंग ग्लूकोज़ (mg/dL)" : "Fasting Glucose (mg/dL)",
      color: "#1769AA",
    },
    hemoglobin: {
      label: language === "hi" ? "हीमोग्लोबिन (g/dL)" : "Hemoglobin (g/dL)",
      color: "#16A6A1",
    },
    systolicBp: {
      label: language === "hi" ? "सिस्टोलिक BP (mmHg)" : "Systolic BP (mmHg)",
      color: "#2E90FA",
    },
  }

  return (
    <AppShell
      pageTitle={`${t.dashboard.welcome}, ${profile?.fullName.split(" (")[0] || "Aarav Sharma"}`}
      pageSubtitle={t.dashboard.overviewSubtitle}
      actions={
        <>
          <Link
            href="/records"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Upload className="size-3.5 text-[#1769AA]" />
            {t.common.uploadRecord}
          </Link>
          <Link
            href="/passport"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1769AA] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1769AA]/90"
          >
            <QrCode className="size-3.5" />
            {t.common.viewPassport}
          </Link>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>{t.dashboard.bloodAndAllergy}</span>
              <AlertTriangle className="size-4 text-amber-600" />
            </CardDescription>
            <CardTitle className="flex items-baseline gap-2 text-2xl font-bold text-[#172B4D] dark:text-foreground">
              <span>
                {profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"}
              </span>
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-[10px] font-medium text-amber-800"
              >
                {t.common.patientReported}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {profile?.allergies.length ?? 0}{" "}
              {language === "hi" ? "दर्ज एलर्जी" : "reported allergies"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>{t.dashboard.activePassport}</span>
              <ShieldCheck className="size-4 text-[#16A6A1]" />
            </CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold">
              <span>
                {passportActive
                  ? language === "hi"
                    ? "सक्रिय"
                    : "Active"
                  : language === "hi"
                    ? "निष्क्रिय"
                    : "Revoked"}
              </span>
              <Badge
                className={
                  passportActive
                    ? "bg-[#E7F6F5] text-[#0E6F6B] hover:bg-[#E7F6F5]"
                    : "bg-destructive/10 text-destructive"
                }
              >
                {passportActive ? "QR Ready" : "Inactive"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {passport
                ? `${passport.accessCount} ${language === "hi" ? "सत्यापित एक्सेस" : "verified scan(s) logged"}`
                : "Generate your emergency QR"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>{t.dashboard.recordsCount}</span>
              <FileText className="size-4 text-[#1769AA]" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{records.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/records"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1769AA] hover:underline"
            >
              <span>
                {language === "hi" ? "दस्तावेज़ देखें या अपलोड करें" : "Manage & OCR confirm"}
              </span>
              <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>{t.dashboard.activeRequests}</span>
              <Droplets className="size-4 text-[#D92D20]" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {activeEmergencyCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/emergency/requests"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1769AA] hover:underline"
            >
              <span>
                {language === "hi" ? "रक्त ट्रिगर और स्थिति ट्रैक करें" : "Track blood triggers & status"}
              </span>
              <ArrowRight className="size-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-2">
          <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Activity className="size-4 text-[#1769AA]" />
                {t.dashboard.vitalsTitle}
              </CardTitle>
              <CardDescription className="text-xs">
                {t.dashboard.vitalsSubtitle}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["fastingGlucose", language === "hi" ? "शुगर" : "Glucose"],
                  ["hemoglobin", language === "hi" ? "हीमोग्लोबिन" : "Hemoglobin"],
                  ["systolicBp", "BP"],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  type="button"
                  size="xs"
                  variant={metric === key ? "default" : "outline"}
                  onClick={() => setMetric(key)}
                  className={
                    metric === key
                      ? "bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                      : ""
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={profile?.vitalsHistory || []}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="swasthyaChartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={metricConfig[metric].color}
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="95%"
                        stopColor={metricConfig[metric].color}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: "#52637D" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#52637D" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      borderColor: "#DDE5F0",
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    name={metricConfig[metric].label}
                    stroke={metricConfig[metric].color}
                    strokeWidth={2.2}
                    fill="url(#swasthyaChartFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">
                {t.nav.healthPassport}
              </CardTitle>
              <Badge className="bg-[#1769AA] text-white">
                {profile ? BLOOD_GROUP_LABELS[profile.bloodGroup] : "B+"}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "QR में कोई मेडिकल डेटा नहीं है—केवल सत्यापित टोकन लिंक है।"
                : "QR holds a revocable token URL only—no raw medical data embedded."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="flex flex-1 items-center gap-3.5">
              <div className="shrink-0">
                <QrCodePreview
                  value={verifyUrl}
                  size={132}
                  disabled={!passportActive}
                />
              </div>
              <div className="flex min-h-[132px] min-w-0 flex-1 flex-col items-center justify-center gap-2.5 rounded-lg bg-[#F5F8FC] px-3 py-3 text-center text-xs dark:bg-muted/40">
                <div className="w-full">
                  <p className="text-[11px] text-muted-foreground">
                    {language === "hi" ? "सत्यापन पिन" : "Responder PIN"}
                  </p>
                  <p className="font-mono text-sm font-bold tracking-wider text-foreground">
                    {passport?.verificationPin || "4829"}
                  </p>
                </div>
                <div className="h-px w-full bg-border/70" />
                <div className="w-full min-w-0">
                  <p className="text-[11px] text-muted-foreground">
                    {language === "hi" ? "आपातकालीन संपर्क" : "Primary Contact"}
                  </p>
                  <p className="truncate font-semibold text-foreground">
                    {profile?.contacts.find((c) => c.isPrimary)?.name || "Priya Sharma"}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid w-full grid-cols-2 gap-2">
              <Link
                href="/passport"
                className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted"
              >
                {language === "hi" ? "प्रबंधित करें" : "Manage QR"}
              </Link>
              {passport && passportActive ? (
                <Link
                  href={`/passport/verify/${passport.activeDemoToken}`}
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-[#16A6A1] px-2.5 text-xs font-medium text-white hover:bg-[#16A6A1]/90"
                >
                  {language === "hi" ? "स्कैन डेमो" : "Responder View"}
                </Link>
              ) : (
                <Link
                  href="/passport"
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-[#1769AA] px-2.5 text-xs font-medium text-white"
                >
                  {language === "hi" ? "नया बनाएं" : "Generate"}
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                {t.dashboard.recentRecords}
              </CardTitle>
              <CardDescription className="text-xs">
                {language === "hi"
                  ? "OCR सत्यापित दस्तावेज़ और AI व्याख्या शॉर्टकट"
                  : "OCR-confirmed documents with one-click AI explanation"}
              </CardDescription>
            </div>
            <Link
              href="/records"
              className="text-xs font-medium text-[#1769AA] hover:underline"
            >
              {t.dashboard.viewAll}
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {records.slice(0, 3).map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {rec.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {rec.recordDate} • {rec.hospitalOrLab}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">
                    {rec.category.replace("_", " ")}
                  </Badge>
                  <Link
                    href={`/assistant/reports?recordId=${rec.id}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#1769AA]/25 px-2 text-xs font-medium text-[#1769AA] hover:bg-[#1769AA]/10"
                  >
                    <Bot className="size-3" />
                    <span className="hidden sm:inline">AI</span>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                {t.dashboard.recentAudit}
              </CardTitle>
              <CardDescription className="text-xs">
                {language === "hi"
                  ? "सभी संवेदनशील दस्तावेज़ और QR एक्सेस लॉग किए जाते हैं"
                  : "Sensitive access, consent, and QR scans are audit-logged"}
              </CardDescription>
            </div>
            <Link
              href="/settings/security"
              className="text-xs font-medium text-[#1769AA] hover:underline"
            >
              {t.dashboard.viewAll}
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {auditLogs.slice(0, 4).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] font-medium">
                      {log.action}
                    </Badge>
                    <span className="truncate font-medium text-foreground">
                      {log.actorLabel}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{log.details}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
