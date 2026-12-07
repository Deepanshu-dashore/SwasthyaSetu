"use client"

import * as React from "react"
import Link from "next/link"
import { useDropzone } from "react-dropzone"
import { toast } from "@/components/ui/sonner"
import {
  Bot,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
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
import type { MedicalRecord, RecordCategory } from "@/lib/types"

const SAMPLE_OCR_PRESETS = [
  {
    label: "Sample Thyroid & Lipid Panel",
    title: "Thyroid Profile (TSH) & Lipid Check",
    category: "LAB_REPORT" as RecordCategory,
    hospitalOrLab: "Apollo Diagnostics (Sample)",
    fileName: "thyroid_lipid_sample.pdf",
    text: "THYROID & LIPID PANEL - SYNTHETIC SAMPLE\nTSH (Ultrasensitive): 3.4 uIU/mL (Ref: 0.4 - 4.2 uIU/mL) - Normal\nTotal Cholesterol: 184 mg/dL (Desirable: < 200 mg/dL)\nLDL Cholesterol: 112 mg/dL (Optimal: < 100 mg/dL)\nHemoglobin: 14.2 g/dL (Ref: 13.0 - 17.0 g/dL)",
  },
  {
    label: "Sample General Prescription",
    title: "Seasonal Allergy & Cough Prescription",
    category: "PRESCRIPTION" as RecordCategory,
    hospitalOrLab: "City Health Clinic (Sample)",
    fileName: "allergy_rx_sample.jpg",
    text: "OUTPATIENT PRESCRIPTION - SYNTHETIC SAMPLE\n1. Tab. Cetirizine 10 mg — 1 tablet at bedtime for 5 days\n2. Steam inhalation twice daily\nAllergy Alert: Avoid Penicillin group antibiotics.",
  },
]

export default function MedicalRecordsPage() {
  const { language, t } = useLanguage()
  const [records, setRecords] = React.useState<MedicalRecord[]>([])
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL")

  // Upload & OCR confirmation state
  const [title, setTitle] = React.useState("")
  const [category, setCategory] = React.useState<RecordCategory>("LAB_REPORT")
  const [hospitalOrLab, setHospitalOrLab] = React.useState("")
  const [recordDate, setRecordDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  )
  const [fileName, setFileName] = React.useState("")
  const [mimeType, setMimeType] = React.useState("application/pdf")
  const [extractedText, setExtractedText] = React.useState("")
  const [ocrConfirmed, setOcrConfirmed] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  // Detail modal state
  const [selectedRecord, setSelectedRecord] = React.useState<MedicalRecord | null>(
    null
  )
  const [signedUrlNote, setSignedUrlNote] = React.useState<string>("")

  const loadRecords = React.useCallback(async () => {
    const res = await fetch("/api/medical-records")
    if (res.ok) {
      const data = await res.json()
      setRecords(data.records || [])
    }
  }, [])

  React.useEffect(() => {
    let active = true
    fetch("/api/medical-records")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setRecords(data.records || [])
      })
      .catch(() => { })
    return () => {
      active = false
    }
  }, [])

  const onDrop = React.useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setFileName(file.name)
    setMimeType(file.type || "application/pdf")
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "))
    }
    setOcrConfirmed(false)

    if (file.type.startsWith("text/")) {
      file.text().then((txt) => {
        setExtractedText(txt.slice(0, 6000))
        toast.info("Text extracted from file. Please review and confirm below.")
      })
    } else {
      setExtractedText(
        [
          `[OCR DRAFT EXTRACTED FROM: ${file.name}]`,
          "Patient: Demo Patient (Synthetic)",
          `Date: ${new Date().toISOString().slice(0, 10)}`,
          "Hemoglobin: 14.1 g/dL (Ref: 13.0 - 17.0)",
          "Fasting Blood Glucose: 102 mg/dL (Ref: 70 - 99)",
          "Notes: Please verify and correct any OCR misreads before saving.",
        ].join("\n")
      )
      toast.info(
        "Simulated OCR extraction complete. Confirm or edit text before saving."
      )
    }
  }, [title])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    accept: {
      "application/pdf": [".pdf"],
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
      "text/plain": [".txt"],
    },
  })

  function applySamplePreset(preset: (typeof SAMPLE_OCR_PRESETS)[number]) {
    setTitle(preset.title)
    setCategory(preset.category)
    setHospitalOrLab(preset.hospitalOrLab)
    setFileName(preset.fileName)
    setExtractedText(preset.text)
    setOcrConfirmed(false)
    toast.info("Loaded sample OCR draft. Review and confirm text to save.")
  }

  async function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !extractedText.trim()) {
      toast.error("Provide a document title and extracted text.")
      return
    }
    if (!ocrConfirmed) {
      toast.error("Please confirm the OCR-extracted text before saving.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/medical-records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          fileName: fileName || "uploaded_document.pdf",
          mimeType,
          language,
          recordDate,
          hospitalOrLab: hospitalOrLab.trim() || "Patient Uploaded",
          extractedText: extractedText.trim(),
          ocrConfirmed: true,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "Could not save medical record.")
        return
      }
      toast.success("Medical record saved securely to private storage.")
      setTitle("")
      setHospitalOrLab("")
      setFileName("")
      setExtractedText("")
      setOcrConfirmed(false)
      await loadRecords()
    } finally {
      setSaving(false)
    }
  }

  async function handleInspectRecord(id: string) {
    const res = await fetch(`/api/medical-records/${id}`)
    if (!res.ok) {
      toast.error("Failed to retrieve record")
      return
    }
    const data = await res.json()
    setSelectedRecord(data.record)
    setSignedUrlNote(data.shortLivedUrlNote || "")
  }

  async function handleDeleteRecord(id: string) {
    const res = await fetch(`/api/medical-records/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Record deleted.")
      setSelectedRecord(null)
      await loadRecords()
    }
  }

  const filteredRecords = records.filter((r) => {
    const matchesCategory =
      categoryFilter === "ALL" || r.category === categoryFilter
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.hospitalOrLab.toLowerCase().includes(q)
    return matchesCategory && matchesSearch
  })

  return (
    <AppShell
      pageTitle={t.nav.medicalRecords}
      pageSubtitle={
        language === "hi"
          ? "प्रिस्क्रिप्शन, लैब रिपोर्ट और डिस्चार्ज समरी अपलोड करें—सहेजने से पहले OCR पाठ की पुष्टि अनिवार्य है।"
          : "Upload prescriptions, lab reports, and summaries. Private storage with mandatory OCR text confirmation."
      }
    >
      <SafetyBanner
        title={language === "hi" ? "OCR सटीकता और गोपनीयता सुरक्षा" : "OCR Accuracy & Private Storage"}
        message={
          language === "hi"
            ? "OCR में त्रुटियां हो सकती हैं—सहेजने से पहले निकाले गए पाठ की समीक्षा और पुष्टि करें। दस्तावेज़ सार्वजनिक URL पर साझा नहीं किए जाते।"
            : "Automated OCR can misread handwriting or lab units. Always review and confirm extracted text before saving. Files use private bucket paths and short-lived signed access."
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <UploadCloud className="size-4 text-[#1769AA]" />
              {language === "hi" ? "नया मेडिकल दस्तावेज़ जोड़ें" : "Upload & Confirm Document"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "फ़ाइल चुनें या त्वरित डेमो के लिए नमूना रिपोर्ट लोड करें।"
                : "Drag and drop a PDF/image or load a synthetic sample report."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveRecord} className="space-y-4">
              <div
                {...getRootProps()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-colors ${isDragActive
                    ? "border-[#1769AA] bg-[#EEF5FC]"
                    : "border-border bg-[#F5F8FC] hover:border-[#1769AA]/60 dark:bg-muted/30"
                  }`}
              >
                <input {...getInputProps()} />
                <UploadCloud className="mx-auto mb-2 size-7 text-[#1769AA]" />
                <p className="text-xs font-medium text-foreground">
                  {fileName
                    ? `Selected: ${fileName}`
                    : language === "hi"
                      ? "फ़ाइल यहाँ खींचें या क्लिक करें (PDF, JPG, PNG, TXT)"
                      : "Drag & drop file here, or click to browse"}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {language === "hi"
                    ? "निजी बकेट सिमुलेशन • कोई सार्वजनिक लिंक नहीं"
                    : "Private bucket storage • No public URL exposure"}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_OCR_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => applySamplePreset(preset)}
                    className="gap-1 text-[11px]"
                  >
                    <Sparkles className="size-3 text-[#16A6A1]" />
                    {preset.label}
                  </Button>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-title" className="text-xs">
                  {language === "hi" ? "दस्तावेज़ का शीर्षक" : "Document Title"}
                </Label>
                <Input
                  id="rec-title"
                  placeholder="e.g., Complete Blood Count (Dec 2026)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {language === "hi" ? "श्रेणी" : "Category"}
                  </Label>
                  <Select
                    value={category}
                    onValueChange={(val) => {
                      if (val) setCategory(val as RecordCategory)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LAB_REPORT">Lab Report</SelectItem>
                      <SelectItem value="PRESCRIPTION">Prescription</SelectItem>
                      <SelectItem value="DISCHARGE_SUMMARY">
                        Discharge Summary
                      </SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rec-date" className="text-xs">
                    {language === "hi" ? "दस्तावेज़ तिथि" : "Document Date"}
                  </Label>
                  <Input
                    id="rec-date"
                    type="date"
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-lab" className="text-xs">
                  {language === "hi" ? "अस्पताल या लैब का नाम" : "Hospital / Lab Name"}
                </Label>
                <Input
                  id="rec-lab"
                  placeholder="e.g., CityCare Diagnostics (Sample)"
                  value={hospitalOrLab}
                  onChange={(e) => setHospitalOrLab(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="rec-ocr" className="text-xs">
                    {language === "hi"
                      ? "निकाला गया OCR पाठ (समीक्षा व संपादन करें)"
                      : "Extracted OCR Text (Review & Edit)"}
                  </Label>
                  <Badge variant="outline" className="text-[10px]">
                    Step 2: Confirm
                  </Badge>
                </div>
                <Textarea
                  id="rec-ocr"
                  rows={5}
                  placeholder="Extracted text will appear here for you to verify before saving..."
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-[#F5F8FC] p-3 text-xs dark:bg-muted/30">
                <Checkbox
                  checked={ocrConfirmed}
                  onCheckedChange={(checked) => setOcrConfirmed(Boolean(checked))}
                />
                <span className="leading-snug text-foreground">
                  {language === "hi"
                    ? "मैंने OCR से निकाले गए पाठ की समीक्षा की है और पुष्टि करता/करती हूँ कि यह दस्तावेज़ से मेल खाता है।"
                    : "I have reviewed the OCR-extracted text and confirm its accuracy before saving."}
                </span>
              </label>

              <Button
                type="submit"
                disabled={saving}
                className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
              >
                <CheckCircle2 className="mr-1.5 size-4" />
                {saving
                  ? t.common.loading
                  : language === "hi"
                    ? "पुष्टि करें और रिकॉर्ड सहेजें"
                    : "Confirm OCR & Save Record"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-3">
          <CardHeader className="space-y-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <CardTitle className="text-base font-semibold">
                  {language === "hi" ? "संग्रहीत मेडिकल रिकॉर्ड" : "Stored Medical Records"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {filteredRecords.length}{" "}
                  {language === "hi" ? "दस्तावेज़ मिले" : "document(s) organized by date"}
                </CardDescription>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
                <Input
                  placeholder={language === "hi" ? "खोजें..." : "Search records..."}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", "All"],
                  ["LAB_REPORT", "Lab Reports"],
                  ["PRESCRIPTION", "Prescriptions"],
                  ["DISCHARGE_SUMMARY", "Discharge"],
                  ["OTHER", "Other"],
                ] as const
              ).map(([cat, label]) => (
                <Button
                  key={cat}
                  type="button"
                  size="xs"
                  variant={categoryFilter === cat ? "default" : "outline"}
                  onClick={() => setCategoryFilter(cat)}
                  className={
                    categoryFilter === cat
                      ? "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                      : ""
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredRecords.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                No medical records match your current filter.
              </div>
            ) : (
              filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="size-4 shrink-0 text-[#1769AA]" />
                      <h3 className="min-w-0 break-words text-sm font-semibold text-foreground">
                        {rec.title}
                      </h3>
                      <Badge variant="secondary" className="text-[10px]">
                        {rec.category.replace("_", " ")}
                      </Badge>
                      {rec.ocrConfirmed ? (
                        <Badge
                          variant="outline"
                          className="border-[#16A6A1]/40 bg-[#E7F6F5] text-[10px] text-[#0E6F6B]"
                        >
                          OCR Confirmed
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {rec.recordDate} • {rec.hospitalOrLab} •{" "}
                      <span className="font-mono text-[11px]">{rec.fileName}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleInspectRecord(rec.id)}
                      className="gap-1 text-xs"
                    >
                      <Eye className="size-3.5" />
                      {language === "hi" ? "देखें" : "View"}
                    </Button>
                    <Link
                      href={`/assistant/reports?recordId=${rec.id}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md bg-[#16A6A1] px-2.5 text-xs font-medium text-white hover:bg-[#16A6A1]/90"
                    >
                      <Bot className="size-3.5" />
                      {language === "hi" ? "AI व्याख्या" : "Explain"}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(selectedRecord)}
        onOpenChange={(open) => {
          if (!open) setSelectedRecord(null)
        }}
      >
        <DialogContent className="sm:max-w-xl">
          {selectedRecord ? (
            <>
              <DialogHeader>
                <DialogTitle>{selectedRecord.title}</DialogTitle>
                <DialogDescription>
                  {selectedRecord.recordDate} • {selectedRecord.hospitalOrLab}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-[#1769AA]/20 bg-[#EEF5FC] px-3 py-2 text-[11px] text-[#172B4D]">
                  <Lock className="size-3.5 shrink-0 text-[#1769AA]" />
                  <span className="truncate font-mono">{signedUrlNote}</span>
                </div>

                <div>
                  <p className="mb-1 text-xs font-semibold text-muted-foreground">
                    Confirmed OCR Text
                  </p>
                  <pre className="max-h-64 overflow-y-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap text-foreground">
                    {selectedRecord.extractedText}
                  </pre>
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteRecord(selectedRecord.id)}
                    className="w-full gap-1 sm:w-auto"
                  >
                    <Trash2 className="size-3.5" />
                    Delete Record
                  </Button>
                  <Link
                    href={`/assistant/reports?recordId=${selectedRecord.id}`}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#1769AA] px-3 text-xs font-medium text-white hover:bg-[#1769AA]/90 sm:w-auto"
                  >
                    <Bot className="size-3.5" />
                    Open in AI Report Explainer
                  </Link>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
