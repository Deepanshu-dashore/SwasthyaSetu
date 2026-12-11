"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowDown,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Droplets,
  FileText,
  Globe,
  HeartPulse,
  Layers,
  Lock,
  Pill,
  QrCode,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { useLanguage } from "@/components/language-provider"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ModuleGuide {
  id: string
  badge: string
  title: string
  hindiTitle: string
  route: string
  secondaryRoute?: { label: string; href: string }
  icon: React.ComponentType<{ className?: string }>
  purpose: string
  whatWeBuilt: string[]
  howToUse: string[]
}

const MODULE_GUIDES: ModuleGuide[] = [
  {
    id: "auth-dashboard",
    badge: "Entry & Hub",
    title: "Login Portal & Patient Dashboard",
    hindiTitle: "लॉगिन पोर्टल और रोगी डैशबोर्ड",
    route: "/dashboard",
    secondaryRoute: { label: "Login Portal (/)", href: "/" },
    icon: HeartPulse,
    purpose:
      "Central entry point protecting patient routes while keeping emergency responder QR verification publicly accessible.",
    whatWeBuilt: [
      "Main Login & Registration portal at / (plus /login and /register) with HttpOnly session cookies via /api/auth/*.",
      "Next.js 16 proxy.ts guard protecting patient pages while allowing /passport/verify/[token] for responders.",
      "Dashboard (/dashboard) with Blood Group & Allergy alert card, QR Passport status, Recharts longitudinal vitals chart, recent records, and security audit log.",
    ],
    howToUse: [
      "Open / and sign in with demo credentials, create a synthetic profile, or click 'Continue as Demo Patient'.",
      "On /dashboard, toggle between Fasting Glucose, Hemoglobin, and Systolic BP on the vitals chart.",
      "Use top header buttons to switch English/Hindi (EN / हिं), upload records, or jump directly to your Health Passport.",
    ],
  },
  {
    id: "records-history",
    badge: "Module 1 • Core MVP",
    title: "Smart Medical Records & Health History",
    hindiTitle: "स्मार्ट मेडिकल रिकॉर्ड और स्वास्थ्य इतिहास",
    route: "/records",
    secondaryRoute: { label: "Health History", href: "/history" },
    icon: FileText,
    purpose:
      "Organize prescriptions, lab reports, and discharge summaries safely with mandatory human confirmation of OCR text.",
    whatWeBuilt: [
      "Drag-and-drop file uploader (react-dropzone) plus one-click synthetic sample presets.",
      "Mandatory OCR text review & confirmation step before saving via POST /api/medical-records.",
      "Category filters, search, short-lived signed access simulation modal, and Health History (/history) for allergies, conditions, and medications tagged Patient-Reported vs Clinician-Verified.",
    ],
    howToUse: [
      "Go to My Health -> Medical Records (/records), drop a PDF/image or click a Sample Preset.",
      "Review and edit the extracted OCR text, check the accuracy confirmation box, and click 'Confirm OCR & Save Record'.",
      "Visit Health History (/history) to add allergies, conditions, or medications—every edit automatically syncs with your Emergency Health Passport.",
    ],
  },
  {
    id: "health-passport",
    badge: "Module 2 • Signature Feature",
    title: "Emergency Health Passport & QR Verification",
    hindiTitle: "इमरजेंसी हेल्थ पासपोर्ट और QR सत्यापन",
    route: "/passport",
    secondaryRoute: { label: "Security & Audit", href: "/settings/security" },
    icon: QrCode,
    purpose:
      "Provide life-saving emergency context (blood group, allergies, medications, contacts) via a revocable QR token without embedding private data inside the QR.",
    whatWeBuilt: [
      "Digital Emergency Health Card displaying Blood Group, Allergies, Conditions, Medications, Emergency Contacts, and Notes.",
      "Real QR code (qrcode) containing ONLY a revocable URL (/passport/verify/[token]); server stores only the SHA-256 hash.",
      "Patient-controlled sharing toggles, 4-digit Responder PIN, expiry duration (24h / 7d / 30d), Rotate Token, Revoke Access, and two-step responder verification (/passport/verify/[token]) with Break-Glass Override logging.",
    ],
    howToUse: [
      "Open My Health -> Health Passport (/passport) and toggle which fields responders are allowed to view.",
      "Set a 4-digit Responder PIN and expiry, or test Rotate/Revoke controls.",
      "Click 'Test Responder Scan Flow' to experience the external responder gate: enter your responder role + PIN (or Break-Glass Override) to reveal approved fields and log the access in AuditLog.",
    ],
  },
  {
    id: "ai-assistant",
    badge: "Module 3 • Core MVP",
    title: "AI Health Assistant (Report Explainer & Medicine Info)",
    hindiTitle: "AI स्वास्थ्य सहायक (रिपोर्ट और दवा जानकारी)",
    route: "/assistant/reports",
    secondaryRoute: { label: "Medicine Info", href: "/assistant/medicines" },
    icon: Bot,
    purpose:
      "Replace open-ended medical chatbots with structured, consent-gated educational explanations in English and Hindi.",
    whatWeBuilt: [
      "Explicit patient consent gate required before processing medical text (POST /api/ai/explain-report & /api/ai/explain-medicine).",
      "Hybrid AI service (lib/server/ai.ts): calls Gemini 2.5 Flash when GEMINI_API_KEY is configured, or uses rich bilingual EN/HI fallback demo responses offline.",
      "Structured Report Explainer output (Summary, Normal/High/Low findings, Doctor Questions, Limitations, Sources) + Medicine Information with MedlinePlus/CDSCO links.",
    ],
    howToUse: [
      "Open AI Health Assistant -> Report Explainer (/assistant/reports), select an existing saved record or paste report text.",
      "Select English or हिन्दी output, check the explicit consent checkbox, and click 'Explain Report in Simple Language'.",
      "Open Medicine Information (/assistant/medicines) to inspect Metformin, Paracetamol, Atorvastatin, or any medicine name with safety warnings and doctor questions.",
    ],
  },
  {
    id: "emergency-blood",
    badge: "Module 4 • Core MVP",
    title: "Emergency Assistance & Blood Request Triggers",
    hindiTitle: "आपातकालीन सहायता और रक्त अनुरोध ट्रिगर",
    route: "/emergency/request",
    secondaryRoute: { label: "My Requests", href: "/emergency/requests" },
    icon: Droplets,
    purpose:
      "Create verified blood request triggers for donors & organizations, let the person in need update status once blood is received, and pave the way for future blood bank & hospital fulfillment.",
    whatWeBuilt: [
      "Trigger-only Blood Request form requiring blood group, units, urgency, hospital location, contact phone, Hospital Reference ID, and anti-abuse attestation.",
      "One-click trigger alert dispatch (WhatsApp, SMS, Share / Copy) plus donor/organization fulfillment confirmation when marking blood received.",
      "Official resource links (e-RaktKosh MoHFW, NBTC, 108/112 helpline), SAMPLE DATA ONLY regional directory, and Future Roadmap for direct blood bank & hospital connections.",
    ],
    howToUse: [
      "Open Emergency Assistance -> Blood Request (/emergency/request), choose Blood Group and Hospital Reference ID, tick the attestation, and create a blood request trigger.",
      "In My Requests (/emergency/requests), dispatch the trigger to donors/organizations and click 'Blood Received (Donor / Org)' once blood is received to update status.",
    ],
  },
  {
    id: "appointments-settings",
    badge: "Module 5 Preview & Settings",
    title: "Appointments Preview & Account Settings",
    hindiTitle: "अपॉइंटमेंट पूर्वावलोकन और सेटिंग्स",
    route: "/appointments",
    secondaryRoute: { label: "Profile Settings", href: "/settings/profile" },
    icon: CalendarClock,
    purpose:
      "Protect MVP scope by keeping Phase 2 doctor discovery as a clean preview while giving full control over profile, language, and security.",
    whatWeBuilt: [
      "Appointments (/appointments) badged 'Module 5 • Future Expansion Preview' with sample specialists and 24x7 hospital directory.",
      "Settings -> Profile (/settings/profile) for patient details & emergency contacts, Language (/settings/language) for EN/HI, and Privacy & Security (/settings/security) for AI consent & full AuditLog.",
    ],
    howToUse: [
      "Visit Settings -> Profile to edit Blood Group, emergency notes, or add/remove family contacts.",
      "Visit Settings -> Privacy & Security to toggle AI consent or audit every action performed across the platform.",
    ],
  },
]

