const IST_OFFSET_MINUTES = 330

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function parseIsoDateParts(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  const parsed = new Date(Date.UTC(year, month - 1, day))
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null
  }

  return { year, month, day }
}

function parseIsoMonthParts(value: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  if (month < 1 || month > 12) return null

  return { year, month }
}

function toIstDateParts(date: Date) {
  const ist = new Date(date.getTime() + IST_OFFSET_MINUTES * 60_000)
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth() + 1,
    day: ist.getUTCDate(),
    hours: ist.getUTCHours(),
    minutes: ist.getUTCMinutes(),
  }
}

function formatTime12h(hours24: number, minutes: number) {
  const period = hours24 >= 12 ? "PM" : "AM"
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`
}

/**
 * Deterministic date formatters that avoid `Intl`, whose output can differ
 * between the Node server and the browser and cause hydration mismatches.
 */

export function formatIsoDateShort(value: string) {
  const parts = parseIsoDateParts(value)
  if (!parts) return value
  return `${parts.day} ${MONTHS_SHORT[parts.month - 1]} ${parts.year}`
}

export function formatIsoDateStatus(value: string) {
  const parts = parseIsoDateParts(value)
  if (!parts) return value
  return `${String(parts.day).padStart(2, "0")} ${
    MONTHS_SHORT[parts.month - 1]
  } ${parts.year}`
}

export function formatIsoDateWithWeekday(value: string) {
  const parts = parseIsoDateParts(value)
  if (!parts) return value
  const weekday =
    WEEKDAYS_SHORT[
      new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
    ]
  return `${weekday}, ${parts.day} ${MONTHS_SHORT[parts.month - 1]} ${
    parts.year
  }`
}

export function formatIsoDateTwoDigit(value: string) {
  const parts = parseIsoDateParts(value)
  if (!parts) return value
  return `${String(parts.day).padStart(2, "0")}/${String(
    parts.month
  ).padStart(2, "0")}/${parts.year}`
}

export function formatIsoMonthLong(value: string) {
  const parts = parseIsoMonthParts(value)
  if (!parts) return value
  return `${MONTHS_LONG[parts.month - 1]} ${parts.year}`
}

export function formatIsoMonthShort(value: string) {
  const parts = parseIsoMonthParts(value)
  if (!parts) return value
  return `${MONTHS_SHORT[parts.month - 1]} '${String(parts.year).slice(-2)}`
}

export function formatTimestampDateShortIst(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  const parts = toIstDateParts(parsed)
  return `${MONTHS_SHORT[parts.month - 1]} ${parts.day}, ${parts.year}`
}

export function formatTimestampStatusDateIst(value: string | null) {
  if (!value) return "—"
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return formatIsoDateStatus(value)
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  const parts = toIstDateParts(parsed)
  return `${String(parts.day).padStart(2, "0")} ${
    MONTHS_SHORT[parts.month - 1]
  } ${parts.year}`
}

export function formatTimestampDateTimeIst(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  const parts = toIstDateParts(parsed)
  return `${String(parts.day).padStart(2, "0")} ${
    MONTHS_SHORT[parts.month - 1]
  } ${parts.year}, ${formatTime12h(parts.hours, parts.minutes)}`
}
