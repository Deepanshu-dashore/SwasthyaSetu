"use client"

import { Building2, CalendarClock, Clock, MapPin, Phone, Stethoscope } from "lucide-react"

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

const SAMPLE_DOCTORS = [
  {
    name: "Dr. Meera Kulkarni (Sample)",
    specialization: "Internal Medicine & Diabetology",
    hospital: "CityCare Multispecialty Hospital",
    nextSlot: "Tomorrow, 10:30 AM",
  },
  {
    name: "Dr. Rohan Verma (Sample)",
    specialization: "Pulmonology & Respiratory Care",
    hospital: "Metro General Hospital",
    nextSlot: "Fri, 04:00 PM",
  },
  {
    name: "Dr. Ananya Nair (Sample)",
    specialization: "Emergency & Critical Care",
    hospital: "SMS Community Clinic",
    nextSlot: "Sat, 11:15 AM",
  },
]

const SAMPLE_HOSPITALS = [
  {
    name: "SMS Government Medical Center (Sample)",
    address: "JLN Marg, Jaipur, Rajasthan",
    phone: "+91 141 251 8388",
    emergency24x7: true,
  },
  {
    name: "CityCare Multispecialty Hospital (Sample)",
    address: "MI Road, Jaipur, Rajasthan",
    phone: "+91 141 240 1122",
    emergency24x7: true,
  },
]

export default function AppointmentsPage() {
  const { language, t } = useLanguage()

  return (
    <AppShell
      pageTitle={t.nav.appointments}
      pageSubtitle={
        language === "hi"
          ? "मॉड्यूल 5 — भविष्य विस्तार पूर्वावलोकन (MVP दायरे से बाहर, रोडमैप में शामिल)।"
          : "Module 5 — Healthcare Access (Future Expansion Preview protecting Hackathon MVP scope)."
      }
    >
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#1769AA]/25 bg-[#EEF5FC] p-4 sm:flex-row sm:items-center dark:bg-sky-950/30">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-[#1769AA] text-white">
              Module 5 • Future Expansion Preview
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              Sample Roadmap UI
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Per SwasthyaSetu&apos;s MVP architecture, Modules 1–4 (Records, Emergency Health Passport, AI Assistant, Blood Assistance) are fully live; doctor discovery and appointment reminders below preview the post-MVP Healthcare Access expansion.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 border-border bg-card shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Stethoscope className="size-4 text-[#1769AA]" />
              Doctor Discovery & Consultation Preview
            </CardTitle>
            <CardDescription className="text-xs">
              Sample specialist directory planned for Phase 2 integration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {SAMPLE_DOCTORS.map((doc) => (
              <div
                key={doc.name}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {doc.name}
                  </p>
                  <p className="text-xs text-[#16A6A1]">{doc.specialization}</p>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{doc.hospital}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      {doc.nextSlot}
                    </span>
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" disabled>
                  <CalendarClock className="mr-1.5 size-3.5" />
                  Phase 2 Booking
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Building2 className="size-4 text-[#16A6A1]" />
              Hospital Directory (Preview)
            </CardTitle>
            <CardDescription className="text-xs">
              Planned emergency-ready hospital directory.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {SAMPLE_HOSPITALS.map((h) => (
              <div key={h.name} className="rounded-lg border border-border p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">{h.name}</p>
                  <Badge className="bg-[#E7F6F5] text-[#0E6F6B] text-[10px]">
                    24x7 ER
                  </Badge>
                </div>
                <p className="flex items-center gap-1 text-muted-foreground">
                  <MapPin className="size-3" />
                  {h.address}
                </p>
                <p className="flex items-center gap-1 font-mono text-[#1769AA]">
                  <Phone className="size-3" />
                  {h.phone}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
