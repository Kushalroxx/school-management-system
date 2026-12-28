import {
  and,
  asc,
  desc,
  eq,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  admissionApplications,
  admissionPhotoUploads,
  attendanceRecords,
  classes,
  enrollments,
  enrollmentSubjects,
  exams,
  feeDueItems,
  feeDues,
  feePayments,
  feeReceipts,
  sections,
  streams,
  studentPromotions,
  studentResults,
  studentResultSubjects,
  students,
  subjects,
  users,
} from "@/lib/db/schema"
import type { StudentStatus } from "./format"

export async function getStudentLifecycleBannerData(userId: string) {
  const db = getDb()
  const [row] = await db
    .select({
      status: students.status,
      statusChangedAt: students.statusChangedAt,
      balancePaise: sql<number>`coalesce(sum(case when ${feeDues.totalPaise} > ${feeDues.paidPaise} then ${feeDues.totalPaise} - ${feeDues.paidPaise} else 0 end), 0)`,
    })
    .from(students)
    .leftJoin(feeDues, eq(feeDues.userId, students.userId))
    .where(eq(students.userId, userId))
    .groupBy(students.userId)
    .limit(1)

  return row
    ? {
        ...row,
        balancePaise: Number(row.balancePaise ?? 0),
      }
    : null
}

export type StudentDirectoryFilters = {
  q: string
  status: "all" | StudentStatus
  yearId: number | null
  classId: number | null
  section: string
  stream: string // "" = all, "__none__" = no stream, or stream name
  subject: string // subject code
  dues: "all" | "unpaid" | "cleared"
  sort: "name" | "balance_desc" | "status_date" | "student_number"
  page: number
}

export type StudentDirectoryFilterOptions = {
  years: { id: number; label: string; isActive: boolean }[]
  classes: { id: number; name: string }[]
  sections: string[]
  streams: string[]
  subjects: { code: string; name: string }[]
}

export type StudentDirectorySummary = {
  total: number
  active: number
  graduated: number
  left: number
  studentsWithDues: number
  totalBalancePaise: number
}

export type StudentEnrollmentBadge = {
  applicationId: number
  academicYearLabel: string
  isActiveYear: boolean
  className: string
  sectionName: string
  streamName: string | null
  rollNumber: string
  subjects: { code: string; name: string }[]
}

export type StudentDirectoryRow = {
  userId: string
  name: string
  email: string
  studentNumber: string
  status: StudentStatus
  statusChangedAt: string | null
  exitReason: string | null
  photoUrl: string | null
  unpaidBalancePaise: number
  totalBilledPaise: number
  receiptCount: number
  history: StudentEnrollmentBadge[]
}

export type StudentUnpaidDueSummary = {
  feeDueId: number
  academicYearLabel: string
  className: string
  sectionName: string | null
  semester: number
  totalPaise: number
  paidPaise: number
  balancePaise: number
  status: "unpaid" | "partly_paid" | "paid"
}

export type StudentArchiveSubject = {
  subjectId: number
  code: string
  name: string
  category: "language" | "compulsory" | "elective" | "additional"
}

export type StudentArchiveResult = {
  examId: number
  semester: number
  totalScore: number
  totalMaxMarks: number
  percentage: number
  grade: string
  passed: boolean
  subjects: {
    subjectId: number
    code: string
    name: string
    score: number | null
    maxMarks: number
    isAbsent: boolean
    percentage: number
    grade: string
    passed: boolean
  }[]
}

export type StudentYearlyHistoryEntry = {
  applicationId: number
  academicYearId: number
  academicYearLabel: string
  isActiveYear: boolean
  className: string
  sectionName: string
  streamName: string | null
  rollNumber: string
  source: "admission" | "promotion"
  enrolledAt: string
  subjects: StudentArchiveSubject[]
  attendance: {
    present: number
    absent: number
    total: number
    percentage: number
  }
  results: StudentArchiveResult[]
  dues: {
    feeDueId: number
    semester: number
    totalPaise: number
    paidPaise: number
    balancePaise: number
    status: "unpaid" | "partly_paid" | "paid"
  }[]
}

