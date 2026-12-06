"use client"

import { ShieldAlert } from "lucide-react"
import { useLanguage } from "@/components/language-provider"

export function SafetyBanner({
  title,
  message,
  tone = "info",
}: {
  title?: string
  message?: string
  tone?: "info" | "warning"
}) {
  const { t } = useLanguage()

  return (
    <div
      className={
        tone === "warning"
          ? "flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50/80 px-4 py-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
          : "flex items-start gap-3 rounded-lg border border-[#1769AA]/20 bg-[#EEF5FC] px-4 py-3 text-[#172B4D] dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100"
      }
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#1769AA] dark:text-sky-400" />
      <div className="space-y-0.5 text-xs leading-relaxed">
        <p className="font-semibold">{title || t.common.disclaimerTitle}</p>
        <p className="text-muted-foreground dark:text-slate-300">
          {message || t.common.disclaimerBody}
        </p>
      </div>
    </div>
  )
}
