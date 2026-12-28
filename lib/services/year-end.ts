import "server-only"

import type { BatchItem } from "drizzle-orm/batch"
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  notExists,
  sql,
} from "drizzle-orm"
import { alias } from "drizzle-orm/sqlite-core"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  admissionApplications,
  classes,
  enrollmentSubjects,
  enrollments,
  feeDues,
  sections,
  studentPromotionSubjects,
  studentPromotions,
  students,
  streams,
  subjects,
  users,
} from "@/lib/db/schema"
import {
  getAdmissionCatalog,
  validateAdmissionSelection,
} from "@/lib/services/admission"
import { formatInr, getTodayIsoDateIst } from "@/lib/studentLifecycle/format"

const listLimit = 500
const bindChunkSize = 80

function chunkValues<T>(values: readonly T[], size = bindChunkSize): T[][] {
  const chunks: T[][] = []
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size))
  }
  return chunks
}

function promotionSubjectInsertOperations(
  promotionId: number,
  subjectIds: number[]
): BatchItem<"sqlite">[] {
  const db = getDb()
  return chunkValues(subjectIds, 40).map((chunk) =>
    db.insert(studentPromotionSubjects).values(
      chunk.map((subjectId) => ({
        promotionId,
        subjectId,
      }))
    )
  )
}

function promotionSubjectInsertOperationsForSource(
  sourceApplicationId: number,
  subjectIds: number[]
): BatchItem<"sqlite">[] {
  const db = getDb()
  return chunkValues(subjectIds, 40).map((chunk) =>
    db.insert(studentPromotionSubjects).select(
      db
        .select({
          promotionId: studentPromotions.id,
          subjectId: subjects.id,
        })
        .from(studentPromotions)
        .innerJoin(subjects, inArray(subjects.id, chunk))
        .where(eq(studentPromotions.sourceApplicationId, sourceApplicationId))
    )
  )
}

async function loadUnpaidBalances(userIds: string[]) {
  const db = getDb()
  const rows = (
    await Promise.all(
      chunkValues(userIds).map((ids) =>
        db
          .select({
            userId: feeDues.userId,
            balancePaise: sql<number>`coalesce(sum(case when ${feeDues.totalPaise} > ${feeDues.paidPaise} then ${feeDues.totalPaise} - ${feeDues.paidPaise} else 0 end), 0)`,
          })
          .from(feeDues)
          .where(inArray(feeDues.userId, ids))
          .groupBy(feeDues.userId)
      )
    )
  ).flat()

  return new Map(
    rows.map((row) => [row.userId, Number(row.balancePaise)] as const)
  )
}

export type YearEndDecision = "promote" | "repeat" | "graduate"
export type YearEndPromotionStatus =
  | "awaiting_choice"
  | "choice_submitted"
  | "choice_approved"
  | "placed"
  | "graduated"

export type PromotionCatalog = NonNullable<
  Awaited<ReturnType<typeof getAdmissionCatalog>>
>

export type YearEndYearOption = {
  id: number
  label: string
  startDate: string
  endDate: string
  isActive: boolean
  enrollmentCount: number
  offeringCount: number
}

export type YearEndHistoryEntry = {
  applicationId: number
  academicYearId: number
  yearLabel: string
  startDate: string
  className: string
  sectionName: string
  streamName: string | null
  rollNumber: string
  subjects: Array<{
    id: number
    code: string
    name: string
    category: "language" | "compulsory" | "elective" | "additional"
  }>
}

export type PromotionSectionOption = {
  id: number
  name: string
  seatLimit: number
  occupiedSeats: number
}

export type PromotionChoiceSubject = {
  id: number
  code: string
  name: string
  category: "language" | "compulsory" | "elective" | "additional"
  streamId: number | null
}

export type YearEndPromotionInfo = {
  id: number
  decision: YearEndDecision
  status: YearEndPromotionStatus
  targetAcademicYearId: number | null
  targetYearLabel: string | null
  targetAcademicYearClassId: number | null
  targetClassName: string | null
  targetStreamId: number | null
  targetStreamName: string | null
  targetSectionId: number | null
  targetSectionName: string | null
  targetRollNumber: string | null
  placedAt: string | null
  choices: PromotionChoiceSubject[]
  issues: string[]
  hasInvalidOffering: boolean
  sections: PromotionSectionOption[]
  catalog: {
    streamsEnabled: boolean
    streams: Array<{ id: number; name: string }>
    subjects: PromotionChoiceSubject[]
    boardRules: {
      boardName: string
      minimumLanguages: number
      minimumCompulsory: number
      minimumElectives: number
      combinationNotes: string
    } | null
  } | null
}

export type YearEndStudentRow = {
  applicationId: number
  userId: string
  studentName: string
  studentNumber: string
  email: string
  rollNumber: string
  sectionName: string
  className: string
  classSortOrder: number
  streamName: string | null
  studentStatus: "active" | "graduated" | "left"
  sourceSubjects: PromotionChoiceSubject[]
  unpaidBalancePaise: number
  history: YearEndHistoryEntry[]
  promotion: YearEndPromotionInfo | null
}

export type YearEndWorkspace = {
  sourceYear: YearEndYearOption | null
  targetYear: YearEndYearOption | null
  targetOfferings: Array<{
    id: number
    classId: number
    className: string
    sortOrder: number
    streamsEnabled: boolean
    sectionCount: number
    subjectCount: number
    hasBoardRules: boolean
  }>
  students: YearEndStudentRow[]
}

export type StudentProgressionData = {
  status: "active" | "graduated" | "left"
  statusChangedAt: string | null
  promotions: Array<
    YearEndPromotionInfo & {
      sourceYearLabel: string
      sourceClassName: string
      createdAt: string
      updatedAt: string
    }
  >
  history: YearEndHistoryEntry[]
}

function normalizeClassNumber(className: string): number | null {
  const match = className.match(/(\d+)/)
  return match ? Number(match[1]) : null
}

function isClass11To12(sourceClassName: string, targetClassName: string) {
  return (
    normalizeClassNumber(sourceClassName) === 11 &&
    normalizeClassNumber(targetClassName) === 12
  )
}

function isClass10To11(sourceClassName: string, targetClassName: string) {
  return (
    normalizeClassNumber(sourceClassName) === 10 &&
    normalizeClassNumber(targetClassName) === 11
  )
}

export async function getYearEndYearOptions(): Promise<YearEndYearOption[]> {
  const db = getDb()
  const [yearRows, enrollmentCountRows, offeringCountRows] = await Promise.all([
    db
      .select({
        id: academicYears.id,
        label: academicYears.label,
        startDate: academicYears.startDate,
        endDate: academicYears.endDate,
        isActive: academicYears.isActive,
      })
      .from(academicYears)
      .orderBy(desc(academicYears.startDate), desc(academicYears.id))
      .limit(listLimit),
    db
      .select({
        academicYearId: academicYearClasses.academicYearId,
        total: count(enrollments.applicationId),
      })
      .from(enrollments)
      .innerJoin(
        academicYearClasses,
        eq(enrollments.academicYearClassId, academicYearClasses.id)
      )
      .groupBy(academicYearClasses.academicYearId),
    db
      .select({
        academicYearId: academicYearClasses.academicYearId,
        total: count(academicYearClasses.id),
      })
      .from(academicYearClasses)
      .groupBy(academicYearClasses.academicYearId),
  ])

  const enrollmentsByYear = new Map(
    enrollmentCountRows.map((row) => [row.academicYearId, Number(row.total)])
  )
  const offeringsByYear = new Map(
    offeringCountRows.map((row) => [row.academicYearId, Number(row.total)])
  )

  return yearRows.map((year) => ({
    ...year,
    enrollmentCount: enrollmentsByYear.get(year.id) ?? 0,
    offeringCount: offeringsByYear.get(year.id) ?? 0,
  }))
}

