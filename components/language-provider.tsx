"use client"

import * as React from "react"
import type { LanguageCode } from "@/lib/types"
import { getTranslations, type TranslationDict } from "@/lib/i18n"

interface LanguageContextValue {
  language: LanguageCode
  setLanguage: (lang: LanguageCode) => void
  t: TranslationDict
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null)

const STORAGE_KEY = "swasthyasetu_lang"
const LANG_EVENT = "swasthyasetu-lang-change"

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(LANG_EVENT, callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(LANG_EVENT, callback)
  }
}

function getSnapshot(fallback: LanguageCode): LanguageCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "en" || saved === "hi") return saved
  } catch {
    // Ignore storage access failures
  }
  return fallback
}

export function LanguageProvider({
  children,
  initialLanguage = "en",
}: {
  children: React.ReactNode
  initialLanguage?: LanguageCode
}) {
  const language = React.useSyncExternalStore(
    subscribe,
    () => getSnapshot(initialLanguage),
    () => initialLanguage
  )

  const setLanguage = React.useCallback((lang: LanguageCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
      document.documentElement.lang = lang
      window.dispatchEvent(new Event(LANG_EVENT))
    } catch {
      // Ignore
    }
  }, [])

  const t = React.useMemo(() => getTranslations(language), [language])

  const value = React.useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = React.useContext(LanguageContext)
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return ctx
}
