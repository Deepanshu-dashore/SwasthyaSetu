"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "@/components/ui/sonner"
import {
  ArrowRight,
  BookOpen,
  Bot,
  Droplets,
  FileText,
  HeartPulse,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react"

import { cn } from "@/lib/utils"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BLOOD_GROUP_LABELS, type BloodGroup } from "@/lib/types"

function AuthPortalInner({
  defaultTab = "signin",
}: {
  defaultTab?: "signin" | "register"
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = searchParams.get("next") || "/dashboard"
  const { language, setLanguage, t } = useLanguage()

  const [tab, setTab] = React.useState<"signin" | "register">(defaultTab)
  const [alreadySignedIn, setAlreadySignedIn] = React.useState(false)
  const [activeToken, setActiveToken] = React.useState<string | null>(null)
  const [responderTokenInput, setResponderTokenInput] = React.useState("")

  // Sign In state
  const [loginEmail, setLoginEmail] = React.useState(
    "demo.patient@swasthyasetu.example"
  )
  const [loginPassword, setLoginPassword] = React.useState("Swasthya@Demo2026")
  const [loading, setLoading] = React.useState(false)

  // Register state
  const [regName, setRegName] = React.useState("")
  const [regEmail, setRegEmail] = React.useState("")
  const [regPassword, setRegPassword] = React.useState("")
  const [regBloodGroup, setRegBloodGroup] =
    React.useState<BloodGroup>("B_POSITIVE")

  React.useEffect(() => {
    let active = true
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        setAlreadySignedIn(Boolean(data.authenticated))
        if (data.activeDemoPassportToken) {
          setActiveToken(data.activeDemoPassportToken)
          setResponderTokenInput(data.activeDemoPassportToken)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
          demoMode: false,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Sign in failed.")
        return
      }
      toast.success("Signed in to SwasthyaSetu.")
      router.push(nextPath)
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function handleDemoLogin() {
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoMode: true }),
      })
      if (!res.ok) {
        toast.error("Could not start demo session.")
        return
      }
      toast.success("Entered synthetic demo patient workspace.")
      router.push(nextPath)
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          bloodGroup: regBloodGroup,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Registration failed.")
        return
      }
      toast.success("Account initialized. Welcome to SwasthyaSetu!")
      router.push("/dashboard")
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" })
    setAlreadySignedIn(false)
    toast.info("Signed out of demo session.")
  }

  function handleResponderVerify(e: React.FormEvent) {
    e.preventDefault()
    const clean = responderTokenInput.trim()
    if (!clean) {
      toast.error("Enter a Health Passport token.")
      return
    }
    router.push(`/passport/verify/${encodeURIComponent(clean)}`)
  }

  const highlights = [
    {
      icon: FileText,
      title:
        language === "hi"
          ? "स्मार्ट मेडिकल रिकॉर्ड"
          : "Smart Medical Records",
      desc:
        language === "hi"
          ? "OCR पाठ पुष्टि के साथ निजी दस्तावेज़ संग्रहण"
          : "Private encrypted vault with mandatory OCR confirmation",
    },
    {
      icon: QrCode,
      title:
        language === "hi"
          ? "इमरजेंसी हेल्थ पासपोर्ट"
          : "QR Emergency Health Passport",
      desc:
        language === "hi"
          ? "रद्द करने योग्य टोकन और दो-चरणीय पिन सत्यापन"
          : "Revocable token QR with two-step PIN & audit logging",
    },
    {
      icon: Bot,
      title:
        language === "hi"
          ? "द्विभाषी AI स्वास्थ्य सहायक"
          : "Bilingual AI Health Assistant",
      desc:
        language === "hi"
          ? "हिंदी व अंग्रेज़ी में सरल रिपोर्ट और दवा व्याख्या"
          : "Consent-gated English & Hindi report and medicine insights",
    },
    {
      icon: Droplets,
      title:
        language === "hi"
          ? "आपातकालीन रक्त सहायता"
          : "Connected Blood Assistance",
      desc:
        language === "hi"
          ? "सत्यापित रक्त अनुरोध और आधिकारिक e-RaktKosh लिंक"
          : "Verified request workflow with official e-RaktKosh links",
    },
  ]

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B4D] dark:bg-background dark:text-foreground">
      <header className="border-b border-border bg-card/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#1769AA] text-white">
              <HeartPulse className="size-5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight">
                {t.brandName}
              </span>
              <span className="block text-[11px] font-medium text-[#16A6A1]">
                {t.subtitle}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/project-overview"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted sm:px-2.5"
            >
              <BookOpen className="size-3.5 text-[#1769AA]" />
              <span className="hidden sm:inline">{t.nav.projectOverview}</span>
              <span className="sm:hidden">Guide</span>
            </Link>

            <Badge
              variant="outline"
              className="hidden border-[#16A6A1]/40 bg-[#E7F6F5] text-[11px] font-medium text-[#0E6F6B] md:inline-flex"
            >
              {t.demoBadge}
            </Badge>

            <div
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
              role="group"
              aria-label="Language switch"
            >
              <Button
                type="button"
                size="xs"
                variant={language === "en" ? "default" : "ghost"}
                onClick={() => setLanguage("en")}
                className={cn(
                  "h-6 px-2 text-xs",
                  language === "en" && "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                )}
              >
                EN
              </Button>
              <Button
                type="button"
                size="xs"
                variant={language === "hi" ? "default" : "ghost"}
                onClick={() => setLanguage("hi")}
                className={cn(
                  "h-6 px-2 text-xs",
                  language === "hi" && "bg-[#1769AA] text-white hover:bg-[#1769AA]"
                )}
              >
                हिं
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:px-6 md:py-12 lg:grid-cols-12 lg:items-start">
        {/* Left: Platform Overview & Trust Safeguards */}
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <Badge className="bg-[#EEF5FC] text-[#1769AA] hover:bg-[#EEF5FC]">
              {language === "hi"
                ? "रोगी एवं आपातकालीन समन्वय पोर्टल"
                : "Patient & Emergency Coordination Portal"}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-[#172B4D] sm:text-4xl dark:text-foreground">
              {t.tagline}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {language === "hi"
                ? "अपने मेडिकल दस्तावेज़ों को व्यवस्थित करें, AI की मदद से सरल भाषा में समझें, और आपातकालीन स्थिति में सुरक्षित QR हेल्थ पासपोर्ट साझा करें।"
                : "Organize medical documents securely, understand reports in English or Hindi, and share life-saving context through a revocable QR Emergency Health Passport."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-card p-4 shadow-xs"
              >
                <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-[#EEF5FC] text-[#1769AA]">
                  <item.icon className="size-4" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#1769AA]/20 bg-[#EEF5FC] p-4 text-xs dark:bg-sky-950/30">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#1769AA]" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                {language === "hi"
                  ? "सिंथेटिक डेमो और सुरक्षा सूचना"
                  : "Privacy-First Hackathon Demo Notice"}
              </p>
              <p className="text-muted-foreground">
                {language === "hi"
                  ? "इस डेमो में केवल सिंथेटिक रोगी डेटा का उपयोग किया गया है। पासवर्ड प्रोफ़ाइल तालिका में संग्रहीत नहीं होते और QR कोड में केवल अस्थायी टोकन होता है।"
                  : "This demonstration uses synthetic patient data only—no real medical records. Passwords are never stored in profile tables and QR tokens are SHA-256 hashed."}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Sign In / Create Account + Emergency Responder QR Access */}
        <div className="space-y-5 lg:col-span-6">
          {alreadySignedIn ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A6A1]/40 bg-[#E7F6F5] px-4 py-3 text-xs text-[#0E6F6B]">
              <div>
                <p className="font-semibold">
                  {language === "hi"
                    ? "आप डेमो सत्र में पहले से लॉग इन हैं"
                    : "Active Session: Aarav Sharma (Demo Patient)"}
                </p>
                <p>Ready to open your dashboard or switch accounts.</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1769AA] px-3 text-xs font-medium text-white hover:bg-[#1769AA]/90"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="size-3.5" />
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSignOut}
                  className="h-8 bg-white text-xs"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          ) : null}

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <Lock className="size-4 text-[#1769AA]" />
                {language === "hi"
                  ? "स्वास्थ्यसेतु में प्रवेश करें"
                  : "Sign In to SwasthyaSetu"}
              </CardTitle>
              <CardDescription className="text-xs">
                {language === "hi"
                  ? "अपने खाते से लॉग इन करें या एक क्लिक में डेमो रोगी डैशबोर्ड आज़माएं।"
                  : "Sign in with demo credentials, create a synthetic patient profile, or enter in one click."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <Tabs
                value={tab}
                onValueChange={(v) => setTab(v as "signin" | "register")}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin">
                    {language === "hi" ? "साइन इन" : "Sign In"}
                  </TabsTrigger>
                  <TabsTrigger value="register">
                    {language === "hi" ? "नया खाता" : "Create Account"}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="signin" className="space-y-4 pt-3">
                  <form onSubmit={handleSignIn} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email" className="text-xs">
                        Email Address
                      </Label>
                      <Input
                        id="login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="login-password" className="text-xs">
                        Password
                      </Label>
                      <Input
                        id="login-password"
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                    >
                      {loading
                        ? t.common.loading
                        : language === "hi"
                          ? "साइन इन करें"
                          : "Sign In to Patient Portal"}
                    </Button>
                  </form>

                  <div className="relative flex items-center py-1">
                    <div className="grow border-t border-border" />
                    <span className="mx-3 shrink text-[11px] font-medium text-muted-foreground uppercase">
                      Or Quick Demo
                    </span>
                    <div className="grow border-t border-border" />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={handleDemoLogin}
                    className="w-full border-[#16A6A1]/40 bg-[#E7F6F5]/60 text-[#0E6F6B] hover:bg-[#E7F6F5]"
                  >
                    <Sparkles className="mr-1.5 size-4" />
                    {language === "hi"
                      ? "एक-क्लिक डेमो रोगी के रूप में प्रवेश करें"
                      : "Continue as Demo Patient (Aarav Sharma)"}
                  </Button>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 pt-3">
                  <form onSubmit={handleRegister} className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-name" className="text-xs">
                        Full Name (Synthetic Demo)
                      </Label>
                      <Input
                        id="reg-name"
                        required
                        placeholder="e.g., Meera Patel (Demo)"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="reg-email" className="text-xs">
                          Email
                        </Label>
                        <Input
                          id="reg-email"
                          type="email"
                          required
                          placeholder="patient@example.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Blood Group</Label>
                        <Select
                          value={regBloodGroup}
                          onValueChange={(v) => {
                            if (v) setRegBloodGroup(v as BloodGroup)
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(
                              Object.keys(BLOOD_GROUP_LABELS) as BloodGroup[]
                            ).map((bg) => (
                              <SelectItem key={bg} value={bg}>
                                {BLOOD_GROUP_LABELS[bg]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-pass" className="text-xs">
                        Password (min 6 chars)
                      </Label>
                      <Input
                        id="reg-pass"
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#1769AA] text-white hover:bg-[#1769AA]/90"
                    >
                      <UserPlus className="mr-1.5 size-4" />
                      {loading
                        ? t.common.loading
                        : "Create Profile & Enter Dashboard"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <QrCode className="size-4 text-[#16A6A1]" />
                {language === "hi"
                  ? "आपातकालीन उत्तरदाता QR सत्यापन"
                  : "Emergency Responder QR Verification"}
              </CardTitle>
              <CardDescription className="text-xs">
                Scan or enter a patient&apos;s Emergency Passport token without patient login.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <form onSubmit={handleResponderVerify} className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Enter QR token (e.g., sws_demo_passport_v1_...)"
                  value={responderTokenInput}
                  onChange={(e) => setResponderTokenInput(e.target.value)}
                  className="font-mono text-xs"
                />
                <Button
                  type="submit"
                  className="w-full shrink-0 bg-[#16A6A1] text-white hover:bg-[#16A6A1]/90 sm:w-auto"
                >
                  Verify QR
                </Button>
              </form>
              {activeToken ? (
                <Link
                  href={`/passport/verify/${encodeURIComponent(activeToken)}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1769AA] hover:underline"
                >
                  <span>Preview active demo QR responder gate</span>
                  <ArrowRight className="size-3" />
                </Link>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

export function AuthPortal({
  defaultTab = "signin",
}: {
  defaultTab?: "signin" | "register"
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] text-sm text-muted-foreground">
          Loading SwasthyaSetu...
        </div>
      }
    >
      <AuthPortalInner defaultTab={defaultTab} />
    </React.Suspense>
  )
}
