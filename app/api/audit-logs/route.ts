import { NextResponse } from "next/server"
import { readDatabase } from "@/lib/server/store"

export async function GET() {
  const db = readDatabase()
  return NextResponse.json({ auditLogs: db.auditLogs })
}
