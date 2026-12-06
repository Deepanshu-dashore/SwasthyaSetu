"use client"

import * as React from "react"
import {
  CircleCheckIcon,
  InfoIcon,
  OctagonXIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

type ToastTone = "default" | "success" | "info" | "warning" | "error"

interface ToastItem {
  id: string
  message: string
  tone: ToastTone
}

type Listener = (items: ToastItem[]) => void

const listeners = new Set<Listener>()
let toastQueue: ToastItem[] = []

function emit() {
  for (const listener of listeners) {
    listener(toastQueue)
  }
}

function dismissToast(id: string) {
  toastQueue = toastQueue.filter((item) => item.id !== id)
  emit()
}

function pushToast(message: string, tone: ToastTone = "default") {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  toastQueue = [...toastQueue.slice(-3), { id, message, tone }]
  emit()

  if (typeof window !== "undefined") {
    window.setTimeout(() => {
      dismissToast(id)
    }, 3800)
  }

  return id
}

export const toast = Object.assign(
  (message: string) => pushToast(message, "default"),
  {
    success: (message: string) => pushToast(message, "success"),
    info: (message: string) => pushToast(message, "info"),
    warning: (message: string) => pushToast(message, "warning"),
    error: (message: string) => pushToast(message, "error"),
    dismiss: dismissToast,
  }
)

export interface ToasterProps {
  position?: "top-right" | "bottom-right"
  richColors?: boolean
}

export function Toaster({
  position = "top-right",
}: ToasterProps) {
  const [items, setItems] = React.useState<ToastItem[]>([])

  React.useEffect(() => {
    listeners.add(setItems)
    return () => {
      listeners.delete(setItems)
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed z-50 flex w-full max-w-sm flex-col gap-2 p-4",
        position === "top-right" ? "top-0 right-0" : "right-0 bottom-0"
      )}
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-card px-3.5 py-3 text-xs shadow-md transition-all",
            item.tone === "success" &&
              "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-100",
            item.tone === "info" &&
              "border-[#1769AA]/25 bg-[#EEF5FC] text-[#172B4D] dark:border-sky-800 dark:bg-sky-950/90 dark:text-sky-100",
            item.tone === "warning" &&
              "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/90 dark:text-amber-100",
            item.tone === "error" &&
              "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900 dark:bg-rose-950/90 dark:text-rose-100",
            item.tone === "default" && "border-border text-foreground"
          )}
        >
          <span className="mt-0.5 shrink-0">
            {item.tone === "success" ? (
              <CircleCheckIcon className="size-4 text-emerald-600" />
            ) : item.tone === "warning" ? (
              <TriangleAlertIcon className="size-4 text-amber-600" />
            ) : item.tone === "error" ? (
              <OctagonXIcon className="size-4 text-rose-600" />
            ) : (
              <InfoIcon className="size-4 text-[#1769AA]" />
            )}
          </span>
          <span className="flex-1 leading-relaxed font-medium">
            {item.message}
          </span>
          <button
            type="button"
            onClick={() => dismissToast(item.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
