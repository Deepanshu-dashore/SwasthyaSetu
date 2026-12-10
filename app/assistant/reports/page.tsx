"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "@/components/ui/sonner"
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Download,
  FilePenLine,
  FileText,
  HelpCircle,
  ShieldAlert,
  Sparkles,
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
import type { AIAnalysis, LanguageCode, MedicalRecord } from "@/lib/types"

/** Escape HTML special characters before building downloadable report markup. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Build a self-contained UTF-8 HTML document for the explained medical report. */
function buildReportHtml(analysis: AIAnalysis): string {
  const findingsHtml = analysis.findings
    .map(
      (f) => `
      <div class="finding">
        <div class="finding-head">
          <strong>${escapeHtml(f.parameter)}</strong>
          <span class="badge badge-${escapeHtml(f.status.toLowerCase())}">${escapeHtml(f.status)}</span>
        </div>
        <div class="mono">${escapeHtml(f.value)}</div>
        <div class="muted">Ref: ${escapeHtml(f.normalRange)}</div>
        <p>${escapeHtml(f.explanation)}</p>
      </div>`
    )
    .join("")

  const questionsHtml = analysis.doctorQuestions
    .map((q) => `<li>${escapeHtml(q)}</li>`)
    .join("")

  const sourcesHtml = analysis.sources
    .map((s) => `<li>${escapeHtml(s)}</li>`)
    .join("")

  return `<!DOCTYPE html>
<html lang="${analysis.language === "hi" ? "hi" : "en"}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(analysis.subjectTitle)} - SwasthyaSetu Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #172B4D; background: #F5F8FC; margin: 0; padding: 32px 16px; }
    .container { max-width: 780px; margin: 0 auto; background: #fff; border: 1px solid #DDE5F0; border-radius: 12px; padding: 28px; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    h2 { font-size: 15px; margin: 22px 0 10px; color: #1769AA; }
    .meta { font-size: 12px; color: #52637D; margin-bottom: 18px; }
    .summary { background: #F5F8FC; padding: 14px; border-radius: 8px; line-height: 1.55; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
    .finding { border: 1px solid #DDE5F0; border-radius: 8px; padding: 12px; font-size: 13px; }
    .finding-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; }
    .badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #FEF3C7; color: #92400E; }
    .badge-normal { background: #D1FAE5; color: #065F46; }
    .badge-high { background: #FFE4E6; color: #9F1239; }
    .mono { font-family: ui-monospace, monospace; font-size: 13px; margin-bottom: 2px; }
    .muted { font-size: 11px; color: #52637D; margin-bottom: 6px; }
    .finding p { margin: 0; color: #52637D; line-height: 1.45; }
    ol, ul { margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.6; }
    .notice { margin-top: 22px; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 12px 14px; font-size: 12px; color: #78350F; }
    @media print { body { background: #fff; padding: 0; } .container { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="container">
    <h1>${escapeHtml(analysis.subjectTitle)}</h1>
    <div class="meta">SwasthyaSetu Report Summary • ${analysis.language === "hi" ? "हिन्दी" : "English"} • ${escapeHtml(new Date(analysis.createdAt).toLocaleString())}</div>
    <h2>${analysis.language === "hi" ? "सरल भाषा में सारांश" : "Plain-Language Summary"}</h2>
    <div class="summary">${escapeHtml(analysis.summary)}</div>
    <h2>${analysis.language === "hi" ? "प्रमुख निष्कर्ष" : "Key Findings & Terminology"}</h2>
    <div class="grid">${findingsHtml}</div>
    <h2>${analysis.language === "hi" ? "डॉक्टर से पूछने योग्य प्रश्न" : "Questions to Discuss With Your Doctor"}</h2>
    <ol>${questionsHtml}</ol>
    <div class="notice">
      <strong>Limitations &amp; Doctor Referral:</strong> ${escapeHtml(analysis.limitations)}
      <ul>${sourcesHtml}</ul>
    </div>
  </div>
</body>
</html>`
}

