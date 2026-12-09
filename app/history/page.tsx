"use client"

import * as React from "react"
import { toast } from "@/components/ui/sonner"
import {
  AlertTriangle,
  HeartPulse,
  Pill,
  Plus,
  Stethoscope,
  Trash2,
} from "lucide-react"
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  AllergyItem,
  ConditionItem,
  MedicationItem,
  PatientProfile,
} from "@/lib/types"

export default function HealthHistoryPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)

  const [newAllergy, setNewAllergy] = React.useState("")
  const [newReaction, setNewReaction] = React.useState("")
  const [newSeverity, setNewSeverity] = React.useState<"MILD" | "MODERATE" | "SEVERE">(
    "MODERATE"
  )

  const [newCondition, setNewCondition] = React.useState("")
  const [newYear, setNewYear] = React.useState("2025")

  const [newMedName, setNewMedName] = React.useState("")
  const [newMedDose, setNewMedDose] = React.useState("")
  const [newMedFreq, setNewMedFreq] = React.useState("")

  React.useEffect(() => {
    fetch("/api/patients/me")
      .then((r) => r.json())
      .then((d) => setProfile(d.profile))
  }, [])

  async function persistUpdates(partial: Partial<PatientProfile>, successMsg: string) {
    const res = await fetch("/api/patients/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(partial),
    })
    if (!res.ok) {
      toast.error("Failed to save health history update")
      return
    }
    const data = await res.json()
    setProfile(data.profile)
    toast.success(successMsg)
  }

  function addAllergy(e: React.FormEvent) {
    e.preventDefault()
    if (!profile || !newAllergy.trim()) return
    const item: AllergyItem = {
      id: `alg-${Date.now()}`,
      substance: newAllergy.trim(),
      reaction: newReaction.trim() || "Reported adverse reaction",
      severity: newSeverity,
      verification: "PATIENT_REPORTED",
    }
    persistUpdates(
      { allergies: [item, ...profile.allergies] },
      "Allergy added (labeled Patient-Reported)."
    )
    setNewAllergy("")
    setNewReaction("")
  }

  function removeAllergy(id: string) {
    if (!profile) return
    persistUpdates(
      { allergies: profile.allergies.filter((a) => a.id !== id) },
      "Allergy removed."
    )
  }

  function addCondition(e: React.FormEvent) {
    e.preventDefault()
    if (!profile || !newCondition.trim()) return
    const item: ConditionItem = {
      id: `cond-${Date.now()}`,
      name: newCondition.trim(),
      diagnosedYear: newYear || "2025",
      status: "ACTIVE",
      verification: "PATIENT_REPORTED",
    }
    persistUpdates(
      { conditions: [item, ...profile.conditions] },
      "Condition recorded."
    )
    setNewCondition("")
  }

  function removeCondition(id: string) {
    if (!profile) return
    persistUpdates(
      { conditions: profile.conditions.filter((c) => c.id !== id) },
      "Condition removed."
    )
  }

  function addMedication(e: React.FormEvent) {
    e.preventDefault()
    if (!profile || !newMedName.trim()) return
    const item: MedicationItem = {
      id: `med-${Date.now()}`,
      name: newMedName.trim(),
      dosage: newMedDose.trim() || "As directed",
      frequency: newMedFreq.trim() || "Daily",
      prescribedFor: "Ongoing care",
      verification: "PATIENT_REPORTED",
    }
    persistUpdates(
      { medications: [item, ...profile.medications] },
      "Medication added."
    )
    setNewMedName("")
    setNewMedDose("")
    setNewMedFreq("")
  }

  function removeMedication(id: string) {
    if (!profile) return
    persistUpdates(
      { medications: profile.medications.filter((m) => m.id !== id) },
      "Medication removed."
    )
  }

  return (
    <AppShell
      pageTitle={t.nav.healthHistory}
      pageSubtitle={
        language === "hi"
          ? "एलर्जी, मौजूदा स्थितियां और दवाएं—प्रत्येक प्रविष्टि रोगी-दर्ज या चिकित्सक-सत्यापित के रूप में चिह्नित है।"
          : "Allergies, existing conditions, and active medications—clearly labeled Patient-Reported vs Clinician-Verified."
      }
    >
      <SafetyBanner
        title={language === "hi" ? "डेटा सत्यापन लेबलिंग" : "Clear Verification Labeling"}
        message={
          language === "hi"
            ? "स्वयं जोड़ी गई एलर्जी और दवाएं 'Patient-Reported' के रूप में चिह्नित होती हैं और आपके Emergency Health Passport में सिंक होती हैं।"
            : "Self-entered allergies, conditions, and medications are clearly tagged as Patient-Reported and automatically stay aligned with your Emergency Health Passport."
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <AlertTriangle className="size-4 text-amber-600" />
              {language === "hi" ? "एलर्जी (Allergies)" : "Reported Allergies"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "आपातकालीन स्थिति में प्रमुख चेतावनी के रूप में प्रदर्शित"
                : "Highlighted prominently on your Emergency Health Passport"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addAllergy} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder={
                    language === "hi"
                      ? "पदार्थ (जैसे, Penicillin / Sulfa)"
                      : "Substance (e.g., Sulfa)"
                  }
                  value={newAllergy}
                  onChange={(e) => setNewAllergy(e.target.value)}
                />
                <Input
                  placeholder={
                    language === "hi"
                      ? "प्रतिक्रिया (जैसे, दाने)"
                      : "Reaction (e.g., Hives)"
                  }
                  value={newReaction}
                  onChange={(e) => setNewReaction(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={newSeverity}
                  onValueChange={(v) => {
                    if (v) setNewSeverity(v as "MILD" | "MODERATE" | "SEVERE")
                  }}
                >
                  <SelectTrigger className="min-w-0 flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MILD">Mild</SelectItem>
                    <SelectItem value="MODERATE">Moderate</SelectItem>
                    <SelectItem value="SEVERE">Severe</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="submit"
                  className="shrink-0 bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                  aria-label="Add allergy"
                >
                  <Plus className="mr-1 size-4" />
                  {language === "hi" ? "जोड़ें" : "Add"}
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {profile?.allergies.map((alg) => (
                <div
                  key={alg.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {alg.substance}
                      </span>
                      <Badge
                        variant={alg.severity === "SEVERE" ? "destructive" : "secondary"}
                        className="text-[10px]"
                      >
                        {alg.severity}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {alg.verification === "CLINICIAN_VERIFIED"
                          ? t.common.clinicianVerified
                          : t.common.patientReported}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{alg.reaction}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeAllergy(alg.id)}
                    aria-label="Remove allergy"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Stethoscope className="size-4 text-[#1769AA]" />
              {language === "hi" ? "मौजूदा स्वास्थ्य स्थितियां" : "Existing Conditions"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "दीर्घकालिक या पिछली चिकित्सा स्थितियां"
                : "Chronic and monitored clinical conditions"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addCondition} className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Condition name (e.g., Hypertension)"
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                className="flex-1"
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Year"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  className="w-24 sm:w-20"
                />
                <Button type="submit" className="flex-1 bg-[#1769AA] text-white sm:flex-initial">
                  <Plus className="mr-1 size-4" />
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {profile?.conditions.map((cond) => (
                <div
                  key={cond.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {cond.name}
                      </span>
                      <Badge
                        className={
                          cond.verification === "CLINICIAN_VERIFIED"
                            ? "bg-[#E7F6F5] text-[#0E6F6B] hover:bg-[#E7F6F5] text-[10px]"
                            : "bg-muted text-muted-foreground text-[10px]"
                        }
                      >
                        {cond.verification === "CLINICIAN_VERIFIED"
                          ? t.common.clinicianVerified
                          : t.common.patientReported}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Since {cond.diagnosedYear} • Status: {cond.status}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeCondition(cond.id)}
                    aria-label="Remove condition"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Pill className="size-4 text-[#16A6A1]" />
              {language === "hi" ? "वर्तमान दवाएं" : "Current Medications"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "आपातकालीन उत्तरदाताओं को दवा इंटरैक्शन से बचाने में मददगार"
                : "Helps clinicians avoid drug conflicts during emergencies"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addMedication} className="grid gap-2 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <Label className="sr-only">Medication Name</Label>
                <Input
                  placeholder="Medication (e.g., Atorvastatin)"
                  value={newMedName}
                  onChange={(e) => setNewMedName(e.target.value)}
                />
              </div>
              <Input
                placeholder="Dosage (10 mg)"
                value={newMedDose}
                onChange={(e) => setNewMedDose(e.target.value)}
              />
              <div className="flex gap-1.5">
                <Input
                  placeholder="Frequency"
                  value={newMedFreq}
                  onChange={(e) => setNewMedFreq(e.target.value)}
                />
                <Button
                  type="submit"
                  size="icon"
                  className="shrink-0 bg-[#1769AA] text-white"
                  aria-label="Add medication"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {profile?.medications.map((med) => (
                <div
                  key={med.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {med.name}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {med.verification === "CLINICIAN_VERIFIED"
                          ? t.common.clinicianVerified
                          : t.common.patientReported}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {med.dosage} • {med.frequency} • {med.prescribedFor}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeMedication(med.id)}
                    aria-label="Remove medication"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <HeartPulse className="size-4 text-[#1769AA]" />
              {language === "hi"
                ? "रक्तचाप व ग्लूकोज़ रुझान (नमूना)"
                : "BP & Glucose Longitudinal Trend (Sample)"}
            </CardTitle>
            <CardDescription className="text-xs">
              {language === "hi"
                ? "सिस्टोलिक बीपी और फास्टिंग ग्लूकोज़ का तुलनात्मक दृश्य"
                : "Six-month comparison of Systolic BP (mmHg) and Fasting Glucose (mg/dL)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={profile?.vitalsHistory || []}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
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
                  <Line
                    type="monotone"
                    dataKey="systolicBp"
                    name="Systolic BP"
                    stroke="#1769AA"
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="fastingGlucose"
                    name="Fasting Glucose"
                    stroke="#16A6A1"
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
