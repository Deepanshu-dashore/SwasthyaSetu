"use client"

import * as React from "react"
import { toast } from "@/components/ui/sonner"
import { CheckCircle2, Globe } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { useLanguage } from "@/components/language-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { LanguageCode } from "@/lib/types"

export default function LanguageSettingsPage() {
  const { language, setLanguage, t } = useLanguage()

  async function selectLang(next: LanguageCode) {
    setLanguage(next)
    await fetch("/api/patients/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredLanguage: next }),
    }).catch(() => {})
    toast.success(
      next === "hi"
        ? "भाषा हिन्दी पर सेट की गई।"
        : "Language updated to English."
    )
  }

  return (
    <AppShell
      pageTitle={t.nav.language}
      pageSubtitle={
        language === "hi"
          ? "इंटरफ़ेस और AI व्याख्याओं के लिए अपनी पसंदीदा भाषा चुनें।"
          : "Choose your preferred language for navigation, medical summaries, and AI explanations."
      }
    >
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
        {(
          [
            {
              code: "en" as const,
              title: "English",
              subtitle: "Default healthcare SaaS terminology & bilingual reports",
            },
            {
              code: "hi" as const,
              title: "हिन्दी (Hindi)",
              subtitle: "सरल हिंदी नेविगेशन और AI रिपोर्ट / दवा व्याख्या",
            },
          ] as const
        ).map((item) => {
          const active = language === item.code
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => selectLang(item.code)}
              className="text-left"
            >
              <Card
                className={`h-full transition-colors ${
                  active
                    ? "border-2 border-[#1769AA] bg-[#EEF5FC]/60 dark:bg-sky-950/30"
                    : "border-border hover:bg-muted/30"
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Globe className="size-5 text-[#1769AA]" />
                    {active ? (
                      <CheckCircle2 className="size-5 text-[#16A6A1]" />
                    ) : null}
                  </div>
                  <CardTitle className="pt-2 text-base">{item.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {item.subtitle}
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-xs font-medium text-[#1769AA]">
                  {active ? "Active Language" : "Click to switch"}
                </CardContent>
              </Card>
            </button>
          )
        })}
      </div>
    </AppShell>
  )
}
