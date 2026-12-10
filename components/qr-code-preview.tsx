"use client"

import * as React from "react"
import Image from "next/image"
import QRCode from "qrcode"
import { QrCode } from "lucide-react"

import { cn } from "@/lib/utils"

export function QrCodePreview({
  value,
  size = 180,
  disabled = false,
  fullWidth = false,
  className,
}: {
  value: string
  size?: number
  disabled?: boolean
  fullWidth?: boolean
  className?: string
}) {
  const [dataUrl, setDataUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    if (!value || disabled) {
      return () => {
        active = false
      }
    }
    QRCode.toDataURL(value, {
      width: (fullWidth ? Math.max(size, 320) : size) * 2,
      margin: 1,
      color: {
        dark: "#172B4D",
        light: "#FFFFFF",
      },
    })
      .then((url: string) => {
        if (active) setDataUrl(url)
      })
      .catch(() => {
        if (active) setDataUrl(null)
      })
    return () => {
      active = false
    }
  }, [value, size, disabled, fullWidth])

  if (disabled || !value || !dataUrl) {
    return (
      <div
        style={fullWidth ? undefined : { width: size, height: size }}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground",
          fullWidth && "aspect-square w-full",
          className
        )}
      >
        <QrCode className="mb-2 size-8 opacity-50" />
        <span>{disabled ? "QR Revoked" : "Generating QR..."}</span>
      </div>
    )
  }

  return (
    <Image
      src={dataUrl}
      alt="Emergency Health Passport QR Code"
      width={size}
      height={size}
      unoptimized
      className={cn(
        "rounded-lg border border-border bg-white p-1.5",
        fullWidth && "h-auto w-full",
        className
      )}
    />
  )
}
