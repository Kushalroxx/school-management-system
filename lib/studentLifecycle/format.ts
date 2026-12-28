import {
  formatTimestampDateTimeIst,
  formatTimestampStatusDateIst,
} from "@/lib/dateFormat"

export type StudentStatus = "active" | "graduated" | "left"

export function getTodayIsoDateIst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date())
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

export function formatStatusDate(value: string | null): string {
  return formatTimestampStatusDateIst(value)
}

export function formatDateTimeIst(iso: string): string {
  return formatTimestampDateTimeIst(iso)
}

export function normalizeStatusDateToIst(value: string | null): string | null {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsedDate = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().startsWith(`${value}T`)
      ? value
      : null
  }

  const parsedTimestamp = new Date(value)
  if (Number.isNaN(parsedTimestamp.getTime())) return null
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(parsedTimestamp)
}

export function extractIsoDatePrefix(value: string | null): string | null {
  return normalizeStatusDateToIst(value)
}

export function getStatusLabel(status: StudentStatus): string {
  switch (status) {
    case "graduated":
      return "Graduated"
    case "left":
      return "Left"
    default:
      return "Active"
  }
}

export function formatClassLabel(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return "—"
  return /^class\s/i.test(trimmed) ? trimmed : `Class ${trimmed}`
}