function ReportExplainerInner() {
  const searchParams = useSearchParams()
  const initialRecordId = searchParams.get("recordId")
  const { language, t } = useLanguage()

  const [records, setRecords] = React.useState<MedicalRecord[]>([])
  const [analyses, setAnalyses] = React.useState<AIAnalysis[]>([])
  const [selectedRecordId, setSelectedRecordId] = React.useState<string>("custom")
  const [docTitle, setDocTitle] = React.useState("CBC & Glycemic Panel (Sample)")
  const [confirmedText, setConfirmedText] = React.useState(
    "Hemoglobin: 14.5 g/dL (Ref: 13.0 - 17.0 g/dL)\nFasting Blood Glucose: 105 mg/dL (Ref: 70 - 99 mg/dL)\nVitamin D (25-OH): 19 ng/mL (Ref: 30 - 100 ng/mL)\nPlatelet Count: 2.45 lakhs/cumm"
  )
  const [outputLangOverride, setOutputLangOverride] =
    React.useState<LanguageCode | null>(null)
  const outputLang = outputLangOverride ?? language
  const [consentAccepted, setConsentAccepted] = React.useState(false)
  const [activeAnalysis, setActiveAnalysis] = React.useState<AIAnalysis | null>(
    null
  )
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    async function load() {
      const [recRes, aiRes, profRes] = await Promise.all([
        fetch("/api/medical-records"),
        fetch("/api/ai/analyses"),
        fetch("/api/patients/me"),
      ])
      if (recRes.ok) {
        const d = await recRes.json()
        const list: MedicalRecord[] = d.records || []
        setRecords(list)
        if (initialRecordId) {
          const found = list.find((r) => r.id === initialRecordId)
          if (found) {
            setSelectedRecordId(found.id)
            setDocTitle(found.title)
            setConfirmedText(found.extractedText)
          }
        }
      }
      if (aiRes.ok) {
        const d = await aiRes.json()
        const list: AIAnalysis[] = d.analyses || []
        setAnalyses(list)
        if (list.length > 0) setActiveAnalysis(list[0])
      }
      if (profRes.ok) {
        const p = await profRes.json()
        if (p.profile?.aiConsentGranted) {
          setConsentAccepted(true)
        }
      }
    }
    load()
  }, [initialRecordId])

  function handleSelectRecord(val: string) {
    setSelectedRecordId(val)
    if (val === "custom") return
    const rec = records.find((r) => r.id === val)
    if (rec) {
      setDocTitle(rec.title)
      setConfirmedText(rec.extractedText)
    }
  }

  async function handleExplain(e: React.FormEvent) {
    e.preventDefault()
    if (!consentAccepted) {
      toast.error(
        "Please accept the explicit AI consent checkbox before processing."
      )
      return
    }
    if (confirmedText.trim().length < 10) {
      toast.error("Provide at least 10 characters of confirmed medical text.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/ai/explain-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordId: selectedRecordId === "custom" ? null : selectedRecordId,
          title: docTitle.trim() || "Medical Report",
          confirmedText: confirmedText.trim(),
          language: outputLang,
          consentAccepted: true,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "Failed to generate explanation.")
        return
      }
      const data = await res.json()
      setActiveAnalysis(data.analysis)
      setAnalyses((prev) => [data.analysis, ...prev])
      toast.success("AI explanation generated with clinical safety notices.")
    } finally {
      setLoading(false)
    }
  }

  function handleDownloadReport() {
    if (!activeAnalysis) return
    const slug =
      activeAnalysis.subjectTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "medical-report"
    const html = buildReportHtml(activeAnalysis)
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${slug}-explained.html`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success(
      language === "hi" ? "रिपोर्ट डाउनलोड हो गई।" : "Report downloaded."
    )
  }

  return (
    <AppShell
      pageTitle={t.nav.reportExplainer}
      pageSubtitle={
        language === "hi"
          ? "पुष्ट की गई रिपोर्ट की सरल हिंदी या अंग्रेज़ी व्याख्या।"
          : "Plain-language lab report breakdown in English and Hindi."
      }
    >
      <SafetyBanner
        tone="warning"
        title={
          language === "hi"
            ? "स्पष्ट सहमति और AI सीमाएं"
            : "Explicit Consent & AI Limitations"
        }
        message={
          language === "hi"
            ? "AI व्याख्या के लिए आपकी सहमति आवश्यक है। यह चिकित्सा निदान नहीं है—हमेशा डॉक्टर से पुष्टि करें।"
            : "Consent is required before AI processing. Educational summary only—not a medical diagnosis."
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <Card className="border-border bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Bot className="size-4 text-[#1769AA]" />
                {language === "hi"
                  ? "रिपोर्ट चुनें या पाठ दर्ज करें"
                  : "Select Record or Paste Confirmed Text"}
              </CardTitle>
              <CardDescription className="text-xs">
                Choose a saved record or paste report text.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleExplain} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Source Medical Record</Label>
                  <Select
                    value={selectedRecordId}
                    onValueChange={(v) => {
                      if (v) handleSelectRecord(v)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custom">
                        Custom / Sample Text Input
                      </SelectItem>
                      {records.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="rep-title" className="text-xs">
                      Report Title
                    </Label>
                    <Input
                      id="rep-title"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Output Language</Label>
                    <Select
                      value={outputLang}
                      onValueChange={(v) => {
                        if (v) setOutputLangOverride(v as LanguageCode)
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rep-text" className="text-xs">
                    Confirmed Report Text
                  </Label>
                  <Textarea
                    id="rep-text"
                    rows={6}
                    value={confirmedText}
                    onChange={(e) => setConfirmedText(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#1769AA]/25 bg-[#EEF5FC] p-3 text-xs dark:bg-sky-950/30">
                  <Checkbox
                    checked={consentAccepted}
                    onCheckedChange={(c) => setConsentAccepted(Boolean(c))}
                  />
                  <span className="leading-snug text-foreground">
                    {language === "hi"
                      ? "मैं स्पष्ट सहमति देता/देती हूँ कि इस पुष्ट किए गए दस्तावेज़ पाठ को सरल AI व्याख्या के लिए प्रोसेस किया जाए (लॉग में सहेजा नहीं जाएगा)।"
                      : "I explicitly consent to processing this confirmed text via AI for educational explanation. Raw document text is not stored in logs."}
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                >
                  <Sparkles className="mr-1.5 size-4" />
                  {loading
                    ? t.common.loading
                    : language === "hi"
                      ? "सरल व्याख्या प्राप्त करें"
                      : "Explain Report in Simple Language"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">
                Saved Explanation History ({analyses.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analyses.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveAnalysis(item)}
                  className={`flex w-full items-center justify-between rounded-lg border p-2.5 text-left text-xs transition-colors ${
                    activeAnalysis?.id === item.id
                      ? "border-[#1769AA] bg-[#EEF5FC] dark:bg-sky-950/40"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.subjectTitle}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.language.toUpperCase()} •{" "}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <FileText className="size-3.5 shrink-0 text-[#1769AA]" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-7">
          {activeAnalysis ? (
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base font-semibold">
                        {activeAnalysis.subjectTitle}
                      </CardTitle>
                      <Badge variant="outline" className="text-[11px]">
                        {activeAnalysis.mode === "GEMINI_LIVE"
                          ? "Gemini API Live"
                          : "Offline / Demo Fallback"}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      Language: {activeAnalysis.language === "hi" ? "हिन्दी" : "English"} •{" "}
                      {new Date(activeAnalysis.createdAt).toLocaleString()}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadReport}
                      className="gap-1.5 text-xs"
                    >
                      <Download className="size-3.5 text-[#1769AA]" />
                      {language === "hi" ? "रिपोर्ट डाउनलोड करें" : "Download Report"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled
                      title={
                        language === "hi"
                          ? "रिपोर्ट अपडेट सुविधा जल्द आ रही है"
                          : "Update Report coming soon"
                      }
                      className="gap-1.5 text-xs"
                    >
                      <FilePenLine className="size-3.5" />
                      {language === "hi" ? "रिपोर्ट अपडेट करें" : "Update Report"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="space-y-1.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <CheckCircle2 className="size-4 text-[#16A6A1]" />
                    {activeAnalysis.language === "hi"
                      ? "सरल भाषा में सारांश"
                      : "Plain-Language Summary"}
                  </h3>
                  <p className="rounded-lg bg-[#F5F8FC] p-3.5 text-sm leading-relaxed text-foreground dark:bg-muted/40">
                    {activeAnalysis.summary}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-foreground">
                    {activeAnalysis.language === "hi"
                      ? "प्रमुख निष्कर्ष एवं चिकित्सा शब्द"
                      : "Key Findings & Terminology"}
                  </h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {activeAnalysis.findings.map((f, idx) => (
                      <div
                        key={`${f.parameter}-${idx}`}
                        className="rounded-lg border border-border p-3 text-xs"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {f.parameter}
                          </span>
                          <Badge
                            className={
                              f.status === "NORMAL"
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                                : f.status === "HIGH"
                                  ? "bg-rose-100 text-rose-800 hover:bg-rose-100"
                                  : "bg-amber-100 text-amber-800 hover:bg-amber-100"
                            }
                          >
                            {f.status}
                          </Badge>
                        </div>
                        <p className="font-mono text-foreground">{f.value}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Ref: {f.normalRange}
                        </p>
                        <p className="mt-1.5 leading-snug text-muted-foreground">
                          {f.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <HelpCircle className="size-4 text-[#1769AA]" />
                    {activeAnalysis.language === "hi"
                      ? "डॉक्टर से पूछने योग्य प्रश्न"
                      : "Questions to Discuss With Your Doctor"}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-foreground">
                    {activeAnalysis.doctorQuestions.map((q, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-md border border-border px-3 py-2"
                      >
                        <span className="font-semibold text-[#1769AA]">
                          {idx + 1}.
                        </span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs dark:border-amber-900 dark:bg-amber-950/30">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-950 dark:text-amber-200">
                    <ShieldAlert className="size-4" />
                    Limitations & Doctor Referral
                  </div>
                  <p className="text-amber-900 dark:text-amber-100">
                    {activeAnalysis.limitations}
                  </p>
                  <div className="pt-1">
                    <span className="flex items-center gap-1 font-semibold text-amber-950 dark:text-amber-200">
                      <BookOpen className="size-3.5" />
                      Reference Sources:
                    </span>
                    <ul className="mt-1 list-disc pl-4 text-[11px] text-amber-900 dark:text-amber-200">
                      {activeAnalysis.sources.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-border p-12 text-center text-sm text-muted-foreground">
              Select a record and run an explanation to see structured results.
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  )
}

export default function ReportExplainerPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-sm text-muted-foreground">
          Loading AI Report Explainer...
        </div>
      }
    >
      <ReportExplainerInner />
    </React.Suspense>
  )
}
