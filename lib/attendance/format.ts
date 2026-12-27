const IST_OFFSET_MINUTES = 330
const MONTHS = [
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

/**
 * Formats a timestamp as a short IST time without relying on `Intl`, whose
 * output can differ between the Node server and the browser and cause
 * hydration mismatches.
 */
export function formatSavedTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""

  const ist = new Date(date.getTime() + IST_OFFSET_MINUTES * 60_000)
  const day = ist.getUTCDate()
  const month = MONTHS[ist.getUTCMonth()]
  const hours24 = ist.getUTCHours()
  const minutes = String(ist.getUTCMinutes()).padStart(2, "0")
  const period = hours24 >= 12 ? "PM" : "AM"
  const hours12 = hours24 % 12 || 12

  return `${day} ${month} at ${hours12}:${minutes} ${period}`
}