async function loadHistories(
  userIds: string[]
): Promise<Map<string, YearEndHistoryEntry[]>> {
  const result = new Map<string, YearEndHistoryEntry[]>()
  if (userIds.length === 0) return result

  const db = getDb()
  const enrollmentRows = (
    await Promise.all(
      chunkValues(userIds).map((ids) =>
        db
          .select({
            applicationId: enrollments.applicationId,
            userId: enrollments.userId,
            academicYearId: academicYears.id,
            yearLabel: academicYears.label,
            startDate: academicYears.startDate,
            className: classes.name,
            classSortOrder: classes.sortOrder,
            sectionName: sections.name,
            streamName: streams.name,
            rollNumber: enrollments.rollNumber,
          })
          .from(enrollments)
          .innerJoin(
            academicYearClasses,
            eq(enrollments.academicYearClassId, academicYearClasses.id)
          )
          .innerJoin(
            academicYears,
            eq(academicYearClasses.academicYearId, academicYears.id)
          )
          .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
          .innerJoin(sections, eq(enrollments.sectionId, sections.id))
          .leftJoin(streams, eq(enrollments.streamId, streams.id))
          .where(inArray(enrollments.userId, ids))
          .orderBy(desc(academicYears.startDate), asc(classes.sortOrder))
          .limit(listLimit * 4)
      )
    )
  )
    .flat()
    .slice(0, listLimit * 4)

  if (enrollmentRows.length === 0) return result

  const historyApplicationIds = enrollmentRows.map((row) => row.applicationId)
  const subjectRows = (
    await Promise.all(
      chunkValues(historyApplicationIds).map((ids) =>
        db
          .select({
            applicationId: enrollmentSubjects.applicationId,
            id: subjects.id,
            code: subjects.code,
            name: subjects.name,
            category: subjects.category,
          })
          .from(enrollmentSubjects)
          .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
          .where(inArray(enrollmentSubjects.applicationId, ids))
          .orderBy(asc(subjects.name))
          .limit(listLimit * 16)
      )
    )
  )
    .flat()
    .slice(0, listLimit * 16)

  const subjectsByApplication = new Map<
    number,
    YearEndHistoryEntry["subjects"]
  >()
  for (const subject of subjectRows) {
    const list = subjectsByApplication.get(subject.applicationId) ?? []
    list.push({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      category: subject.category,
    })
    subjectsByApplication.set(subject.applicationId, list)
  }

  for (const row of enrollmentRows) {
    const list = result.get(row.userId) ?? []
    list.push({
      applicationId: row.applicationId,
      academicYearId: row.academicYearId,
      yearLabel: row.yearLabel,
      startDate: row.startDate,
      className: row.className,
      sectionName: row.sectionName,
      streamName: row.streamName,
      rollNumber: row.rollNumber,
      subjects: subjectsByApplication.get(row.applicationId) ?? [],
    })
    result.set(row.userId, list)
  }

  return result
}

export async function getStudentAcademicHistory(
  userId: string
): Promise<YearEndHistoryEntry[]> {
  const histories = await loadHistories([userId])
  return histories.get(userId) ?? []
}

async function loadCatalogs(offeringIds: Array<number | null>) {
  const ids = Array.from(
    new Set(offeringIds.filter((id): id is number => id !== null))
  )
  const entries = await Promise.all(
    ids.map(async (id) => [id, await getAdmissionCatalog(id)] as const)
  )
  const map = new Map<number, PromotionCatalog>()
  for (const [id, catalog] of entries) {
    if (catalog) map.set(id, catalog)
  }
  return map
}

function toCatalogSummary(
  catalog: PromotionCatalog | undefined
): YearEndPromotionInfo["catalog"] {
  if (!catalog) return null
  return {
    streamsEnabled: catalog.streamsEnabled,
    streams: catalog.streams,
    subjects: catalog.subjects.map((subject) => ({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      category: subject.category,
      streamId: subject.streamId,
    })),
    boardRules: catalog.boardRules
      ? {
          boardName: catalog.boardRules.boardName,
          minimumLanguages: catalog.boardRules.minimumLanguages,
          minimumCompulsory: catalog.boardRules.minimumCompulsory,
          minimumElectives: catalog.boardRules.minimumElectives,
          combinationNotes: catalog.boardRules.combinationNotes,
        }
      : null,
  }
}

async function loadSectionsByOffering(offeringIds: Array<number | null>) {
  const ids = Array.from(
    new Set(offeringIds.filter((id): id is number => id !== null))
  )
  const map = new Map<number, PromotionSectionOption[]>()
  if (ids.length === 0) return map

  const db = getDb()
  const rows = (
    await Promise.all(
      chunkValues(ids).map((chunk) =>
        db
          .select({
            id: sections.id,
            academicYearClassId: sections.academicYearClassId,
            name: sections.name,
            seatLimit: sections.seatLimit,
            occupiedSeats: count(enrollments.applicationId),
          })
          .from(sections)
          .leftJoin(enrollments, eq(enrollments.sectionId, sections.id))
          .where(inArray(sections.academicYearClassId, chunk))
          .groupBy(sections.id)
          .orderBy(asc(sections.name))
          .limit(listLimit)
      )
    )
  )
    .flat()
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.academicYearClassId - right.academicYearClassId
    )
    .slice(0, listLimit)

  for (const row of rows) {
    const list = map.get(row.academicYearClassId) ?? []
    list.push({
      id: row.id,
      name: row.name,
      seatLimit: row.seatLimit,
      occupiedSeats: Number(row.occupiedSeats),
    })
    map.set(row.academicYearClassId, list)
  }
  return map
}

function buildPromotionInfo(input: {
  promotion: {
    id: number
    decision: YearEndDecision
    status: YearEndPromotionStatus
    targetAcademicYearId: number | null
    targetYearLabel: string | null
    targetAcademicYearClassId: number | null
    targetClassName: string | null
    targetStreamId: number | null
    targetStreamName: string | null
    targetSectionId: number | null
    targetSectionName: string | null
    targetRollNumber: string | null
    placedAt: string | null
  }
  choiceSubjects: PromotionChoiceSubject[]
  catalog: PromotionCatalog | undefined
  sections: PromotionSectionOption[]
}): YearEndPromotionInfo {
  const { promotion, choiceSubjects, catalog, sections: sectionOptions } = input
  const validation = catalog
    ? validateAdmissionSelection(
        catalog,
        promotion.targetStreamId ?? undefined,
        choiceSubjects.map((subject) => subject.id)
      )
    : {
        issues: [
          "The target class offering or its subject configuration was not found.",
        ],
        hasInvalidOffering: true,
      }

  const issues =
    promotion.status === "placed" || promotion.status === "graduated"
      ? []
      : validation.issues

  return {
    ...promotion,
    choices: choiceSubjects,
    issues,
    hasInvalidOffering: validation.hasInvalidOffering,
    sections: sectionOptions,
    catalog: toCatalogSummary(catalog),
  }
}

