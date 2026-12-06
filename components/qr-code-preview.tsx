"use client"

import * as React from "react"
import Image from "next/image"
import QRCode from "qrcode"
import { QrCode } from "lucide-react"

export function QrCodePreview({
  value,
  size = 180,
  disabled = false,
}: {
  value: string
  size?: number
  disabled?: boolean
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
      width: size * 2,
      margin: 2,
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
  }, [value, size, disabled])

  if (disabled || !value || !dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground"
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
      className="rounded-lg border border-border bg-white p-1.5"
    />
  )
}
