"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "@/components/ui/sonner"
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Pill,
  Search,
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
import type { LanguageCode, MedicineInfoResult } from "@/lib/types"

const QUICK_MEDICINES = ["Metformin 500 mg", "Paracetamol", "Atorvastatin"]

export default function MedicineInfoPage() {
  const { language, t } = useLanguage()
  const [medicineName, setMedicineName] = React.useState("Metformin 500 mg")
  const [outputLangOverride, setOutputLangOverride] =
    React.useState<LanguageCode | null>(null)
  const outputLang = outputLangOverride ?? language
  const [consentAccepted, setConsentAccepted] = React.useState(false)
  const [result, setResult] = React.useState<MedicineInfoResult | null>(null)
  const [addedToHistory, setAddedToHistory] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    let active = true
    fetch("/api/patients/me")
      .then((r) => r.json())
      .then((d) => {
        if (active && d.profile?.aiConsentGranted) {
          setConsentAccepted(true)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function lookupMedicine(nameToQuery: string) {
    if (!consentAccepted) {
      toast.error("Please accept the explicit consent checkbox first.")
      return
    }
    if (nameToQuery.trim().length < 2) {
      toast.error("Enter a medicine name.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/ai/explain-medicine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicineName: nameToQuery.trim(),
          language: outputLang,
          consentAccepted: true,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "Lookup failed.")
        return
      }
      const d = await res.json()
      setResult(d.medicine)
      setAddedToHistory(Boolean(d.addedToMedications || d.medication))
      if (d.addedToMedications) {
        toast.success(
          `Added "${d.medicine.medicineName}" to Current Medications in Health History.`
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.medicineInfo}
      pageSubtitle={
        language === "hi"
          ? "दवा का उद्देश्य, सुरक्षित उपयोग और सामान्य दुष्प्रभाव।"
          : "Medication purpose, safe usage, and side effects."
      }
    >
      <SafetyBanner
        tone="warning"
        title={
          language === "hi"
            ? "दवा सुरक्षा चेतावनी"
            : "Medication Safety Notice"
        }
        message={
          language === "hi"
            ? "केवल शैक्षिक जानकारी। बिना डॉक्टर की सलाह के कोई दवा शुरू, बंद या खुराक न बदलें।"
            : "Educational information only. Do not start, stop, or adjust doses without a doctor's advice."
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Pill className="size-4 text-[#16A6A1]" />
              {language === "hi" ? "दवा खोजें" : "Look Up Medicine Information"}
            </CardTitle>
            <CardDescription className="text-xs">
              Select a medicine or search by name.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_MEDICINES.map((med) => (
                <Button
                  key={med}
                  type="button"
                  size="xs"
                  variant={medicineName === med ? "default" : "outline"}
                  onClick={() => setMedicineName(med)}
                  className={
                    medicineName === med
                      ? "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                      : ""
                  }
                >
                  {med}
                </Button>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="med-search" className="text-xs">
                Medicine Name <span className="text-[#D92D20]">*</span>
              </Label>
              <div className="relative">
                <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                <Input
                  id="med-search"
                  className="pl-8"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder="e.g., Metformin, Paracetamol, Atorvastatin"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Explanation Language</Label>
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

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#1769AA]/25 bg-[#EEF5FC] p-3 text-xs dark:bg-sky-950/30">
              <Checkbox
                checked={consentAccepted}
                onCheckedChange={(c) => setConsentAccepted(Boolean(c))}
              />
              <span className="leading-snug text-foreground">
                I understand this is educational information (not medical advice) and consent to AI-assisted lookup.{" "}
                <span className="text-[#D92D20]">*</span>
              </span>
            </label>

            <Button
              type="button"
              disabled={loading}
              onClick={() => lookupMedicine(medicineName)}
              className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
            >
              <Sparkles className="mr-1.5 size-4" />
              {loading
                ? t.common.loading
                : language === "hi"
                  ? "दवा की जानकारी देखें"
                  : "Get Structured Medicine Info"}
            </Button>
          </CardContent>
        </Card>

        <div className="lg:col-span-7">
          {result ? (
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg font-bold">
                      {result.medicineName}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Generic: {result.genericName} • {result.category}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {addedToHistory ? (
                      <Link
                        href="/history"
                        className="inline-flex items-center gap-1 rounded-md border border-[#16A6A1]/40 bg-[#E7F6F5] px-2.5 py-1 text-[11px] font-medium text-[#0E6F6B] hover:bg-[#E7F6F5]/80"
                      >
                        {language === "hi"
                          ? "स्वास्थ्य इतिहास में जोड़ा गया →"
                          : "In Current Medications →"}
                      </Link>
                    ) : null}
                    <Badge variant="outline" className="text-[11px]">
                      {result.mode === "GEMINI_LIVE"
                        ? "Gemini API Live"
                        : "Reference Fallback"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-5 text-xs">
                <div className="rounded-lg bg-[#F5F8FC] p-3.5 dark:bg-muted/40">
                  <p className="mb-1 font-semibold text-foreground">
                    {result.language === "hi" ? "मुख्य उपयोग" : "Purpose"}
                  </p>
                  <p className="text-sm leading-relaxed text-foreground">
                    {result.purpose}
                  </p>
                </div>

                <div className="rounded-lg border border-border p-3.5">
                  <p className="mb-1 font-semibold text-foreground">
                    {result.language === "hi"
                      ? "सुरक्षित उपयोग मार्गदर्शन"
                      : "Safe Usage Guidance"}
                  </p>
                  <p className="text-muted-foreground">
                    {result.howToTakeSafely}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-3.5">
                    <p className="mb-2 font-semibold text-foreground">
                      {result.language === "hi"
                        ? "सामान्य दुष्प्रभाव"
                        : "Common Side Effects"}
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                      {result.commonSideEffects.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/30">
                    <p className="mb-2 flex items-center gap-1 font-semibold text-amber-950 dark:text-amber-200">
                      <AlertTriangle className="size-3.5" />
                      {result.language === "hi"
                        ? "चेतावनियां व इंटरैक्शन"
                        : "Warnings & Interactions"}
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-amber-900 dark:text-amber-100">
                      {result.warningsAndInteractions.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg border border-border p-3.5">
                  <p className="mb-2 flex items-center gap-1 font-semibold text-foreground">
                    <HelpCircle className="size-3.5 text-[#1769AA]" />
                    {result.language === "hi"
                      ? "डॉक्टर या फार्मासिस्ट से पूछने योग्य प्रश्न"
                      : "Questions for Your Doctor / Pharmacist"}
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                    {result.questionsForDoctor.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1 font-semibold text-foreground">
                      <BookOpen className="size-3.5 text-[#1769AA]" />
                      Reliable References:
                    </span>
                    {result.references.map((ref) => (
                      <a
                        key={ref.url}
                        href={ref.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#1769AA] hover:underline"
                      >
                        {ref.label}
                        <ExternalLink className="size-3" />
                      </a>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground">
                  {result.disclaimer}
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="flex h-full min-h-72 flex-col items-center justify-center border-dashed border-border p-8 text-center">
              <Pill className="mb-3 size-9 text-[#16A6A1]/60" />
              <p className="text-sm font-medium text-foreground">
                {language === "hi"
                  ? "दवा का नाम चुनें और जानकारी प्राप्त करें"
                  : "Search or choose a medicine to view structured clinical reference details"}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Includes purpose, common side effects, allergy/interaction reminders, and links to MedlinePlus & CDSCO.
              </p>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  )
}