const FLOW_BRANCHES = [
  {
    branch: "1. Smart Medical Records",
    color: "border-[#1769AA]/30 bg-[#EEF5FC]",
    steps: [
      "Upload PDF / Image / Sample",
      "OCR Text Extraction",
      "Patient Reviews & Confirms Text",
      "Save to Private Storage + AuditLog",
    ],
  },
  {
    branch: "2. Emergency Health Passport",
    color: "border-[#16A6A1]/30 bg-[#E7F6F5]",
    steps: [
      "Set Sharing Scope & 4-Digit PIN",
      "Generate SHA-256 Hashed Token QR",
      "Responder Scans -> Two-Step Gate",
      "Approved Fields Released + Logged",
    ],
  },
  {
    branch: "3. AI Health Assistant",
    color: "border-[#1769AA]/30 bg-[#EEF5FC]",
    steps: [
      "Select Confirmed Record / Medicine",
      "Accept Explicit AI Consent",
      "Gemini Live or Bilingual Fallback",
      "Summary + Questions + Disclaimer",
    ],
  },
  {
    branch: "4. Emergency Assistance",
    color: "border-rose-200 bg-rose-50/70",
    steps: [
      "Enter Blood Group & Hospital Ref",
      "Moderation & Anti-Fake Check",
      "Track OPEN -> FULFILLED Status",
      "Official e-RaktKosh / 108 Links",
    ],
  },
]