export type StudentArchiveReceipt = {
  id: number
  receiptNumber: string
  academicYearLabel: string
  className: string
  sectionName: string
  semester: number
  amountPaise: number
  balancePaise: number
  issuedAt: string
  studentNameSnapshot: string
  studentNumberSnapshot: string
}

export type StudentArchiveDue = {
  id: number
  applicationId: number
  academicYearLabel: string
  className: string
  sectionName: string | null
  semester: number
  totalPaise: number
  paidPaise: number
  balancePaise: number
  status: "unpaid" | "partly_paid" | "paid"
  items: { id: number; description: string; amountPaise: number }[]
}

export type StudentArchiveDetail = {
  profile: {
    userId: string
    name: string
    email: string
    studentNumber: string
    status: StudentStatus
    statusChangedAt: string | null
    exitReason: string | null
    createdAt: string
    photoUrl: string | null
    guardianName: string | null
    guardianPhone: string | null
    dateOfBirth: string | null
    address: string | null
  }
  feeSummary: {
    totalBilledPaise: number
    totalPaidPaise: number
    totalBalancePaise: number
    dueCount: number
    unpaidDues: StudentUnpaidDueSummary[]
  }
  openPromotions: {
    id: number
    decision: "promote" | "repeat" | "graduate"
    status: string
    sourceYearLabel: string
  }[]
  history: StudentYearlyHistoryEntry[]
  dues: StudentArchiveDue[]
  receipts: StudentArchiveReceipt[]
}

const PAGE_SIZE = 25

function escapeLikePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, "\\$&")}%`
}

export async function getStudentDirectorySummary(): Promise<StudentDirectorySummary> {
  const db = getDb()

  const [[counts], [dueTotals]] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)`,
        active: sql<number>`coalesce(sum(case when ${students.status} = 'active' then 1 else 0 end), 0)`,
        graduated: sql<number>`coalesce(sum(case when ${students.status} = 'graduated' then 1 else 0 end), 0)`,
        left: sql<number>`coalesce(sum(case when ${students.status} = 'left' then 1 else 0 end), 0)`,
      })
      .from(students),
    db
      .select({
        studentsWithDues: sql<number>`count(distinct case when ${feeDues.totalPaise} > ${feeDues.paidPaise} then ${feeDues.userId} end)`,
        totalBalancePaise: sql<number>`coalesce(sum(case when ${feeDues.totalPaise} > ${feeDues.paidPaise} then ${feeDues.totalPaise} - ${feeDues.paidPaise} else 0 end), 0)`,
      })
      .from(feeDues),
  ])

  return {
    total: Number(counts?.total ?? 0),
    active: Number(counts?.active ?? 0),
    graduated: Number(counts?.graduated ?? 0),
    left: Number(counts?.left ?? 0),
    studentsWithDues: Number(dueTotals?.studentsWithDues ?? 0),
    totalBalancePaise: Number(dueTotals?.totalBalancePaise ?? 0),
  }
}