export async function getYearEndWorkspace(
  sourceYearId: number,
  targetYearId: number | null
): Promise<YearEndWorkspace | null> {
  const db = getDb()
  const yearOptions = await getYearEndYearOptions()
  const sourceYear =
    yearOptions.find((year) => year.id === sourceYearId) ?? null
  if (!sourceYear) return null
  const targetYear =
    targetYearId !== null
      ? (yearOptions.find((year) => year.id === targetYearId) ?? null)
      : null

  const targetOfferings = targetYear
    ? await db
        .select({
          id: academicYearClasses.id,
          classId: classes.id,
          className: classes.name,
          sortOrder: classes.sortOrder,
          streamsEnabled: academicYearClasses.streamsEnabled,
          sectionCount: sql<number>`(
            select count(*) from ${sections}
            where ${sections.academicYearClassId} = ${academicYearClasses.id}
          )`,
          subjectCount: sql<number>`(
            select count(*) from ${subjects}
            where ${subjects.academicYearClassId} = ${academicYearClasses.id}
          )`,
          hasBoardRules: sql<number>`exists (
            select 1 from board_rules br
            where br.academic_year_class_id = ${academicYearClasses.id}
          )`,
        })
        .from(academicYearClasses)
        .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
        .where(eq(academicYearClasses.academicYearId, targetYear.id))
        .orderBy(asc(classes.sortOrder))
        .limit(listLimit)
    : []

  const studentRows = await db
    .select({
      applicationId: enrollments.applicationId,
      userId: enrollments.userId,
      rollNumber: enrollments.rollNumber,
      streamName: streams.name,
      sectionName: sections.name,
      className: classes.name,
      classSortOrder: classes.sortOrder,
      studentName: users.name,
      email: users.email,
      studentNumber: students.studentNumber,
      studentStatus: students.status,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .where(eq(academicYearClasses.academicYearId, sourceYear.id))
    .orderBy(
      asc(classes.sortOrder),
      asc(sections.name),
      asc(enrollments.rollNumber)
    )
    .limit(listLimit)

  if (studentRows.length === 0) {
    return {
      sourceYear,
      targetYear,
      targetOfferings: targetOfferings.map((r) => ({
        ...r,
        sectionCount: Number(r.sectionCount),
        subjectCount: Number(r.subjectCount),
        hasBoardRules: Boolean(r.hasBoardRules),
      })),
      students: [],
    }
  }

  const applicationIds = studentRows.map((row) => row.applicationId)
  const userIds = Array.from(new Set(studentRows.map((row) => row.userId)))

  const sourceSubjectRows = (
    await Promise.all(
      chunkValues(applicationIds).map((ids) =>
        db
          .select({
            applicationId: enrollmentSubjects.applicationId,
            id: subjects.id,
            code: subjects.code,
            name: subjects.name,
            category: subjects.category,
            streamId: subjects.streamId,
          })
          .from(enrollmentSubjects)
          .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
          .where(inArray(enrollmentSubjects.applicationId, ids))
          .orderBy(asc(subjects.name))
          .limit(listLimit * 4)
      )
    )
  )
    .flat()
    .slice(0, listLimit * 4)

  const sourceSubjectsByApplication = new Map<
    number,
    PromotionChoiceSubject[]
  >()
  for (const subject of sourceSubjectRows) {
    const list = sourceSubjectsByApplication.get(subject.applicationId) ?? []
    list.push({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      category: subject.category,
      streamId: subject.streamId,
    })
    sourceSubjectsByApplication.set(subject.applicationId, list)
  }

  const sourceYearsAlias = alias(academicYears, "promotion_source_year")
  const targetYearsAlias = alias(academicYears, "promotion_target_year")
  const sourceOfferingsAlias = alias(
    academicYearClasses,
    "promotion_source_offering"
  )
  const targetOfferingsAlias = alias(
    academicYearClasses,
    "promotion_target_offering"
  )
  const sourceClassesAlias = alias(classes, "promotion_source_class")
  const targetClassesAlias = alias(classes, "promotion_target_class")
  const targetStreamsAlias = alias(streams, "promotion_target_stream")
  const targetSectionsAlias = alias(sections, "promotion_target_section")

  const promotionRows = await db
    .select({
      id: studentPromotions.id,
      sourceApplicationId: studentPromotions.sourceApplicationId,
      userId: studentPromotions.userId,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetAcademicYearId: studentPromotions.targetAcademicYearId,
      targetYearLabel: targetYearsAlias.label,
      targetAcademicYearClassId: studentPromotions.targetAcademicYearClassId,
      targetClassName: targetClassesAlias.name,
      targetStreamId: studentPromotions.targetStreamId,
      targetStreamName: targetStreamsAlias.name,
      targetSectionId: studentPromotions.targetSectionId,
      targetSectionName: targetSectionsAlias.name,
      targetRollNumber: enrollments.rollNumber,
      placedAt: studentPromotions.placedAt,
    })
    .from(studentPromotions)
    .innerJoin(
      sourceYearsAlias,
      eq(studentPromotions.sourceAcademicYearId, sourceYearsAlias.id)
    )
    .innerJoin(
      sourceOfferingsAlias,
      eq(studentPromotions.sourceAcademicYearClassId, sourceOfferingsAlias.id)
    )
    .innerJoin(
      sourceClassesAlias,
      eq(sourceOfferingsAlias.classId, sourceClassesAlias.id)
    )
    .leftJoin(
      targetYearsAlias,
      eq(studentPromotions.targetAcademicYearId, targetYearsAlias.id)
    )
    .leftJoin(
      targetOfferingsAlias,
      eq(studentPromotions.targetAcademicYearClassId, targetOfferingsAlias.id)
    )
    .leftJoin(
      targetClassesAlias,
      eq(targetOfferingsAlias.classId, targetClassesAlias.id)
    )
    .leftJoin(
      targetStreamsAlias,
      eq(studentPromotions.targetStreamId, targetStreamsAlias.id)
    )
    .leftJoin(
      targetSectionsAlias,
      eq(studentPromotions.targetSectionId, targetSectionsAlias.id)
    )
    .leftJoin(
      enrollments,
      eq(enrollments.applicationId, studentPromotions.targetApplicationId)
    )
    .where(eq(studentPromotions.sourceAcademicYearId, sourceYear.id))
    .limit(listLimit)

  const promotionIds = promotionRows.map((row) => row.id)
  const promotionSubjectRows = (
    await Promise.all(
      chunkValues(promotionIds).map((ids) =>
        db
          .select({
            promotionId: studentPromotionSubjects.promotionId,
            id: subjects.id,
            code: subjects.code,
            name: subjects.name,
            category: subjects.category,
            streamId: subjects.streamId,
          })
          .from(studentPromotionSubjects)
          .innerJoin(
            subjects,
            eq(studentPromotionSubjects.subjectId, subjects.id)
          )
          .where(inArray(studentPromotionSubjects.promotionId, ids))
          .orderBy(asc(subjects.name))
          .limit(listLimit * 4)
      )
    )
  )
    .flat()
    .slice(0, listLimit * 4)

  const promotionSubjectsByPromotion = new Map<
    number,
    PromotionChoiceSubject[]
  >()
  for (const subject of promotionSubjectRows) {
    const list = promotionSubjectsByPromotion.get(subject.promotionId) ?? []
    list.push({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      category: subject.category,
      streamId: subject.streamId,
    })
    promotionSubjectsByPromotion.set(subject.promotionId, list)
  }

  const [balancesByUser, histories, catalogs, sectionsByOffering] =
    await Promise.all([
      loadUnpaidBalances(userIds),
      loadHistories(userIds),
      loadCatalogs(promotionRows.map((row) => row.targetAcademicYearClassId)),
      loadSectionsByOffering(
        promotionRows.map((row) => row.targetAcademicYearClassId)
      ),
    ])

  const promotionBySourceApplication = new Map<number, YearEndPromotionInfo>()
  for (const row of promotionRows) {
    const catalog = row.targetAcademicYearClassId
      ? catalogs.get(row.targetAcademicYearClassId)
      : undefined
    promotionBySourceApplication.set(
      row.sourceApplicationId,
      buildPromotionInfo({
        promotion: row,
        choiceSubjects: promotionSubjectsByPromotion.get(row.id) ?? [],
        catalog,
        sections: row.targetAcademicYearClassId
          ? (sectionsByOffering.get(row.targetAcademicYearClassId) ?? [])
          : [],
      })
    )
  }

  const cohortStudents: YearEndStudentRow[] = studentRows.map((row) => ({
    ...row,
    sourceSubjects: sourceSubjectsByApplication.get(row.applicationId) ?? [],
    unpaidBalancePaise: balancesByUser.get(row.userId) ?? 0,
    history: histories.get(row.userId) ?? [],
    promotion: promotionBySourceApplication.get(row.applicationId) ?? null,
  }))

  return {
    sourceYear,
    targetYear,
    targetOfferings: targetOfferings.map((offering) => ({
      ...offering,
      sectionCount: Number(offering.sectionCount),
      subjectCount: Number(offering.subjectCount),
      hasBoardRules: Boolean(offering.hasBoardRules),
    })),
    students: cohortStudents,
  }
}

function pickPromotedOffering<
  T extends { classId: number; sortOrder: number; className: string },
>(
  offerings: T[],
  sourceClassId: number,
  sourceSortOrder: number,
  decision: "promote" | "repeat"
): T | null {
  if (decision === "repeat") {
    return (
      offerings.find((offering) => offering.classId === sourceClassId) ?? null
    )
  }
  return (
    offerings
      .filter((offering) => offering.sortOrder > sourceSortOrder)
      .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null
  )
}

function allowedTargetSubjects(
  catalog: PromotionCatalog,
  targetStreamId: number | null
) {
  return catalog.subjects.filter(
    (subject) =>
      subject.streamId === null ||
      (catalog.streamsEnabled &&
        targetStreamId !== null &&
        subject.streamId === targetStreamId)
  )
}

function computePrefill(input: {
  catalog: PromotionCatalog
  sourceClassName: string
  targetClassName: string
  sourceStreamName: string | null
  sourceSubjectCodes: Set<string>
}) {
  const { catalog, sourceClassName, targetClassName } = input
  const targetStream = catalog.streamsEnabled
    ? (catalog.streams.find(
        (stream) =>
          input.sourceStreamName !== null &&
          stream.name.toLowerCase() === input.sourceStreamName.toLowerCase()
      ) ?? null)
    : null
  const targetStreamId = catalog.streamsEnabled
    ? (targetStream?.id ?? null)
    : null
  const targetSubjects = allowedTargetSubjects(catalog, targetStreamId)

  if (isClass11To12(sourceClassName, targetClassName)) {
    const chosen = targetSubjects
      .filter((subject) => input.sourceSubjectCodes.has(subject.code))
      .map((subject) => subject.id)
    const validation = validateAdmissionSelection(
      catalog,
      targetStreamId ?? undefined,
      chosen
    )
    return {
      targetStreamId,
      subjectIds: chosen,
      status:
        validation.issues.length === 0 && !validation.hasInvalidOffering
          ? ("choice_approved" as const)
          : ("choice_submitted" as const),
    }
  }

  if (isClass10To11(sourceClassName, targetClassName)) {
    return {
      targetStreamId,
      subjectIds: [] as number[],
      status: "awaiting_choice" as const,
    }
  }

  const core = targetSubjects
    .filter(
      (subject) =>
        subject.category === "language" || subject.category === "compulsory"
    )
    .map((subject) => subject.id)
  const carried = targetSubjects
    .filter((subject) => input.sourceSubjectCodes.has(subject.code))
    .map((subject) => subject.id)
  const subjectIds = Array.from(new Set([...core, ...carried]))
  const validation = validateAdmissionSelection(
    catalog,
    targetStreamId ?? undefined,
    subjectIds
  )

  return {
    targetStreamId,
    subjectIds,
    status:
      validation.issues.length === 0 && !validation.hasInvalidOffering
        ? ("choice_approved" as const)
        : ("choice_submitted" as const),
  }
}

export type ApplyDecisionsResult = {
  applied: number
  errors: string[]
}

export async function applyYearEndDecisions(input: {
  sourceYearId: number
  targetYearId: number | null
  applicationIds: number[]
  decision: YearEndDecision
  acknowledgeUnpaidBalance: boolean
  adminId: string
}): Promise<ApplyDecisionsResult> {
  const db = getDb()
  const now = new Date().toISOString()
  const errors: string[] = []
  let applied = 0
  const applicationIds = Array.from(new Set(input.applicationIds))

  if (applicationIds.length > listLimit) {
    return {
      applied: 0,
      errors: [`Select no more than ${listLimit} students at a time.`],
    }
  }

  const [sourceYear] = await db
    .select({
      id: academicYears.id,
      label: academicYears.label,
      startDate: academicYears.startDate,
    })
    .from(academicYears)
    .where(eq(academicYears.id, input.sourceYearId))
    .limit(1)

  if (!sourceYear) {
    return { applied: 0, errors: ["Select a valid source academic year."] }
  }

  const sourceRows = (
    await Promise.all(
      chunkValues(applicationIds).map((ids) =>
        db
          .select({
            applicationId: enrollments.applicationId,
            userId: enrollments.userId,
            academicYearClassId: enrollments.academicYearClassId,
            classId: classes.id,
            className: classes.name,
            sortOrder: classes.sortOrder,
            streamId: enrollments.streamId,
            streamName: streams.name,
            studentName: users.name,
            studentStatus: students.status,
          })
          .from(enrollments)
          .innerJoin(students, eq(enrollments.userId, students.userId))
          .innerJoin(users, eq(enrollments.userId, users.id))
          .innerJoin(
            academicYearClasses,
            eq(enrollments.academicYearClassId, academicYearClasses.id)
          )
          .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
          .leftJoin(streams, eq(enrollments.streamId, streams.id))
          .where(
            and(
              eq(academicYearClasses.academicYearId, sourceYear.id),
              inArray(enrollments.applicationId, ids)
            )
          )
          .limit(listLimit)
      )
    )
  )
    .flat()
    .slice(0, listLimit)

  const sourceByApplication = new Map(
    sourceRows.map((row) => [row.applicationId, row])
  )
  const userIds = Array.from(new Set(sourceRows.map((row) => row.userId)))

  const [
    existingPromotions,
    sourceSubjectRows,
    targetOfferings,
    laterEnrollmentRows,
  ] = await Promise.all([
    Promise.all(
      chunkValues(applicationIds).map((ids) =>
        db
          .select()
          .from(studentPromotions)
          .where(inArray(studentPromotions.sourceApplicationId, ids))
          .limit(listLimit)
      )
    ).then((rows) => rows.flat().slice(0, listLimit)),
    Promise.all(
      chunkValues(applicationIds).map((ids) =>
        db
          .select({
            applicationId: enrollmentSubjects.applicationId,
            code: subjects.code,
          })
          .from(enrollmentSubjects)
          .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
          .where(inArray(enrollmentSubjects.applicationId, ids))
          .limit(listLimit * 4)
      )
    ).then((rows) => rows.flat().slice(0, listLimit * 4)),
    input.targetYearId !== null
      ? db
          .select({
            id: academicYearClasses.id,
            classId: classes.id,
            className: classes.name,
            sortOrder: classes.sortOrder,
            streamsEnabled: academicYearClasses.streamsEnabled,
          })
          .from(academicYearClasses)
          .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
          .where(eq(academicYearClasses.academicYearId, input.targetYearId))
          .orderBy(asc(classes.sortOrder))
          .limit(listLimit)
      : Promise.resolve([]),
    Promise.all(
      chunkValues(userIds).map((ids) =>
        db
          .select({ userId: enrollments.userId })
          .from(enrollments)
          .innerJoin(
            academicYearClasses,
            eq(enrollments.academicYearClassId, academicYearClasses.id)
          )
          .innerJoin(
            academicYears,
            eq(academicYearClasses.academicYearId, academicYears.id)
          )
          .where(
            and(
              inArray(enrollments.userId, ids),
              gt(academicYears.startDate, sourceYear.startDate)
            )
          )
          .limit(listLimit)
      )
    ).then((rows) => rows.flat().slice(0, listLimit)),
  ])

  const existingBySource = new Map(
    existingPromotions.map((promotion) => [
      promotion.sourceApplicationId,
      promotion,
    ])
  )
  const sourceCodesByApplication = new Map<number, Set<string>>()
  for (const row of sourceSubjectRows) {
    const codes =
      sourceCodesByApplication.get(row.applicationId) ?? new Set<string>()
    codes.add(row.code)
    sourceCodesByApplication.set(row.applicationId, codes)
  }
  const laterEnrollmentUserIds = new Set(
    laterEnrollmentRows.map((row) => row.userId)
  )
  const balancesByUser =
    input.decision === "graduate"
      ? await loadUnpaidBalances(userIds)
      : new Map<string, number>()

  if (
    input.decision === "graduate" &&
    input.acknowledgeUnpaidBalance !== true
  ) {
    const balancesToAcknowledge = sourceRows
      .filter(
        (row) =>
          row.studentStatus === "active" &&
          existingBySource.get(row.applicationId)?.status !== "placed" &&
          existingBySource.get(row.applicationId)?.status !== "graduated" &&
          !laterEnrollmentUserIds.has(row.userId) &&
          (balancesByUser.get(row.userId) ?? 0) > 0
      )
      .map(
        (row) =>
          `${row.studentName} (${formatInr(balancesByUser.get(row.userId) ?? 0)})`
      )
    if (balancesToAcknowledge.length > 0) {
      return {
        applied: 0,
        errors: [
          `Graduation requires acknowledgement of all-year unpaid balances. Review: ${balancesToAcknowledge.join("; ")}.`,
        ],
      }
    }
  }

  if (input.decision !== "graduate" && input.targetYearId === null) {
    return {
      applied: 0,
      errors: [
        "Select a target academic year before promoting or repeating students.",
      ],
    }
  }

  if (
    input.decision !== "graduate" &&
    input.targetYearId !== null &&
    input.targetYearId === input.sourceYearId
  ) {
    return {
      applied: 0,
      errors: [
        "The target academic year must be different from the source academic year.",
      ],
    }
  }

  for (const applicationId of applicationIds) {
    const source = sourceByApplication.get(applicationId)
    if (!source) {
      errors.push(
        `Application #${applicationId} is not enrolled in ${sourceYear.label}.`
      )
      continue
    }

    const existing = existingBySource.get(source.applicationId)
    const [currentStudent] = await db
      .select({ status: students.status })
      .from(students)
      .where(eq(students.userId, source.userId))
      .limit(1)
    if (!currentStudent) {
      errors.push(`${source.studentName} no longer has a student record.`)
      continue
    }
    if (currentStudent.status !== "active") {
      errors.push(
        `${source.studentName} is marked ${currentStudent.status}; only active students can receive a year-end decision.`
      )
      continue
    }

    if (existing?.status === "placed" || existing?.status === "graduated") {
      errors.push(
        `${source.studentName} already has a completed year-end record.`
      )
      continue
    }

    if (laterEnrollmentUserIds.has(source.userId)) {
      errors.push(
        `${source.studentName} already has an enrollment in a later academic year.`
      )
      continue
    }

    try {
      if (input.decision === "graduate") {
        const ops: BatchItem<"sqlite">[] = []
        if (existing) {
          ops.push(
            db
              .delete(studentPromotionSubjects)
              .where(eq(studentPromotionSubjects.promotionId, existing.id)),
            db
              .update(studentPromotions)
              .set({
                decision: "graduate",
                status: "graduated",
                targetAcademicYearId: null,
                targetAcademicYearClassId: null,
                targetStreamId: null,
                targetSectionId: null,
                targetApplicationId: null,
                placedAt: null,
                updatedAt: now,
              })
              .where(eq(studentPromotions.id, existing.id))
          )
        } else {
          ops.push(
            db.insert(studentPromotions).values({
              sourceAcademicYearId: sourceYear.id,
              sourceAcademicYearClassId: source.academicYearClassId,
              sourceApplicationId: source.applicationId,
              userId: source.userId,
              decision: "graduate",
              status: "graduated",
              targetAcademicYearId: null,
              targetAcademicYearClassId: null,
              targetStreamId: null,
              targetSectionId: null,
              targetApplicationId: null,
              placedAt: null,
              createdBy: input.adminId,
              createdAt: now,
              updatedAt: now,
            })
          )
        }
        ops.push(
          db
            .update(students)
            .set({
              status: "graduated",
              statusChangedAt: getTodayIsoDateIst(),
            })
            .where(
              and(
                eq(students.userId, source.userId),
                eq(students.status, "active")
              )
            )
        )
        const [firstOperation, ...remaining] = ops
        await db.batch([firstOperation, ...remaining])
        applied += 1
        continue
      }

      const targetOffering = pickPromotedOffering(
        targetOfferings,
        source.classId,
        source.sortOrder,
        input.decision
      )
      if (!targetOffering) {
        errors.push(
          `${source.studentName}: no ${input.decision === "repeat" ? "same-class" : "next-class"} offering is configured in the target academic year for ${source.className}.`
        )
        continue
      }

      const [sectionRow] = await db
        .select({ total: count(sections.id) })
        .from(sections)
        .where(eq(sections.academicYearClassId, targetOffering.id))
        .limit(1)
      if (Number(sectionRow?.total ?? 0) === 0) {
        errors.push(
          `${source.studentName}: no sections are configured for ${targetOffering.className} in the target academic year.`
        )
        continue
      }

      const catalog = await getAdmissionCatalog(targetOffering.id)
      if (!catalog) {
        errors.push(
          `${source.studentName}: the target class offering could not be loaded.`
        )
        continue
      }

      const sourceCodes =
        sourceCodesByApplication.get(source.applicationId) ?? new Set<string>()
      const prefill = computePrefill({
        catalog,
        sourceClassName: source.className,
        targetClassName: targetOffering.className,
        sourceStreamName: source.streamName,
        sourceSubjectCodes: sourceCodes,
      })

      const promotionValues = {
        decision: input.decision,
        status: prefill.status,
        targetAcademicYearId: input.targetYearId,
        targetAcademicYearClassId: targetOffering.id,
        targetStreamId: prefill.targetStreamId,
        targetSectionId: null,
        targetApplicationId: null,
        placedAt: null,
        updatedAt: now,
      }

      const ops: BatchItem<"sqlite">[] = []
      if (existing) {
        ops.push(
          db
            .update(studentPromotions)
            .set(promotionValues)
            .where(eq(studentPromotions.id, existing.id)),
          db
            .delete(studentPromotionSubjects)
            .where(eq(studentPromotionSubjects.promotionId, existing.id))
        )
        ops.push(
          ...promotionSubjectInsertOperations(
            existing.id,
            prefill.subjectIds
          )
        )
      } else {
        ops.push(
          db.insert(studentPromotions).values({
            sourceAcademicYearId: sourceYear.id,
            sourceAcademicYearClassId: source.academicYearClassId,
            sourceApplicationId: source.applicationId,
            userId: source.userId,
            ...promotionValues,
            createdBy: input.adminId,
            createdAt: now,
          }),
          ...promotionSubjectInsertOperationsForSource(
            source.applicationId,
            prefill.subjectIds
          )
        )
      }

      const [firstOperation, ...remaining] = ops
      if (firstOperation) {
        await db.batch([firstOperation, ...remaining])
      }

      applied += 1
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error"
      errors.push(`${source.studentName}: ${message}`)
    }
  }

  return { applied, errors }
}

export async function saveStudentPromotionChoices(input: {
  promotionId: number
  userId: string
  streamId: number | undefined
  subjectIds: number[]
}): Promise<
  | { ok: true; message: string; hasIssues: boolean }
  | { ok: false; error: string }
> {
  const db = getDb()
  const [promotion] = await db
    .select({
      id: studentPromotions.id,
      userId: studentPromotions.userId,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetAcademicYearClassId: studentPromotions.targetAcademicYearClassId,
      studentStatus: students.status,
    })
    .from(studentPromotions)
    .innerJoin(students, eq(studentPromotions.userId, students.userId))
    .where(
      and(
        eq(studentPromotions.id, input.promotionId),
        eq(studentPromotions.userId, input.userId)
      )
    )
    .limit(1)

  if (!promotion) {
    return { ok: false, error: "This year-end record could not be found." }
  }
  if (promotion.decision === "graduate" || promotion.status === "graduated") {
    return {
      ok: false,
      error: "Graduated students do not choose subject options.",
    }
  }
  if (promotion.status === "choice_approved" || promotion.status === "placed") {
    return {
      ok: false,
      error: "These subject choices are already approved and cannot be edited.",
    }
  }
  if (promotion.studentStatus !== "active") {
    return {
      ok: false,
      error: "Only active students can submit progression choices.",
    }
  }
  if (!promotion.targetAcademicYearClassId) {
    return { ok: false, error: "The target class offering is not configured." }
  }

  const catalog = await getAdmissionCatalog(promotion.targetAcademicYearClassId)
  if (!catalog) {
    return {
      ok: false,
      error: "The target class offering could not be found.",
    }
  }

  const uniqueSubjectIds = Array.from(new Set(input.subjectIds))
  const validation = validateAdmissionSelection(
    catalog,
    input.streamId,
    uniqueSubjectIds
  )
  if (validation.hasInvalidOffering) {
    return {
      ok: false,
      error:
        validation.issues.join(" ") || "Choose valid subjects for this class.",
    }
  }

  const now = new Date().toISOString()
  const ops: BatchItem<"sqlite">[] = [
    db
      .delete(studentPromotionSubjects)
      .where(eq(studentPromotionSubjects.promotionId, promotion.id)),
    db
      .update(studentPromotions)
      .set({
        targetStreamId: input.streamId ?? null,
        status: "choice_submitted",
        updatedAt: now,
      })
      .where(eq(studentPromotions.id, promotion.id)),
  ]
  ops.push(
    ...promotionSubjectInsertOperations(promotion.id, uniqueSubjectIds)
  )
  const [firstOperation, ...remaining] = ops
  await db.batch([firstOperation, ...remaining])

  return {
    ok: true,
    hasIssues: validation.issues.length > 0,
    message:
      validation.issues.length > 0
        ? `Choices submitted for school review. Review flags: ${validation.issues.join(" ")}`
        : "Choices submitted for school approval.",
  }
}

export async function approveStudentPromotionChoices(
  promotionId: number
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const db = getDb()
  const [promotion] = await db
    .select({
      id: studentPromotions.id,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetAcademicYearClassId: studentPromotions.targetAcademicYearClassId,
      targetStreamId: studentPromotions.targetStreamId,
      studentStatus: students.status,
    })
    .from(studentPromotions)
    .innerJoin(students, eq(studentPromotions.userId, students.userId))
    .where(eq(studentPromotions.id, promotionId))
    .limit(1)

  if (!promotion) {
    return { ok: false, error: "This year-end record could not be found." }
  }
  if (promotion.decision === "graduate" || promotion.status === "graduated") {
    return { ok: false, error: "This student is marked for graduation." }
  }
  if (promotion.studentStatus !== "active") {
    return {
      ok: false,
      error: "Only active students can have progression choices approved.",
    }
  }
  if (promotion.status === "placed") {
    return { ok: false, error: "This student is already placed." }
  }
  if (promotion.status === "choice_approved") {
    return { ok: true, message: "Choices were already approved." }
  }
  if (promotion.status !== "choice_submitted") {
    return {
      ok: false,
      error: "The student has not submitted choices for review yet.",
    }
  }
  if (!promotion.targetAcademicYearClassId) {
    return { ok: false, error: "The target class offering is not configured." }
  }

  const catalog = await getAdmissionCatalog(promotion.targetAcademicYearClassId)
  if (!catalog) {
    return { ok: false, error: "The target class offering could not be found." }
  }

  const choiceRows = await db
    .select({ subjectId: studentPromotionSubjects.subjectId })
    .from(studentPromotionSubjects)
    .where(eq(studentPromotionSubjects.promotionId, promotion.id))
  const validation = validateAdmissionSelection(
    catalog,
    promotion.targetStreamId ?? undefined,
    choiceRows.map((row) => row.subjectId)
  )
  if (validation.issues.length > 0 || validation.hasInvalidOffering) {
    return {
      ok: false,
      error: `Resolve the choice issues before approval: ${validation.issues.join(" ")}`,
    }
  }

  const updated = await db
    .update(studentPromotions)
    .set({ status: "choice_approved", updatedAt: new Date().toISOString() })
    .where(
      and(
        eq(studentPromotions.id, promotion.id),
        eq(studentPromotions.status, "choice_submitted"),
        sql`exists (
          select 1 from ${students} st
          where st.user_id = ${studentPromotions.userId}
            and st.status = 'active'
        )`
      )
    )
    .returning({ id: studentPromotions.id })

  if (updated.length === 0) {
    return {
      ok: false,
      error:
        "Only active students with submitted choices can have choices approved.",
    }
  }

  return { ok: true, message: "Progression choices approved." }
}

export async function placePromotedStudent(input: {
  promotionId: number
  sectionId: number
  adminId: string
}): Promise<
  | { ok: true; message: string; rollNumber: string }
  | { ok: false; error: string }
> {
  const db = getDb()
  const [promotion] = await db
    .select({
      id: studentPromotions.id,
      userId: studentPromotions.userId,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetAcademicYearId: studentPromotions.targetAcademicYearId,
      targetAcademicYearClassId: studentPromotions.targetAcademicYearClassId,
      targetStreamId: studentPromotions.targetStreamId,
      studentName: users.name,
      studentStatus: students.status,
    })
    .from(studentPromotions)
    .innerJoin(users, eq(studentPromotions.userId, users.id))
    .innerJoin(students, eq(studentPromotions.userId, students.userId))
    .where(eq(studentPromotions.id, input.promotionId))
    .limit(1)

  if (!promotion) {
    return { ok: false, error: "This year-end record could not be found." }
  }
  if (promotion.decision === "graduate" || promotion.status === "graduated") {
    return {
      ok: false,
      error: "Graduated students are not placed in a section.",
    }
  }
  if (promotion.status === "placed") {
    return { ok: false, error: "This student is already placed." }
  }
  if (promotion.status !== "choice_approved") {
    return {
      ok: false,
      error: "Approve the progression choices before assigning a section.",
    }
  }
  if (promotion.studentStatus !== "active") {
    return {
      ok: false,
      error: "Only active students can be placed in a section.",
    }
  }
  if (
    !promotion.targetAcademicYearClassId ||
    promotion.targetAcademicYearId === null
  ) {
    return { ok: false, error: "The target class offering is not configured." }
  }

  const [section] = await db
    .select({
      id: sections.id,
      name: sections.name,
      seatLimit: sections.seatLimit,
      academicYearClassId: sections.academicYearClassId,
    })
    .from(sections)
    .where(
      and(
        eq(sections.id, input.sectionId),
        eq(sections.academicYearClassId, promotion.targetAcademicYearClassId)
      )
    )
    .limit(1)

  if (!section) {
    return {
      ok: false,
      error: "Choose a section in the student's target class and year.",
    }
  }

  const [existingApplication] = await db
    .select({ id: admissionApplications.id })
    .from(admissionApplications)
    .where(
      and(
        eq(admissionApplications.userId, promotion.userId),
        eq(
          admissionApplications.academicYearClassId,
          promotion.targetAcademicYearClassId
        )
      )
    )
    .limit(1)
  if (existingApplication) {
    return {
      ok: false,
      error: `${promotion.studentName} already has an application or enrollment in the target class and year.`,
    }
  }

  const [occupiedRow] = await db
    .select({ total: count(enrollments.applicationId) })
    .from(enrollments)
    .where(eq(enrollments.sectionId, section.id))
  if (Number(occupiedRow?.total ?? 0) >= section.seatLimit) {
    return {
      ok: false,
      error:
        "That section is full. Choose another section or raise the seat limit.",
    }
  }

  const now = new Date().toISOString()

  const sourceApplication = alias(
    admissionApplications,
    "promotion_source_application"
  )

  const insertApplication = db
    .insert(admissionApplications)
    .select(
      db
        .select({
          id: sql<number | null>`null`.as("id"),
          userId: studentPromotions.userId,
          academicYearClassId: sql<number>`coalesce(${studentPromotions.targetAcademicYearClassId}, 0)`.as(
            "academic_year_class_id"
          ),
          streamId: studentPromotions.targetStreamId,
          dateOfBirth: sourceApplication.dateOfBirth,
          gender: sourceApplication.gender,
          guardianName: sourceApplication.guardianName,
          guardianPhone: sourceApplication.guardianPhone,
          address: sourceApplication.address,
          previousSchool: sourceApplication.previousSchool,
          photoKey: sourceApplication.photoKey,
          source: sql<"promotion">`'promotion'`.as("source"),
          status: sql<"approved">`'approved'`.as("status"),
          adminMessage: sql<string>`''`.as("admin_message"),
          reviewedBy: sql<string>`${input.adminId}`.as("reviewed_by"),
          createdAt: sql<string>`${now}`.as("created_at"),
          updatedAt: sql<string>`${now}`.as("updated_at"),
          revision: sql<number>`0`.as("revision"),
        })
        .from(studentPromotions)
        .innerJoin(
          sourceApplication,
          eq(sourceApplication.id, studentPromotions.sourceApplicationId)
        )
        .innerJoin(
          students,
          and(
            eq(students.userId, studentPromotions.userId),
            eq(students.status, "active")
          )
        )
        .where(
          and(
            eq(studentPromotions.id, promotion.id),
            inArray(studentPromotions.decision, ["promote", "repeat"]),
            eq(studentPromotions.status, "choice_approved"),
            isNotNull(studentPromotions.targetAcademicYearClassId),
            isNotNull(studentPromotions.targetAcademicYearId),
            notExists(
              db
                .select({ id: admissionApplications.id })
                .from(admissionApplications)
                .where(
                  and(
                    eq(
                      admissionApplications.userId,
                      studentPromotions.userId
                    ),
                    eq(
                      admissionApplications.academicYearClassId,
                      studentPromotions.targetAcademicYearClassId
                    )
                  )
                )
            ),
            notExists(
              db
                .select({ applicationId: enrollments.applicationId })
                .from(enrollments)
                .where(
                  and(
                    eq(enrollments.userId, studentPromotions.userId),
                    eq(
                      enrollments.academicYearClassId,
                      studentPromotions.targetAcademicYearClassId
                    )
                  )
                )
            )
          )
        )
    )
    .returning({ id: admissionApplications.id })

  const insertEnrollment = db
    .insert(enrollments)
    .select(
      sql`
        select
          a.id,
          p.user_id,
          p.target_academic_year_class_id,
          s.id,
          p.target_stream_id,
          printf('%03d', coalesce((
            select max(cast(e.roll_number as integer))
            from ${enrollments} e
            where e.section_id = s.id
          ), 0) + 1),
          ${now}
        from ${studentPromotions} p
        join ${admissionApplications} a
          on a.user_id = p.user_id
         and a.academic_year_class_id = p.target_academic_year_class_id
         and a.source = 'promotion'
         and a.status = 'approved'
        join ${sections} s
          on s.id = ${section.id}
         and s.academic_year_class_id = p.target_academic_year_class_id
        join ${students} st
          on st.user_id = p.user_id
         and st.status = 'active'
        where p.id = ${promotion.id}
          and p.status = 'choice_approved'
          and not exists (
            select 1 from ${enrollments} e
            where e.application_id = a.id
          )
          and (
            select count(*) from ${enrollments} e
            where e.section_id = s.id
          ) < s.seat_limit
      `
    )
    .returning({
      applicationId: enrollments.applicationId,
      rollNumber: enrollments.rollNumber,
    })

  const insertEnrollmentSubjects = db.insert(enrollmentSubjects).select(
    sql`
        select
          e.application_id,
          p.target_academic_year_class_id,
          ps.subject_id
        from ${studentPromotions} p
        join ${enrollments} e
          on e.user_id = p.user_id
         and e.academic_year_class_id = p.target_academic_year_class_id
        join ${admissionApplications} a
          on a.id = e.application_id
         and a.source = 'promotion'
        join ${studentPromotionSubjects} ps
          on ps.promotion_id = p.id
        where p.id = ${promotion.id}
          and p.status = 'choice_approved'
      `
  )

  const updatePromotion = db
    .update(studentPromotions)
    .set({
      status: "placed",
      targetSectionId: section.id,
      targetApplicationId: sql`(
        select a.id
        from ${admissionApplications} a
        where a.user_id = ${studentPromotions.userId}
          and a.academic_year_class_id = ${studentPromotions.targetAcademicYearClassId}
          and a.source = 'promotion'
      )`,
      placedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(studentPromotions.id, promotion.id),
        eq(studentPromotions.status, "choice_approved"),
        sql`exists (
          select 1 from ${enrollments} e
          join ${admissionApplications} a
            on a.id = e.application_id
           and a.source = 'promotion'
          where e.user_id = ${studentPromotions.userId}
            and e.academic_year_class_id = ${studentPromotions.targetAcademicYearClassId}
        )`
      )
    )
    .returning({ id: studentPromotions.id })

  try {
    const [, insertedEnrollments, , updatedPromotions] = await db.batch([
      insertApplication,
      insertEnrollment,
      insertEnrollmentSubjects,
      updatePromotion,
    ])
    const placed = insertedEnrollments[0]
    if (!placed || updatedPromotions.length === 0) {
      const [current] = await db
        .select({ status: studentPromotions.status })
        .from(studentPromotions)
        .where(eq(studentPromotions.id, promotion.id))
        .limit(1)
      if (current?.status === "placed") {
        return { ok: false, error: "This student is already placed." }
      }
      const [currentSeats] = await db
        .select({ total: count(enrollments.applicationId) })
        .from(enrollments)
        .where(eq(enrollments.sectionId, section.id))
      if (Number(currentSeats?.total ?? 0) >= section.seatLimit) {
        return {
          ok: false,
          error:
            "The section filled before placement completed. Choose another section.",
        }
      }
      return {
        ok: false,
        error:
          "Placement could not be completed because the record changed. Refresh and try again.",
      }
    }

    return {
      ok: true,
      rollNumber: placed.rollNumber,
      message: `Placed ${promotion.studentName} in Section ${section.name} with roll number ${placed.rollNumber}.`,
    }
  } catch (error) {
    const message =
      error instanceof Error && /constraint/i.test(error.message)
        ? "Placement conflicted with an existing student record, roll number or section seat limit. Refresh and try again."
        : error instanceof Error
          ? error.message
          : "Placement failed."
    return { ok: false, error: message }
  }
}

async function loadPromotionInfoForUser(userId: string): Promise<
  Array<
    YearEndPromotionInfo & {
      sourceYearLabel: string
      sourceClassName: string
      createdAt: string
      updatedAt: string
    }
  >
> {
  const db = getDb()
  const sourceYearsAlias = alias(academicYears, "student_source_year")
  const targetYearsAlias = alias(academicYears, "student_target_year")
  const sourceOfferingsAlias = alias(
    academicYearClasses,
    "student_source_offering"
  )
  const targetOfferingsAlias = alias(
    academicYearClasses,
    "student_target_offering"
  )
  const sourceClassesAlias = alias(classes, "student_source_class")
  const targetClassesAlias = alias(classes, "student_target_class")
  const targetStreamsAlias = alias(streams, "student_target_stream")
  const targetSectionsAlias = alias(sections, "student_target_section")

  const rows = await db
    .select({
      id: studentPromotions.id,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetAcademicYearId: studentPromotions.targetAcademicYearId,
      targetYearLabel: targetYearsAlias.label,
      targetAcademicYearClassId: studentPromotions.targetAcademicYearClassId,
      targetClassName: targetClassesAlias.name,
      targetStreamId: studentPromotions.targetStreamId,
      targetStreamName: targetStreamsAlias.name,
      targetSectionId: studentPromotions.targetSectionId,
      targetSectionName: targetSectionsAlias.name,
      targetRollNumber: enrollments.rollNumber,
      placedAt: studentPromotions.placedAt,
      sourceYearLabel: sourceYearsAlias.label,
      sourceClassName: sourceClassesAlias.name,
      createdAt: studentPromotions.createdAt,
      updatedAt: studentPromotions.updatedAt,
    })
    .from(studentPromotions)
    .innerJoin(
      sourceYearsAlias,
      eq(studentPromotions.sourceAcademicYearId, sourceYearsAlias.id)
    )
    .innerJoin(
      sourceOfferingsAlias,
      eq(studentPromotions.sourceAcademicYearClassId, sourceOfferingsAlias.id)
    )
    .innerJoin(
      sourceClassesAlias,
      eq(sourceOfferingsAlias.classId, sourceClassesAlias.id)
    )
    .leftJoin(
      targetYearsAlias,
      eq(studentPromotions.targetAcademicYearId, targetYearsAlias.id)
    )
    .leftJoin(
      targetOfferingsAlias,
      eq(studentPromotions.targetAcademicYearClassId, targetOfferingsAlias.id)
    )
    .leftJoin(
      targetClassesAlias,
      eq(targetOfferingsAlias.classId, targetClassesAlias.id)
    )
    .leftJoin(
      targetStreamsAlias,
      eq(studentPromotions.targetStreamId, targetStreamsAlias.id)
    )
    .leftJoin(
      targetSectionsAlias,
      eq(studentPromotions.targetSectionId, targetSectionsAlias.id)
    )
    .leftJoin(
      enrollments,
      eq(enrollments.applicationId, studentPromotions.targetApplicationId)
    )
    .where(eq(studentPromotions.userId, userId))
    .orderBy(desc(studentPromotions.createdAt), desc(studentPromotions.id))
    .limit(listLimit)

  if (rows.length === 0) return []

  const promotionIds = rows.map((row) => row.id)
  const [promotionSubjectRows, catalogs, sectionsByOffering] =
    await Promise.all([
      Promise.all(
        chunkValues(promotionIds).map((ids) =>
          db
            .select({
              promotionId: studentPromotionSubjects.promotionId,
              id: subjects.id,
              code: subjects.code,
              name: subjects.name,
              category: subjects.category,
              streamId: subjects.streamId,
            })
            .from(studentPromotionSubjects)
            .innerJoin(
              subjects,
              eq(studentPromotionSubjects.subjectId, subjects.id)
            )
            .where(inArray(studentPromotionSubjects.promotionId, ids))
            .orderBy(asc(subjects.name))
            .limit(listLimit * 4)
        )
      ).then((rows) => rows.flat().slice(0, listLimit * 4)),
      loadCatalogs(rows.map((row) => row.targetAcademicYearClassId)),
      loadSectionsByOffering(rows.map((row) => row.targetAcademicYearClassId)),
    ])

  const choicesByPromotion = new Map<number, PromotionChoiceSubject[]>()
  for (const subject of promotionSubjectRows) {
    const list = choicesByPromotion.get(subject.promotionId) ?? []
    list.push({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      category: subject.category,
      streamId: subject.streamId,
    })
    choicesByPromotion.set(subject.promotionId, list)
  }

  return rows.map((row) => ({
    ...buildPromotionInfo({
      promotion: {
        id: row.id,
        decision: row.decision,
        status: row.status,
        targetAcademicYearId: row.targetAcademicYearId,
        targetYearLabel: row.targetYearLabel,
        targetAcademicYearClassId: row.targetAcademicYearClassId,
        targetClassName: row.targetClassName,
        targetStreamId: row.targetStreamId,
        targetStreamName: row.targetStreamName,
        targetSectionId: row.targetSectionId,
        targetSectionName: row.targetSectionName,
        targetRollNumber: row.targetRollNumber,
        placedAt: row.placedAt,
      },
      choiceSubjects: choicesByPromotion.get(row.id) ?? [],
      catalog: row.targetAcademicYearClassId
        ? catalogs.get(row.targetAcademicYearClassId)
        : undefined,
      sections: row.targetAcademicYearClassId
        ? (sectionsByOffering.get(row.targetAcademicYearClassId) ?? [])
        : [],
    }),
    sourceYearLabel: row.sourceYearLabel,
    sourceClassName: row.sourceClassName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }))
}

export async function getStudentProgressionData(
  userId: string
): Promise<StudentProgressionData> {
  const db = getDb()
  const [studentRow] = await db
    .select({
      status: students.status,
      statusChangedAt: students.statusChangedAt,
    })
    .from(students)
    .where(eq(students.userId, userId))
    .limit(1)

  const [promotions, history] = await Promise.all([
    loadPromotionInfoForUser(userId),
    getStudentAcademicHistory(userId),
  ])

  return {
    status: studentRow?.status ?? "active",
    statusChangedAt: studentRow?.statusChangedAt ?? null,
    promotions,
    history,
  }
}

export async function getPendingProgressionForStudent(userId: string) {
  const db = getDb()
  const [row] = await db
    .select({
      id: studentPromotions.id,
      decision: studentPromotions.decision,
      status: studentPromotions.status,
      targetYearLabel: academicYears.label,
      targetClassName: classes.name,
    })
    .from(studentPromotions)
    .innerJoin(
      academicYears,
      eq(studentPromotions.targetAcademicYearId, academicYears.id)
    )
    .innerJoin(
      academicYearClasses,
      eq(studentPromotions.targetAcademicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .where(
      and(
        eq(studentPromotions.userId, userId),
        inArray(studentPromotions.status, [
          "awaiting_choice",
          "choice_submitted",
        ])
      )
    )
    .orderBy(desc(studentPromotions.createdAt))
    .limit(1)

  return row ?? null
}