const RISK_MATRIX = [
  {
    risk: "AI provides inaccurate medical info",
    mitigation:
      "Structured non-chat outputs, mandatory limitations banner, external references (MedlinePlus/CDSCO), and doctor referral questions.",
  },
  {
    risk: "QR exposes private medical data",
    mitigation:
      "QR encodes only a revocable URL; server stores SHA-256 token hash, enforces expiry/revocation, and gates behind PIN/Break-Glass verification.",
  },
  {
    risk: "OCR misreads prescriptions/labs",
    mitigation:
      "Mandatory editable OCR confirmation checkbox before a record can be saved or sent to AI.",
  },
  {
    risk: "Fake emergency blood requests",
    mitigation:
      "Hospital requisition reference ID, user attestation, and moderation status badge (VERIFIED / PENDING_REVIEW).",
  },
  {
    risk: "No live blood bank inventory",
    mitigation:
      "Sample centres explicitly badged SAMPLE DATA ONLY, paired with live official links (e-RaktKosh, NBTC, 108/112).",
  },
  {
    risk: "Internet or Gemini API failure",
    mitigation:
      "Built-in bilingual EN/HI fallback demo responses and pre-seeded synthetic sample documents.",
  },
  {
    risk: "Scope creep beyond core MVP",
    mitigation:
      "Modules 1–4 fully implemented; Module 5 (Appointments) isolated as a clean Future Expansion Preview.",
  },
]

const DEMO_CHECKLIST = [
  {
    id: "step-1",
    label: "1. Enter via Login Portal (/) -> Click 'Continue as Demo Patient' to land on /dashboard.",
    href: "/",
  },
  {
    id: "step-2",
    label: "2. Open Medical Records (/records) -> Load a sample preset, edit OCR text, tick confirmation, and save.",
    href: "/records",
  },
  {
    id: "step-3",
    label: "3. Open Health Passport (/passport) -> Toggle sharing fields, then click 'Test Responder Scan Flow' to verify PIN (4829) & view limited profile.",
    href: "/passport",
  },
  {
    id: "step-4",
    label: "4. Open AI Report Explainer (/assistant/reports) -> Toggle English/Hindi, accept consent, and generate structured findings.",
    href: "/assistant/reports",
  },
  {
    id: "step-5",
    label: "5. Open Blood Request (/emergency/request) -> Submit a verified request and track/update its status on /emergency/requests.",
    href: "/emergency/request",
  },
  {
    id: "step-6",
    label: "6. Open Privacy & Security (/settings/security) -> Show the live AuditLog recording every action without leaking raw medical text.",
    href: "/settings/security",
  },
]

