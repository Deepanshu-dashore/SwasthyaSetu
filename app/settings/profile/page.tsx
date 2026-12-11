"use client"

import * as React from "react"
import { toast } from "@/components/ui/sonner"
import { Phone, Plus, Save, Trash2, UserCircle } from "lucide-react"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  BLOOD_GROUP_LABELS,
  type BloodGroup,
  type EmergencyContact,
  type PatientProfile,
} from "@/lib/types"

export default function ProfileSettingsPage() {
  const { language, t } = useLanguage()
  const [profile, setProfile] = React.useState<PatientProfile | null>(null)
  const [fullName, setFullName] = React.useState("")
  const [dateOfBirth, setDateOfBirth] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [city, setCity] = React.useState("")
  const [bloodGroup, setBloodGroup] = React.useState<BloodGroup>("B_POSITIVE")
  const [importantNotes, setImportantNotes] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  const [ecName, setEcName] = React.useState("")
  const [ecPhone, setEcPhone] = React.useState("")
  const [ecRelation, setEcRelation] = React.useState("")

  React.useEffect(() => {
    fetch("/api/patients/me")
      .then((r) => r.json())
      .then((d) => {
        const p: PatientProfile = d.profile
        setProfile(p)
        setFullName(p.fullName)
        setDateOfBirth(p.dateOfBirth || "")
        setPhone(p.phone || "")
        setCity(p.city)
        setBloodGroup(p.bloodGroup)
        setImportantNotes(p.importantNotes)
      })
  }, [])

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/patients/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          dateOfBirth: dateOfBirth || null,
          phone: phone || null,
          city: city.trim(),
          bloodGroup,
          importantNotes: importantNotes.trim(),
        }),
      })
      if (res.ok) {
        const d = await res.json()
        setProfile(d.profile)
        toast.success("Patient profile saved and synced to Health Passport.")
      } else {
        toast.error("Failed to save profile.")
      }
    } finally {
      setSaving(false)
    }
  }

  async function addContact(e: React.FormEvent) {
    e.preventDefault()
    if (!profile || !ecName.trim() || !ecPhone.trim()) return
    const next: EmergencyContact = {
      id: `ec-${Date.now()}`,
      patientId: profile.id,
      name: ecName.trim(),
      phone: ecPhone.trim(),
      relationship: ecRelation.trim() || "Family",
      isPrimary: profile.contacts.length === 0,
    }
    const res = await fetch("/api/patients/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contacts: [...profile.contacts, next] }),
    })
    if (res.ok) {
      const d = await res.json()
      setProfile(d.profile)
      setEcName("")
      setEcPhone("")
      setEcRelation("")
      toast.success("Emergency contact added.")
    }
  }

  async function removeContact(id: string) {
    if (!profile) return
    const res = await fetch("/api/patients/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contacts: profile.contacts.filter((c) => c.id !== id),
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setProfile(d.profile)
      toast.success("Emergency contact removed.")
    }
  }

  return (
    <AppShell
      pageTitle={t.nav.profile}
      pageSubtitle={
        language === "hi"
          ? "रोगी प्रोफ़ाइल, ब्लड ग्रुप और आपातकालीन संपर्क प्रबंधित करें।"
          : "Manage your profile, blood group, and emergency contacts."
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <UserCircle className="size-4 text-[#1769AA]" />
              Patient Profile Details
            </CardTitle>
            <CardDescription className="text-xs">
              Shared on your Emergency Health Passport.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name" className="text-xs">
                    Full Name <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Input
                    id="prof-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-dob" className="text-xs">
                    Date of Birth
                  </Label>
                  <Input
                    id="prof-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone" className="text-xs">
                    Phone
                  </Label>
                  <Input
                    id="prof-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-city" className="text-xs">
                    City / State
                  </Label>
                  <Input
                    id="prof-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Blood Group (Patient-Reported){" "}
                    <span className="text-[#D92D20]">*</span>
                  </Label>
                  <Select
                    value={bloodGroup}
                    onValueChange={(v) => {
                      if (v) setBloodGroup(v as BloodGroup)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(BLOOD_GROUP_LABELS) as BloodGroup[]).map(
                        (bg) => (
                          <SelectItem key={bg} value={bg}>
                            {BLOOD_GROUP_LABELS[bg]}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-notes" className="text-xs">
                  Patient-Approved Emergency Notes
                </Label>
                <Textarea
                  id="prof-notes"
                  rows={3}
                  value={importantNotes}
                  onChange={(e) => setImportantNotes(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
              >
                <Save className="mr-1.5 size-4" />
                {saving ? t.common.loading : t.common.saveChanges}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Phone className="size-4 text-[#16A6A1]" />
              Authorized Emergency Contacts
            </CardTitle>
            <CardDescription className="text-xs">
              Shown to verified responders when enabled in your Health Passport.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addContact} className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Contact Name *"
                  value={ecName}
                  onChange={(e) => setEcName(e.target.value)}
                />
                <Input
                  placeholder="Relationship *"
                  value={ecRelation}
                  onChange={(e) => setEcRelation(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Phone * (+91 ...)"
                  value={ecPhone}
                  onChange={(e) => setEcPhone(e.target.value)}
                />
                <Button type="submit" className="w-full bg-[#1769AA] text-white sm:w-auto">
                  <Plus className="mr-1 size-4" />
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {profile?.contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {c.name}
                      </span>
                      {c.isPrimary ? (
                        <Badge className="bg-[#E7F6F5] text-[#0E6F6B] text-[10px]">
                          Primary
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-muted-foreground">
                      {c.relationship} •{" "}
                      <span className="font-mono">{c.phone}</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeContact(c.id)}
                    aria-label="Remove contact"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
