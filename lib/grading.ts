export type GradeBand = {
  grade: string
  minPercentage: number
}

export const DEFAULT_GRADE_SCALE: GradeBand[] = [
  { grade: "A+", minPercentage: 90 },
  { grade: "A", minPercentage: 80 },
  { grade: "B+", minPercentage: 70 },
  { grade: "B", minPercentage: 60 },
  { grade: "C", minPercentage: 50 },
  { grade: "D", minPercentage: 40 },
  { grade: "E", minPercentage: 0 },
]

export const DEFAULT_GRADE_SCALE_JSON = JSON.stringify(DEFAULT_GRADE_SCALE)

export const FAIL_GRADE = "F"

function cloneDefaultGradeScale() {
  return DEFAULT_GRADE_SCALE.map((band) => ({ ...band }))
}

export function normalizeGradeScale(scale: GradeBand[]) {
  return scale
    .map((band) => ({
      grade: band.grade.trim(),
      minPercentage: Math.round(band.minPercentage),
    }))
    .sort((a, b) => b.minPercentage - a.minPercentage)
}

export function isValidGradeScale(value: unknown): value is GradeBand[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) {
    return false
  }

  const labels = new Set<string>()
  const thresholds = new Set<number>()

  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof (item as GradeBand).grade !== "string" ||
      typeof (item as GradeBand).minPercentage !== "number"
    ) {
      return false
    }

    const grade = (item as GradeBand).grade.trim()
    const minPercentage = (item as GradeBand).minPercentage
    if (
      grade.length === 0 ||
      grade.length > 10 ||
      !Number.isInteger(minPercentage) ||
      minPercentage < 0 ||
      minPercentage > 100
    ) {
      return false
    }

    const labelKey = grade.toUpperCase()
    if (labels.has(labelKey) || thresholds.has(minPercentage)) {
      return false
    }
    labels.add(labelKey)
    thresholds.add(minPercentage)
  }

  return thresholds.has(0)
}

export function parseGradeScale(value: string | null | undefined): GradeBand[] {
  if (!value) {
    return cloneDefaultGradeScale()
  }

  try {
    const parsed: unknown = JSON.parse(value)
    if (isValidGradeScale(parsed)) {
      return normalizeGradeScale(parsed)
    }
  } catch {
    // Fall through to the default grade scale.
  }

  return cloneDefaultGradeScale()
}

export function computeGrade(
  percentage: number,
  passed: boolean,
  scale: GradeBand[] = DEFAULT_GRADE_SCALE
) {
  if (!passed) {
    return FAIL_GRADE
  }

  const ordered =
    scale.length > 0 ? normalizeGradeScale(scale) : cloneDefaultGradeScale()
  const matching = ordered.find((band) => percentage >= band.minPercentage)
  return matching?.grade ?? ordered[ordered.length - 1]?.grade ?? FAIL_GRADE
}

export function formatGradeScale(scale: GradeBand[]) {
  return normalizeGradeScale(scale)
    .map((band) => `${band.grade} ≥${band.minPercentage}%`)
    .join(" · ")
}