export default function ProjectOverviewPage() {
  const { language, t } = useLanguage()
  const [checkedSteps, setCheckedSteps] = React.useState<Record<string, boolean>>({})

  const completedCount = Object.values(checkedSteps).filter(Boolean).length

  return (
    <AppShell
      pageTitle={t.nav.projectOverview}
      pageSubtitle={
        language === "hi"
          ? "स्वास्थ्यसेतु का संपूर्ण प्रोजेक्ट विवरण, सिस्टम फ्लो, प्रत्येक मॉड्यूल के उपयोग के निर्देश और कार्ययोजना।"
          : "Complete SwasthyaSetu project details, architecture flow, module instructions, and step-by-step walkthrough."
      }
      actions={
        <Link
          href="/dashboard"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1769AA] px-3 text-xs font-medium text-white hover:bg-[#1769AA]/90"
        >
          <span>{language === "hi" ? "डैशबोर्ड पर जाएं" : "Open Dashboard"}</span>
          <ArrowRight className="size-3.5" />
        </Link>
      }
    >
      {/* Hero Summary Card */}
      <Card className="border-[#1769AA]/20 bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#1769AA] text-white">
                SwasthyaSetu • Complete Overview
              </Badge>
              <Badge className="bg-[#E7F6F5] text-[#0E6F6B] hover:bg-[#E7F6F5]">
                EN + हिन्दी Bilingual
              </Badge>
              <Badge variant="outline">Modules 1–4 Live • Module 5 Preview</Badge>
            </div>
          </div>
          <CardTitle className="pt-2 text-xl font-bold text-[#172B4D] dark:text-foreground">
            {t.brandName} — {t.tagline}
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            {language === "hi"
              ? "स्वास्थ्यसेतु एक AI-सहायता प्राप्त डिजिटल हेल्थकेयर और आपातकालीन समन्वय प्लेटफ़ॉर्म है जो रोगियों को मेडिकल दस्तावेज़ व्यवस्थित करने, उन्हें हिंदी/अंग्रेज़ी में समझने और सुरक्षित QR हेल्थ पासपोर्ट साझा करने में मदद करता है।"
              : "SwasthyaSetu is an AI-powered digital healthcare & emergency coordination platform built for patients, families, and care coordinators—combining OCR-confirmed medical records, a revocable QR Emergency Health Passport, bilingual EN/HI AI explanations, and verified blood assistance."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Layers,
              label: "Frontend Stack",
              value: "Next.js 16, TypeScript, Tailwind v4, shadcn/ui, Recharts",
            },
            {
              icon: Database,
              label: "Backend & Data",
              value: "Next.js REST Route Handlers (/api/*) + Persistent JSON Seed",
            },
            {
              icon: Lock,
              label: "Security Model",
              value: "HttpOnly Auth Cookie, SHA-256 QR Hashes, Consent & AuditLog",
            },
            {
              icon: Globe,
              label: "AI & Accessibility",
              value: "Gemini 2.5 Flash + Offline EN/HI Fallback Demo Responses",
            },
          ].map((meta) => (
            <div
              key={meta.label}
              className="rounded-lg border border-border bg-[#F5F8FC] p-3 text-xs dark:bg-muted/30"
            >
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#1769AA]">
                <meta.icon className="size-3.5" />
                <span>{meta.label}</span>
              </div>
              <p className="text-muted-foreground">{meta.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* End-to-End Flow Architecture */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="size-4 text-[#16A6A1]" />
            {language === "hi"
              ? "संपूर्ण सिस्टम और उपयोगकर्ता प्रवाह (End-to-End Flow)"
              : "End-to-End System & User Flow"}
          </CardTitle>
          <CardDescription className="text-xs">
            How authentication, patient modules, QR verification, and audit logging connect together.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="rounded-lg bg-[#1769AA] px-4 py-2 text-center text-xs font-semibold text-white">
              Main Login / Register Portal (/) → Session Cookie + proxy.ts Route Guard
            </div>
            <ArrowDown className="size-4 text-muted-foreground" />
            <div className="rounded-lg border border-[#1769AA]/30 bg-[#EEF5FC] px-5 py-2 text-center text-xs font-semibold text-[#172B4D] dark:bg-sky-950/40 dark:text-sky-100">
              Patient Dashboard (/dashboard) — Vitals Trend, Quick QR, Recent Records & Audit Activity
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {FLOW_BRANCHES.map((b) => (
              <div
                key={b.branch}
                className={`rounded-xl border p-3.5 text-xs ${b.color} dark:bg-muted/30`}
              >
                <p className="mb-2.5 font-bold text-foreground">{b.branch}</p>
                <div className="space-y-1.5">
                  {b.steps.map((step, i) => (
                    <React.Fragment key={step}>
                      <div className="rounded-md border border-border bg-card px-2.5 py-1.5 font-medium text-foreground shadow-2xs">
                        {step}
                      </div>
                      {i < b.steps.length - 1 ? (
                        <div className="flex justify-center">
                          <ArrowDown className="size-3 text-muted-foreground" />
                        </div>
                      ) : null}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Module Explanations & Instructions */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            {language === "hi"
              ? "सभी मॉड्यूल का विस्तृत विवरण और उपयोग निर्देश"
              : "All Modules Explained: What We Built & How to Use"}
          </h2>
          <p className="text-xs text-muted-foreground">
            Step-by-step instructions and implemented capabilities for every section in the sidebar.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {MODULE_GUIDES.map((mod) => (
            <Card key={mod.id} className="flex flex-col border-border bg-card shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px] font-semibold">
                    {mod.badge}
                  </Badge>
                  <div className="flex items-center gap-2">
                    {mod.secondaryRoute ? (
                      <Link
                        href={mod.secondaryRoute.href}
                        className="text-[11px] font-medium text-muted-foreground hover:text-[#1769AA] hover:underline"
                      >
                        {mod.secondaryRoute.label}
                      </Link>
                    ) : null}
                    <Link
                      href={mod.route}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1769AA]/10 px-2 py-1 text-[11px] font-semibold text-[#1769AA] hover:bg-[#1769AA]/20"
                    >
                      <span>Open</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>
                </div>
                <CardTitle className="flex items-center gap-2 pt-1 text-base font-semibold">
                  <mod.icon className="size-4 text-[#1769AA]" />
                  <span>{language === "hi" ? mod.hindiTitle : mod.title}</span>
                </CardTitle>
                <CardDescription className="text-xs">{mod.purpose}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 pt-0 text-xs sm:grid-cols-2">
                <div className="rounded-lg bg-[#F5F8FC] p-3 dark:bg-muted/30">
                  <p className="mb-1.5 font-semibold text-foreground">
                    What We Implemented
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                    {mod.whatWeBuilt.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1.5 font-semibold text-[#16A6A1]">
                    How to Use (Instructions)
                  </p>
                  <ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
                    {mod.howToUse.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* What You Should Do: Interactive Demo Checklist + Production Next Steps */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ClipboardCheck className="size-4 text-[#1769AA]" />
            {language === "hi"
              ? "आपको क्या करना चाहिए — लाइव डेमो और अगले कदम"
              : "What You Should Do — Walkthrough Checklist & Next Steps"}
          </CardTitle>
          <CardDescription className="text-xs">
            Interactive 6-step live presentation checklist plus production hardening steps.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="demo-walkthrough">
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
              <TabsTrigger value="demo-walkthrough" className="flex-initial px-3 py-1.5 text-xs">
                Live Demo Walkthrough ({completedCount}/{DEMO_CHECKLIST.length})
              </TabsTrigger>
              <TabsTrigger value="next-steps" className="flex-initial px-3 py-1.5 text-xs">
                What to Configure Next (Production)
              </TabsTrigger>
              <TabsTrigger value="risks-api" className="flex-initial px-3 py-1.5 text-xs">
                Risk Mitigations & APIs
              </TabsTrigger>
            </TabsList>

            <TabsContent value="demo-walkthrough" className="space-y-2.5 pt-4">
              {DEMO_CHECKLIST.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 text-xs sm:flex-row sm:items-center"
                >
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <Checkbox
                      checked={Boolean(checkedSteps[item.id])}
                      onCheckedChange={(c) =>
                        setCheckedSteps((prev) => ({
                          ...prev,
                          [item.id]: Boolean(c),
                        }))
                      }
                    />
                    <span
                      className={
                        checkedSteps[item.id]
                          ? "line-through text-muted-foreground"
                          : "font-medium text-foreground"
                      }
                    >
                      {item.label}
                    </span>
                  </label>
                  <Link
                    href={item.href}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1769AA] hover:underline"
                  >
                    <span>Go</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="next-steps" className="grid gap-3 pt-4 md:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#1769AA]">
                  <Rocket className="size-4" />
                  <span>1. Enable Live Gemini AI (Optional for Demo)</span>
                </div>
                <p className="text-muted-foreground">
                  Add <code className="rounded bg-muted px-1 py-0.5">GEMINI_API_KEY=...</code> in{" "}
                  <code className="rounded bg-muted px-1 py-0.5">.env.local</code> or Vercel Environment Variables. Without it, SwasthyaSetu automatically serves bilingual EN/HI fallback explanations so demos never fail offline.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#16A6A1]">
                  <UserCheck className="size-4" />
                  <span>2. Connect Supabase & Prisma (Production Upgrade)</span>
                </div>
                <p className="text-muted-foreground">
                  Replace the JSON seed store in <code className="rounded bg-muted px-1 py-0.5">lib/server/store.ts</code> with Supabase PostgreSQL + Prisma ORM, Supabase Auth, and private Supabase Storage signed URLs.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#1769AA]">
                  <Pill className="size-4" />
                  <span>3. Wire Google Cloud Vision OCR</span>
                </div>
                <p className="text-muted-foreground">
                  Keep the mandatory patient OCR confirmation UI in <code className="rounded bg-muted px-1 py-0.5">/records</code>, and connect the extraction trigger to Google Cloud Vision Document Text Detection on the server.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#D92D20]">
                  <ShieldAlert className="size-4" />
                  <span>4. Live Presentation Rule</span>
                </div>
                <p className="text-muted-foreground">
                  Always present using the pre-loaded synthetic demo profile (Aarav Sharma) and sample records—never upload real patient health records during live demos.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="risks-api" className="space-y-4 pt-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {RISK_MATRIX.map((row) => (
                  <div
                    key={row.risk}
                    className="rounded-lg border border-border p-3 text-xs"
                  >
                    <p className="flex items-center gap-1.5 font-semibold text-foreground">
                      <CheckCircle2 className="size-3.5 text-[#16A6A1]" />
                      {row.risk}
                    </p>
                    <p className="mt-1 text-muted-foreground">{row.mitigation}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-border bg-[#F5F8FC] p-3.5 text-xs dark:bg-muted/30">
                <p className="mb-2 font-semibold text-foreground">
                  Implemented REST API Endpoints
                </p>
                <div className="grid gap-1.5 font-mono text-[11px] text-muted-foreground sm:grid-cols-2">
                  <span>POST /api/auth/login • register • logout</span>
                  <span>GET/PATCH /api/patients/me • POST /profile</span>
                  <span>GET/POST /api/medical-records • GET/DEL /:id</span>
                  <span>POST /api/ai/explain-report • explain-medicine</span>
                  <span>GET/POST/PATCH/DEL /api/passport</span>
                  <span>GET/POST /api/passport/[token]</span>
                  <span>GET/POST /api/emergency-requests • POST /:id/trigger</span>
                  <span>PATCH /api/emergency-requests/[id]/status</span>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </AppShell>
  )
}