export async function getStudentDirectoryFilterOptions(): Promise<StudentDirectoryFilterOptions> {
  const db = getDb()

  const [yearRows, classRows, sectionRows, streamRows, subjectRows] =
    await Promise.all([
      db
        .select({
          id: academicYears.id,
          label: academicYears.label,
          isActive: academicYears.isActive,
        })
        .from(academicYears)
        .orderBy(desc(academicYears.startDate), desc(academicYears.id)),
      db
        .select({
          id: classes.id,
          name: classes.name,
        })
        .from(classes)
        .orderBy(asc(classes.sortOrder), asc(classes.name)),
      db
        .selectDistinct({ name: sections.name })
        .from(sections)
        .orderBy(asc(sections.name)),
      db
        .selectDistinct({ name: streams.name })
        .from(streams)
        .orderBy(asc(streams.name)),
      db
        .selectDistinct({
          code: subjects.code,
          name: subjects.name,
        })
        .from(subjects)
        .orderBy(asc(subjects.code), asc(subjects.name)),
    ])

  const uniqueSections = Array.from(
    new Set(sectionRows.map((r) => r.name.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

  const uniqueStreams = Array.from(
    new Set(streamRows.map((r) => r.name.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b))

  const subjectByCode = new Map<string, { code: string; name: string }>()
  for (const row of subjectRows) {
    const key = row.code.trim().toUpperCase()
    if (!key || subjectByCode.has(key)) continue
    subjectByCode.set(key, { code: row.code.trim(), name: row.name.trim() })
  }

  return {
    years: yearRows,
    classes: classRows,
    sections: uniqueSections,
    streams: uniqueStreams,
    subjects: Array.from(subjectByCode.values()),
  }
}

export async function getAdminStudentsDirectory(
  filters: StudentDirectoryFilters
) {
  const db = getDb()
  const safePage = Math.max(1, Math.floor(filters.page || 1))
  const conditions: SQL[] = []

  if (filters.status !== "all") {
    conditions.push(eq(students.status, filters.status))
  }

  const unpaidBalanceExpr = sql<number>`coalesce((
    select sum(case when fd.total_paise > fd.paid_paise then fd.total_paise - fd.paid_paise else 0 end)
    from fee_dues fd
    where fd.user_id = ${students.userId}
  ), 0)`

  if (filters.dues === "unpaid") {
    conditions.push(sql`${unpaidBalanceExpr} > 0`)
  } else if (filters.dues === "cleared") {
    conditions.push(sql`${unpaidBalanceExpr} = 0`)
  }

  // Combine enrollment facet filters into one EXISTS so year/section/stream/subject match the same enrollment
  const enrollmentPredicates: SQL[] = [sql`e.user_id = ${students.userId}`]
  if (filters.yearId !== null) {
    enrollmentPredicates.push(sql`ayc.academic_year_id = ${filters.yearId}`)
  }
  if (filters.classId !== null) {
    enrollmentPredicates.push(sql`ayc.class_id = ${filters.classId}`)
  }
  if (filters.section) {
    enrollmentPredicates.push(
      sql`lower(sec.name) = ${filters.section.toLowerCase()}`
    )
  }
  if (filters.stream === "__none__") {
    enrollmentPredicates.push(sql`e.stream_id is null`)
  } else if (filters.stream) {
    enrollmentPredicates.push(
      sql`lower(str.name) = ${filters.stream.toLowerCase()}`
    )
  }
  if (filters.subject) {
    enrollmentPredicates.push(
      sql`exists (
        select 1
        from enrollment_subjects es
        inner join subjects subj on subj.id = es.subject_id
        where es.application_id = e.application_id
          and lower(subj.code) = ${filters.subject.toLowerCase()}
      )`
    )
  }

  if (enrollmentPredicates.length > 1) {
    conditions.push(
      sql`exists (
        select 1
        from enrollments e
        inner join academic_year_classes ayc on ayc.id = e.academic_year_class_id
        inner join sections sec on sec.id = e.section_id
        left join streams str on str.id = e.stream_id
        where ${sql.join(enrollmentPredicates, sql` and `)}
      )`
    )
  }

  const trimmedQuery = filters.q.trim()
  if (trimmedQuery) {
    const pattern = escapeLikePattern(trimmedQuery.toLowerCase())
    const searchClause = or(
      sql`lower(${users.name}) LIKE ${pattern} ESCAPE '\\'`,
      sql`lower(${users.email}) LIKE ${pattern} ESCAPE '\\'`,
      sql`lower(${students.studentNumber}) LIKE ${pattern} ESCAPE '\\'`,
      sql`lower(coalesce(${students.exitReason}, '')) LIKE ${pattern} ESCAPE '\\'`,
      sql`exists (
        select 1
        from fee_receipts fr
        inner join fee_payments fp on fp.id = fr.payment_id
        inner join fee_dues fd on fd.id = fp.fee_due_id
        where fd.user_id = ${students.userId}
          and (
            lower(fr.receipt_number) LIKE ${pattern} ESCAPE '\\'
            or lower(fr.student_name) LIKE ${pattern} ESCAPE '\\'
            or lower(fr.student_number) LIKE ${pattern} ESCAPE '\\'
            or lower(fr.class_name) LIKE ${pattern} ESCAPE '\\'
            or lower(fr.section_name) LIKE ${pattern} ESCAPE '\\'
          )
      )`,
      sql`exists (
        select 1
        from enrollments e
        inner join academic_year_classes ayc on ayc.id = e.academic_year_class_id
        inner join academic_years ay on ay.id = ayc.academic_year_id
        inner join classes c on c.id = ayc.class_id
        inner join sections sec on sec.id = e.section_id
        left join streams str on str.id = e.stream_id
        where e.user_id = ${students.userId}
          and (
            lower(e.roll_number) LIKE ${pattern} ESCAPE '\\'
            or lower(ay.label) LIKE ${pattern} ESCAPE '\\'
            or lower(c.name) LIKE ${pattern} ESCAPE '\\'
            or lower(sec.name) LIKE ${pattern} ESCAPE '\\'
            or lower(coalesce(str.name, '')) LIKE ${pattern} ESCAPE '\\'
            or exists (
              select 1
              from enrollment_subjects es
              inner join subjects subj on subj.id = es.subject_id
              where es.application_id = e.application_id
                and (
                  lower(subj.code) LIKE ${pattern} ESCAPE '\\'
                  or lower(subj.name) LIKE ${pattern} ESCAPE '\\'
                )
            )
          )
      )`
    )
    if (searchClause) conditions.push(searchClause)
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [{ totalMatches }] = await db
    .select({ totalMatches: sql<number>`count(*)` })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(whereClause)

  const total = Number(totalMatches ?? 0)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(safePage, totalPages)
  const offset = (currentPage - 1) * PAGE_SIZE

  const orderByClause = (() => {
    switch (filters.sort) {
      case "balance_desc":
        return [desc(unpaidBalanceExpr), asc(users.name)]
      case "status_date":
        return [
          sql`${students.statusChangedAt} is null`,
          desc(students.statusChangedAt),
          asc(users.name),
        ]
      case "student_number":
        return [asc(students.studentNumber)]
      default:
        return [asc(users.name), asc(students.studentNumber)]
    }
  })()

  const baseRows = await db
    .select({
      userId: students.userId,
      name: users.name,
      email: users.email,
      studentNumber: students.studentNumber,
      status: students.status,
      statusChangedAt: students.statusChangedAt,
      exitReason: students.exitReason,
      unpaidBalancePaise: unpaidBalanceExpr,
    })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(whereClause)
    .orderBy(...orderByClause)
    .limit(PAGE_SIZE)
    .offset(offset)

  if (baseRows.length === 0) {
    return {
      rows: [] as StudentDirectoryRow[],
      total,
      page: currentPage,
      pageSize: PAGE_SIZE,
      totalPages,
    }
  }

  const userIds = baseRows.map((r) => r.userId) // <= 25 bound params

  const [
    enrollmentRows,
    subjectRows,
    feeRows,
    receiptCountRows,
    photoRows,
  ] = await Promise.all([
    db
      .select({
        userId: enrollments.userId,
        applicationId: enrollments.applicationId,
        academicYearLabel: academicYears.label,
        isActiveYear: academicYears.isActive,
        yearStartDate: academicYears.startDate,
        className: classes.name,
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
      .where(inArray(enrollments.userId, userIds))
      .orderBy(desc(academicYears.startDate), desc(enrollments.applicationId)),
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        code: subjects.code,
        name: subjects.name,
      })
      .from(enrollmentSubjects)
      .innerJoin(
        enrollments,
        eq(enrollmentSubjects.applicationId, enrollments.applicationId)
      )
      .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
      .where(inArray(enrollments.userId, userIds))
      .orderBy(asc(subjects.code)),
    db
      .select({
        userId: feeDues.userId,
        totalBilledPaise: sql<number>`coalesce(sum(${feeDues.totalPaise}), 0)`,
      })
      .from(feeDues)
      .where(inArray(feeDues.userId, userIds))
      .groupBy(feeDues.userId),
    db
      .select({
        userId: feeDues.userId,
        receiptCount: sql<number>`count(${feeReceipts.id})`,
      })
      .from(feeReceipts)
      .innerJoin(feePayments, eq(feeReceipts.paymentId, feePayments.id))
      .innerJoin(feeDues, eq(feePayments.feeDueId, feeDues.id))
      .where(inArray(feeDues.userId, userIds))
      .groupBy(feeDues.userId),
    db
      .select({
        userId: admissionApplications.userId,
        photoUrl: admissionPhotoUploads.url,
        createdAt: admissionApplications.createdAt,
      })
      .from(admissionApplications)
      .innerJoin(
        admissionPhotoUploads,
        eq(admissionApplications.photoKey, admissionPhotoUploads.fileKey)
      )
      .where(inArray(admissionApplications.userId, userIds))
      .orderBy(desc(admissionApplications.createdAt)),
  ])

  const subjectsByApp = new Map<number, { code: string; name: string }[]>()
  for (const row of subjectRows) {
    const bucket = subjectsByApp.get(row.applicationId) ?? []
    bucket.push({ code: row.code, name: row.name })
    subjectsByApp.set(row.applicationId, bucket)
  }

  const historyByUser = new Map<string, StudentEnrollmentBadge[]>()
  for (const row of enrollmentRows) {
    const bucket = historyByUser.get(row.userId) ?? []
    bucket.push({
      applicationId: row.applicationId,
      academicYearLabel: row.academicYearLabel,
      isActiveYear: row.isActiveYear,
      className: row.className,
      sectionName: row.sectionName,
      streamName: row.streamName,
      rollNumber: row.rollNumber,
      subjects: subjectsByApp.get(row.applicationId) ?? [],
    })
    historyByUser.set(row.userId, bucket)
  }

  const billedByUser = new Map(
    feeRows.map((r) => [r.userId, Number(r.totalBilledPaise ?? 0)] as const)
  )
  const receiptsByUser = new Map(
    receiptCountRows.map((r) => [r.userId, Number(r.receiptCount ?? 0)] as const)
  )
  const photoByUser = new Map<string, string>()
  for (const row of photoRows) {
    if (!photoByUser.has(row.userId)) {
      photoByUser.set(row.userId, row.photoUrl)
    }
  }

  const rows: StudentDirectoryRow[] = baseRows.map((row) => ({
    ...row,
    unpaidBalancePaise: Number(row.unpaidBalancePaise ?? 0),
    totalBilledPaise: billedByUser.get(row.userId) ?? 0,
    receiptCount: receiptsByUser.get(row.userId) ?? 0,
    photoUrl: photoByUser.get(row.userId) ?? null,
    history: historyByUser.get(row.userId) ?? [],
  }))

  return {
    rows,
    total,
    page: currentPage,
    pageSize: PAGE_SIZE,
    totalPages,
  }
}

export async function getStudentArchiveDetail(
  userId: string
): Promise<StudentArchiveDetail | null> {
  const db = getDb()

  const [base] = await db
    .select({
      userId: students.userId,
      name: users.name,
      email: users.email,
      studentNumber: students.studentNumber,
      status: students.status,
      statusChangedAt: students.statusChangedAt,
      exitReason: students.exitReason,
      createdAt: students.createdAt,
    })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(eq(students.userId, userId))
    .limit(1)

  if (!base) return null

  const [
    applicationRows,
    enrollmentRows,
    subjectRows,
    attendanceRows,
    resultRows,
    resultSubjectRows,
    dueRows,
    dueItemRows,
    receiptRows,
    promotionRows,
  ] = await Promise.all([
    db
      .select({
        guardianName: admissionApplications.guardianName,
        guardianPhone: admissionApplications.guardianPhone,
        dateOfBirth: admissionApplications.dateOfBirth,
        address: admissionApplications.address,
        photoUrl: admissionPhotoUploads.url,
        createdAt: admissionApplications.createdAt,
      })
      .from(admissionApplications)
      .leftJoin(
        admissionPhotoUploads,
        eq(admissionApplications.photoKey, admissionPhotoUploads.fileKey)
      )
      .where(eq(admissionApplications.userId, userId))
      .orderBy(desc(admissionApplications.createdAt)),
    db
      .select({
        applicationId: enrollments.applicationId,
        academicYearId: academicYears.id,
        academicYearLabel: academicYears.label,
        isActiveYear: academicYears.isActive,
        className: classes.name,
        sectionName: sections.name,
        streamName: streams.name,
        rollNumber: enrollments.rollNumber,
        source: admissionApplications.source,
        enrolledAt: enrollments.createdAt,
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
      .innerJoin(
        admissionApplications,
        eq(enrollments.applicationId, admissionApplications.id)
      )
      .where(eq(enrollments.userId, userId))
      .orderBy(desc(academicYears.startDate), desc(enrollments.applicationId)),
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        subjectId: subjects.id,
        code: subjects.code,
        name: subjects.name,
        category: subjects.category,
      })
      .from(enrollmentSubjects)
      .innerJoin(
        enrollments,
        eq(enrollmentSubjects.applicationId, enrollments.applicationId)
      )
      .innerJoin(subjects, eq(enrollmentSubjects.subjectId, subjects.id))
      .where(eq(enrollments.userId, userId))
      .orderBy(asc(subjects.category), asc(subjects.code)),
    db
      .select({
        applicationId: attendanceRecords.applicationId,
        status: attendanceRecords.status,
      })
      .from(attendanceRecords)
      .innerJoin(
        enrollments,
        eq(attendanceRecords.applicationId, enrollments.applicationId)
      )
      .where(eq(enrollments.userId, userId)),
    db
      .select({
        applicationId: studentResults.applicationId,
        examId: studentResults.examId,
        semester: exams.semester,
        totalScore: studentResults.totalScore,
        totalMaxMarks: studentResults.totalMaxMarks,
        percentage: studentResults.percentage,
        grade: studentResults.grade,
        passed: studentResults.passed,
      })
      .from(studentResults)
      .innerJoin(exams, eq(studentResults.examId, exams.id))
      .innerJoin(
        enrollments,
        eq(studentResults.applicationId, enrollments.applicationId)
      )
      .where(eq(enrollments.userId, userId))
      .orderBy(asc(exams.semester)),
    db
      .select({
        applicationId: studentResultSubjects.applicationId,
        examId: studentResultSubjects.examId,
        subjectId: subjects.id,
        code: subjects.code,
        name: subjects.name,
        score: studentResultSubjects.score,
        maxMarks: studentResultSubjects.maxMarks,
        isAbsent: studentResultSubjects.isAbsent,
        percentage: studentResultSubjects.percentage,
        grade: studentResultSubjects.grade,
        passed: studentResultSubjects.passed,
      })
      .from(studentResultSubjects)
      .innerJoin(subjects, eq(studentResultSubjects.subjectId, subjects.id))
      .innerJoin(
        enrollments,
        eq(studentResultSubjects.applicationId, enrollments.applicationId)
      )
      .where(eq(enrollments.userId, userId))
      .orderBy(asc(subjects.code)),
    db
      .select({
        id: feeDues.id,
        applicationId: feeDues.applicationId,
        academicYearLabel: academicYears.label,
        className: classes.name,
        sectionName: sections.name,
        semester: feeDues.semester,
        totalPaise: feeDues.totalPaise,
        paidPaise: feeDues.paidPaise,
        status: feeDues.status,
      })
      .from(feeDues)
      .innerJoin(
        academicYearClasses,
        eq(feeDues.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .leftJoin(enrollments, eq(feeDues.applicationId, enrollments.applicationId))
      .leftJoin(sections, eq(enrollments.sectionId, sections.id))
      .where(eq(feeDues.userId, userId))
      .orderBy(desc(academicYears.startDate), asc(feeDues.semester)),
    db
      .select({
        feeDueId: feeDueItems.feeDueId,
        id: feeDueItems.id,
        description: feeDueItems.description,
        amountPaise: feeDueItems.amountPaise,
      })
      .from(feeDueItems)
      .innerJoin(feeDues, eq(feeDueItems.feeDueId, feeDues.id))
      .where(eq(feeDues.userId, userId))
      .orderBy(asc(feeDueItems.id)),
    db
      .select({
        id: feeReceipts.id,
        receiptNumber: feeReceipts.receiptNumber,
        academicYearLabel: academicYears.label,
        className: feeReceipts.className,
        sectionName: feeReceipts.sectionName,
        semester: feeReceipts.semester,
        amountPaise: feeReceipts.amountPaise,
        balancePaise: feeReceipts.balancePaise,
        issuedAt: feeReceipts.issuedAt,
        studentNameSnapshot: feeReceipts.studentName,
        studentNumberSnapshot: feeReceipts.studentNumber,
      })
      .from(feeReceipts)
      .innerJoin(feePayments, eq(feeReceipts.paymentId, feePayments.id))
      .innerJoin(feeDues, eq(feePayments.feeDueId, feeDues.id))
      .innerJoin(
        academicYearClasses,
        eq(feeDues.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(
        academicYears,
        eq(academicYearClasses.academicYearId, academicYears.id)
      )
      .where(eq(feeDues.userId, userId))
      .orderBy(desc(feeReceipts.issuedAt), desc(feeReceipts.id)),
    db
      .select({
        id: studentPromotions.id,
        decision: studentPromotions.decision,
        status: studentPromotions.status,
        sourceYearLabel: academicYears.label,
      })
      .from(studentPromotions)
      .innerJoin(
        academicYears,
        eq(studentPromotions.sourceAcademicYearId, academicYears.id)
      )
      .where(eq(studentPromotions.userId, userId))
      .orderBy(desc(studentPromotions.id)),
  ])

  const latestApp = applicationRows[0] ?? null
  const latestPhoto =
    applicationRows.find((a) => Boolean(a.photoUrl))?.photoUrl ?? null

  const subjectsByApp = new Map<number, StudentArchiveSubject[]>()
  for (const row of subjectRows) {
    const bucket = subjectsByApp.get(row.applicationId) ?? []
    bucket.push({
      subjectId: row.subjectId,
      code: row.code,
      name: row.name,
      category: row.category,
    })
    subjectsByApp.set(row.applicationId, bucket)
  }

  const attendanceByApp = new Map<number, { present: number; absent: number }>()
  for (const row of attendanceRows) {
    const stat = attendanceByApp.get(row.applicationId) ?? {
      present: 0,
      absent: 0,
    }
    if (row.status === "present") stat.present += 1
    else stat.absent += 1
    attendanceByApp.set(row.applicationId, stat)
  }

  const resultSubjectsByKey = new Map<string, StudentArchiveResult["subjects"]>()
  for (const row of resultSubjectRows) {
    const key = `${row.applicationId}:${row.examId}`
    const bucket = resultSubjectsByKey.get(key) ?? []
    bucket.push({
      subjectId: row.subjectId,
      code: row.code,
      name: row.name,
      score: row.score,
      maxMarks: row.maxMarks,
      isAbsent: row.isAbsent,
      percentage: row.percentage,
      grade: row.grade,
      passed: row.passed,
    })
    resultSubjectsByKey.set(key, bucket)
  }

  const resultsByApp = new Map<number, StudentArchiveResult[]>()
  for (const row of resultRows) {
    const key = `${row.applicationId}:${row.examId}`
    const bucket = resultsByApp.get(row.applicationId) ?? []
    bucket.push({
      examId: row.examId,
      semester: row.semester,
      totalScore: row.totalScore,
      totalMaxMarks: row.totalMaxMarks,
      percentage: row.percentage,
      grade: row.grade,
      passed: row.passed,
      subjects: resultSubjectsByKey.get(key) ?? [],
    })
    resultsByApp.set(row.applicationId, bucket)
  }

  const itemsByDue = new Map<
    number,
    { id: number; description: string; amountPaise: number }[]
  >()
  for (const item of dueItemRows) {
    const bucket = itemsByDue.get(item.feeDueId) ?? []
    bucket.push({
      id: item.id,
      description: item.description,
      amountPaise: item.amountPaise,
    })
    itemsByDue.set(item.feeDueId, bucket)
  }

  const dues: StudentArchiveDue[] = dueRows.map((d) => ({
    id: d.id,
    applicationId: d.applicationId,
    academicYearLabel: d.academicYearLabel,
    className: d.className,
    sectionName: d.sectionName ?? null,
    semester: d.semester,
    totalPaise: d.totalPaise,
    paidPaise: d.paidPaise,
    balancePaise: Math.max(0, d.totalPaise - d.paidPaise),
    status: d.status,
    items: itemsByDue.get(d.id) ?? [],
  }))

  const duesByApp = new Map<
    number,
    StudentYearlyHistoryEntry["dues"]
  >()
  let totalBilledPaise = 0
  let totalPaidPaise = 0
  let totalBalancePaise = 0
  const unpaidDues: StudentUnpaidDueSummary[] = []

  for (const due of dues) {
    totalBilledPaise += due.totalPaise
    totalPaidPaise += due.paidPaise
    totalBalancePaise += due.balancePaise

    const bucket = duesByApp.get(due.applicationId) ?? []
    bucket.push({
      feeDueId: due.id,
      semester: due.semester,
      totalPaise: due.totalPaise,
      paidPaise: due.paidPaise,
      balancePaise: due.balancePaise,
      status: due.status,
    })
    duesByApp.set(due.applicationId, bucket)

    if (due.balancePaise > 0) {
      unpaidDues.push({
        feeDueId: due.id,
        academicYearLabel: due.academicYearLabel,
        className: due.className,
        sectionName: due.sectionName,
        semester: due.semester,
        totalPaise: due.totalPaise,
        paidPaise: due.paidPaise,
        balancePaise: due.balancePaise,
        status: due.status,
      })
    }
  }

  const history: StudentYearlyHistoryEntry[] = enrollmentRows.map((enr) => {
    const att = attendanceByApp.get(enr.applicationId) ?? {
      present: 0,
      absent: 0,
    }
    const attTotal = att.present + att.absent
    return {
      applicationId: enr.applicationId,
      academicYearId: enr.academicYearId,
      academicYearLabel: enr.academicYearLabel,
      isActiveYear: enr.isActiveYear,
      className: enr.className,
      sectionName: enr.sectionName,
      streamName: enr.streamName,
      rollNumber: enr.rollNumber,
      source: enr.source,
      enrolledAt: enr.enrolledAt,
      subjects: subjectsByApp.get(enr.applicationId) ?? [],
      attendance: {
        present: att.present,
        absent: att.absent,
        total: attTotal,
        percentage:
          attTotal > 0 ? Math.round((att.present / attTotal) * 100) : 0,
      },
      results: resultsByApp.get(enr.applicationId) ?? [],
      dues: duesByApp.get(enr.applicationId) ?? [],
    }
  })

  const openPromotions = promotionRows.filter(
    (p) => p.status !== "placed" && p.status !== "graduated"
  )

  return {
    profile: {
      ...base,
      photoUrl: latestPhoto,
      guardianName: latestApp?.guardianName ?? null,
      guardianPhone: latestApp?.guardianPhone ?? null,
      dateOfBirth: latestApp?.dateOfBirth ?? null,
      address: latestApp?.address ?? null,
    },
    feeSummary: {
      totalBilledPaise,
      totalPaidPaise,
      totalBalancePaise,
      dueCount: dues.length,
      unpaidDues,
    },
    openPromotions,
    history,
    dues,
    receipts: receiptRows,
  }
}