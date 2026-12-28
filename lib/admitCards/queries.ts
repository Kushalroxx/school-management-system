import { and, asc, eq, inArray, ne, sql } from "drizzle-orm"
import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  admissionApplications,
  admissionPhotoUploads,
  admitCardExceptions,
  boardRules,
  classes,
  enrollments,
  enrollmentSubjects,
  exams,
  feeDues,
  papers,
  sections,
  streams,
  students,
  subjects,
  users,
} from "@/lib/db/schema"
import { formatClassLabel } from "@/lib/studentLifecycle/format"

function chunkIds(values: number[], size = 80): number[][] {
  const chunks: number[][] = []
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size))
  }
  return chunks
}

export type AdmitCardPaper = {
  paperId: number
  subjectId: number
  subjectCode: string
  subjectName: string
  category: "language" | "compulsory" | "elective" | "additional"
  examDate: string
  startTime: string
  endTime: string
  maxMarks: number
}

export type AdmitCardExceptionInfo = {
  status: "pending" | "approved" | "rejected"
  reason: string
  decisionNote: string
  reviewedAt: string | null
  updatedAt: string
}

export type AdmitCardEligibility = {
  dueExists: boolean
  totalPaise: number | null
  paidPaise: number | null
  balancePaise: number | null
  dueStatus: "missing" | "unpaid" | "partly_paid" | "paid"
  exception: AdmitCardExceptionInfo | null
  isFeeCleared: boolean
  isExceptionApproved: boolean
  isEligible: boolean
  eligibilityReason:
    | "fee_cleared"
    | "exception_approved"
    | "balance_due"
    | "fee_not_generated"
}

export type PrintableAdmitCardData = {
  cardNumber: string
  academicYearLabel: string
  boardName: string | null
  semester: number
  examId: number
  studentName: string
  studentNumber: string
  rollNumber: string
  className: string
  sectionName: string
  streamName: string | null
  guardianName: string
  dateOfBirth: string
  photoUrl: string | null
  clearanceLabel: string
  papers: AdmitCardPaper[]
}

export type StudentExamCardSummary = {
  examId: number
  semester: number
  className: string
  sectionName: string
  streamName: string | null
  academicYearLabel: string
  paperCount: number
  firstExamDate: string | null
  eligibility: AdmitCardEligibility
}

export type AdminExamOption = {
  examId: number
  academicYearClassId: number
  academicYearLabel: string
  className: string
  semester: number
  label: string
}

export type AdminSectionOption = {
  sectionId: number
  academicYearClassId: number
  name: string
}

export type AdminAdmitCardStudentRow = {
  applicationId: number
  userId: string
  studentName: string
  studentNumber: string
  rollNumber: string
  guardianPhone: string
  streamName: string | null
  paperCount: number
  eligibility: AdmitCardEligibility
  canPrint: boolean
}

type PapersByApplication = Map<number, AdmitCardPaper[]>

export function formatInr(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100)
}

function evaluateEligibility(
  due: {
    totalPaise: number
    paidPaise: number
    status: "unpaid" | "partly_paid" | "paid"
  } | null,
  exception: AdmitCardExceptionInfo | null
): AdmitCardEligibility {
  const dueExists = due !== null
  const balancePaise = due ? Math.max(0, due.totalPaise - due.paidPaise) : null
  const isFeeCleared = due !== null && balancePaise === 0
  const isExceptionApproved = exception?.status === "approved"
  const isEligible = isFeeCleared || isExceptionApproved

  const eligibilityReason: AdmitCardEligibility["eligibilityReason"] =
    isFeeCleared
      ? "fee_cleared"
      : isExceptionApproved
        ? "exception_approved"
        : dueExists
          ? "balance_due"
          : "fee_not_generated"

  return {
    dueExists,
    totalPaise: due?.totalPaise ?? null,
    paidPaise: due?.paidPaise ?? null,
    balancePaise,
    dueStatus: due?.status ?? "missing",
    exception,
    isFeeCleared,
    isExceptionApproved,
    isEligible,
    eligibilityReason,
  }
}

function buildCardNumber(
  ayLabel: string,
  semester: number,
  studentNumber: string
) {
  const yearDigits = ayLabel.replace(/[^0-9]/g, "").slice(0, 6) || "AY"
  return `ADM-${yearDigits}-S${semester}-${studentNumber}`
}

async function getActiveAcademicYear() {
  const db = getDb()
  const [year] = await db
    .select({ id: academicYears.id, label: academicYears.label })
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)
  return year ?? null
}

async function getSelectedPapersByApplication(
  examId: number,
  academicYearClassId: number,
  applicationIds: number[]
): Promise<PapersByApplication> {
  const byApp: PapersByApplication = new Map()
  if (applicationIds.length === 0) return byApp

  const db = getDb()
  const rows = (
    await Promise.all(
      chunkIds(applicationIds).map((ids) =>
        db
          .select({
            applicationId: enrollmentSubjects.applicationId,
            paperId: papers.id,
            subjectId: subjects.id,
            subjectCode: subjects.code,
            subjectName: subjects.name,
            category: subjects.category,
            examDate: papers.examDate,
            startTime: papers.startTime,
            endTime: papers.endTime,
            maxMarks: papers.maxMarks,
          })
          .from(papers)
          .innerJoin(
            enrollmentSubjects,
            and(
              eq(
                enrollmentSubjects.academicYearClassId,
                papers.academicYearClassId
              ),
              eq(enrollmentSubjects.subjectId, papers.subjectId),
              inArray(enrollmentSubjects.applicationId, ids)
            )
          )
          .innerJoin(subjects, eq(papers.subjectId, subjects.id))
          .where(
            and(
              eq(papers.examId, examId),
              eq(papers.academicYearClassId, academicYearClassId)
            )
          )
          .orderBy(
            asc(papers.examDate),
            asc(papers.startTime),
            asc(subjects.code)
          )
      )
    )
  ).flat()

  for (const row of rows) {
    const bucket = byApp.get(row.applicationId) ?? []
    bucket.push({
      paperId: row.paperId,
      subjectId: row.subjectId,
      subjectCode: row.subjectCode,
      subjectName: row.subjectName,
      category: row.category,
      examDate: row.examDate,
      startTime: row.startTime,
      endTime: row.endTime,
      maxMarks: row.maxMarks,
    })
    byApp.set(row.applicationId, bucket)
  }

  return byApp
}

export async function getStudentAdmitCardsList(userId: string) {
  const activeYear = await getActiveAcademicYear()
  if (!activeYear) {
    return {
      activeYear: null,
      enrollment: null,
      cards: [] as StudentExamCardSummary[],
    }
  }

  const db = getDb()

  const [enrollment] = await db
    .select({
      applicationId: enrollments.applicationId,
      academicYearClassId: enrollments.academicYearClassId,
      rollNumber: enrollments.rollNumber,
      className: classes.name,
      sectionName: sections.name,
      streamName: streams.name,
    })
    .from(enrollments)
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(academicYearClasses.academicYearId, activeYear.id),
        eq(students.status, "active")
      )
    )
    .limit(1)

  if (!enrollment) {
    return {
      activeYear,
      enrollment: null,
      cards: [] as StudentExamCardSummary[],
    }
  }

  const examRows = await db
    .select({
      examId: exams.id,
      semester: exams.semester,
    })
    .from(exams)
    .where(eq(exams.academicYearClassId, enrollment.academicYearClassId))
    .orderBy(asc(exams.semester))

  if (examRows.length === 0) {
    return { activeYear, enrollment, cards: [] as StudentExamCardSummary[] }
  }

  const examIds = examRows.map((e) => e.examId)

  const [dueRows, exceptionRows, studentPaperRows] = await Promise.all([
    db
      .select({
        semester: feeDues.semester,
        totalPaise: feeDues.totalPaise,
        paidPaise: feeDues.paidPaise,
        status: feeDues.status,
      })
      .from(feeDues)
      .where(eq(feeDues.applicationId, enrollment.applicationId)),
    Promise.all(
      chunkIds(examIds).map((ids) =>
        db
          .select({
            examId: admitCardExceptions.examId,
            status: admitCardExceptions.status,
            reason: admitCardExceptions.reason,
            decisionNote: admitCardExceptions.decisionNote,
            reviewedAt: admitCardExceptions.reviewedAt,
            updatedAt: admitCardExceptions.updatedAt,
          })
          .from(admitCardExceptions)
          .where(
            and(
              eq(admitCardExceptions.applicationId, enrollment.applicationId),
              inArray(admitCardExceptions.examId, ids)
            )
          )
      )
    ).then((rows) => rows.flat()),
    Promise.all(
      chunkIds(examIds).map((ids) =>
        db
          .select({
            examId: papers.examId,
            examDate: papers.examDate,
          })
          .from(papers)
          .innerJoin(
            enrollmentSubjects,
            and(
              eq(enrollmentSubjects.applicationId, enrollment.applicationId),
              eq(
                enrollmentSubjects.academicYearClassId,
                papers.academicYearClassId
              ),
              eq(enrollmentSubjects.subjectId, papers.subjectId)
            )
          )
          .where(inArray(papers.examId, ids))
          .orderBy(asc(papers.examDate))
      )
    ).then((rows) => rows.flat()),
  ])

  const dueBySemester = new Map(dueRows.map((d) => [d.semester, d] as const))
  const exceptionByExam = new Map(
    exceptionRows.map((e) => [e.examId, e] as const)
  )
  const paperCountByExam = new Map<number, number>()
  const firstDateByExam = new Map<number, string>()

  for (const row of studentPaperRows) {
    paperCountByExam.set(
      row.examId,
      (paperCountByExam.get(row.examId) ?? 0) + 1
    )
    if (!firstDateByExam.has(row.examId)) {
      firstDateByExam.set(row.examId, row.examDate)
    }
  }

  const cards: StudentExamCardSummary[] = examRows.map((exam) => {
    const due = dueBySemester.get(exam.semester) ?? null
    const exc = exceptionByExam.get(exam.examId) ?? null
    return {
      examId: exam.examId,
      semester: exam.semester,
      className: enrollment.className,
      sectionName: enrollment.sectionName,
      streamName: enrollment.streamName,
      academicYearLabel: activeYear.label,
      paperCount: paperCountByExam.get(exam.examId) ?? 0,
      firstExamDate: firstDateByExam.get(exam.examId) ?? null,
      eligibility: evaluateEligibility(due, exc),
    }
  })

  return { activeYear, enrollment, cards }
}

export async function getStudentPrintableAdmitCard(
  userId: string,
  examId: number
): Promise<
  | { status: "ok"; card: PrintableAdmitCardData }
  | { status: "not_found" }
  | { status: "blocked"; eligibility: AdmitCardEligibility; semester: number }
  | { status: "no_papers"; semester: number }
> {
  const db = getDb()

  const [examRow] = await db
    .select({
      examId: exams.id,
      semester: exams.semester,
      academicYearClassId: exams.academicYearClassId,
      academicYearLabel: academicYears.label,
      className: classes.name,
      boardName: boardRules.boardName,
    })
    .from(exams)
    .innerJoin(
      academicYearClasses,
      eq(exams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .leftJoin(
      boardRules,
      eq(boardRules.academicYearClassId, academicYearClasses.id)
    )
    .where(eq(exams.id, examId))
    .limit(1)

  if (!examRow) return { status: "not_found" }

  const [enrollment] = await db
    .select({
      applicationId: enrollments.applicationId,
      rollNumber: enrollments.rollNumber,
      sectionName: sections.name,
      streamName: streams.name,
      studentNumber: students.studentNumber,
      studentName: users.name,
      guardianName: admissionApplications.guardianName,
      dateOfBirth: admissionApplications.dateOfBirth,
      photoUrl: admissionPhotoUploads.url,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(users, eq(students.userId, users.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .innerJoin(
      admissionApplications,
      eq(enrollments.applicationId, admissionApplications.id)
    )
    .leftJoin(
      admissionPhotoUploads,
      eq(admissionApplications.photoKey, admissionPhotoUploads.fileKey)
    )
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.academicYearClassId, examRow.academicYearClassId),
        eq(students.status, "active")
      )
    )
    .limit(1)

  if (!enrollment) return { status: "not_found" }

  const [[due], [exc], papersMap] = await Promise.all([
    db
      .select({
        totalPaise: feeDues.totalPaise,
        paidPaise: feeDues.paidPaise,
        status: feeDues.status,
      })
      .from(feeDues)
      .where(
        and(
          eq(feeDues.applicationId, enrollment.applicationId),
          eq(feeDues.semester, examRow.semester)
        )
      )
      .limit(1),
    db
      .select({
        status: admitCardExceptions.status,
        reason: admitCardExceptions.reason,
        decisionNote: admitCardExceptions.decisionNote,
        reviewedAt: admitCardExceptions.reviewedAt,
        updatedAt: admitCardExceptions.updatedAt,
      })
      .from(admitCardExceptions)
      .where(
        and(
          eq(admitCardExceptions.examId, examRow.examId),
          eq(admitCardExceptions.applicationId, enrollment.applicationId)
        )
      )
      .limit(1),
    getSelectedPapersByApplication(
      examRow.examId,
      examRow.academicYearClassId,
      [enrollment.applicationId]
    ),
  ])

  const eligibility = evaluateEligibility(due ?? null, exc ?? null)
  if (!eligibility.isEligible) {
    return { status: "blocked", eligibility, semester: examRow.semester }
  }

  const selectedPapers = papersMap.get(enrollment.applicationId) ?? []
  if (selectedPapers.length === 0) {
    return { status: "no_papers", semester: examRow.semester }
  }

  return {
    status: "ok",
    card: {
      cardNumber: buildCardNumber(
        examRow.academicYearLabel,
        examRow.semester,
        enrollment.studentNumber
      ),
      academicYearLabel: examRow.academicYearLabel,
      boardName: examRow.boardName ?? null,
      semester: examRow.semester,
      examId: examRow.examId,
      studentName: enrollment.studentName,
      studentNumber: enrollment.studentNumber,
      rollNumber: enrollment.rollNumber,
      className: examRow.className,
      sectionName: enrollment.sectionName,
      streamName: enrollment.streamName,
      guardianName: enrollment.guardianName,
      dateOfBirth: enrollment.dateOfBirth,
      photoUrl: enrollment.photoUrl ?? null,
      clearanceLabel: eligibility.isFeeCleared
        ? "Fees Cleared"
        : "Exception Approved",
      papers: selectedPapers,
    },
  }
}

export async function getAdminAdmitCardOptions(): Promise<{
  activeYear: { id: number; label: string } | null
  exams: AdminExamOption[]
  sections: AdminSectionOption[]
}> {
  const activeYear = await getActiveAcademicYear()
  if (!activeYear) return { activeYear: null, exams: [], sections: [] }

  const db = getDb()

  const [examRows, sectionRows] = await Promise.all([
    db
      .select({
        examId: exams.id,
        academicYearClassId: exams.academicYearClassId,
        className: classes.name,
        semester: exams.semester,
      })
      .from(exams)
      .innerJoin(
        academicYearClasses,
        eq(exams.academicYearClassId, academicYearClasses.id)
      )
      .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
      .where(eq(academicYearClasses.academicYearId, activeYear.id))
      .orderBy(asc(classes.sortOrder), asc(exams.semester)),
    db
      .select({
        sectionId: sections.id,
        academicYearClassId: sections.academicYearClassId,
        name: sections.name,
      })
      .from(sections)
      .innerJoin(
        academicYearClasses,
        eq(sections.academicYearClassId, academicYearClasses.id)
      )
      .where(eq(academicYearClasses.academicYearId, activeYear.id))
      .orderBy(asc(sections.name)),
  ])

  return {
    activeYear,
    exams: examRows.map((e) => ({
      ...e,
      academicYearLabel: activeYear.label,
      label: `${formatClassLabel(e.className)} — Semester ${e.semester}`,
    })),
    sections: sectionRows,
  }
}

export async function getAdminSectionAdmitCards(
  examId: number,
  sectionId: number
) {
  const db = getDb()

  const [examRow] = await db
    .select({
      examId: exams.id,
      semester: exams.semester,
      academicYearClassId: exams.academicYearClassId,
      academicYearLabel: academicYears.label,
      className: classes.name,
      boardName: boardRules.boardName,
    })
    .from(exams)
    .innerJoin(
      academicYearClasses,
      eq(exams.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .leftJoin(
      boardRules,
      eq(boardRules.academicYearClassId, academicYearClasses.id)
    )
    .where(eq(exams.id, examId))
    .limit(1)

  if (!examRow) return null

  const [sectionRow] = await db
    .select({
      sectionId: sections.id,
      name: sections.name,
    })
    .from(sections)
    .where(
      and(
        eq(sections.id, sectionId),
        eq(sections.academicYearClassId, examRow.academicYearClassId)
      )
    )
    .limit(1)

  if (!sectionRow) return null

  const [enrolledRows, [inactiveCountRow]] = await Promise.all([
    db
    .select({
      applicationId: enrollments.applicationId,
      userId: enrollments.userId,
      rollNumber: enrollments.rollNumber,
      streamName: streams.name,
      studentNumber: students.studentNumber,
      studentName: users.name,
      guardianName: admissionApplications.guardianName,
      guardianPhone: admissionApplications.guardianPhone,
      dateOfBirth: admissionApplications.dateOfBirth,
      photoUrl: admissionPhotoUploads.url,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(users, eq(students.userId, users.id))
    .leftJoin(streams, eq(enrollments.streamId, streams.id))
    .innerJoin(
      admissionApplications,
      eq(enrollments.applicationId, admissionApplications.id)
    )
    .leftJoin(
      admissionPhotoUploads,
      eq(admissionApplications.photoKey, admissionPhotoUploads.fileKey)
    )
    .where(
      and(
        eq(enrollments.sectionId, sectionId),
        eq(enrollments.academicYearClassId, examRow.academicYearClassId),
        eq(students.status, "active")
      )
    )
    .orderBy(asc(enrollments.rollNumber), asc(users.name)),
    db
      .select({ count: sql<number>`count(*)` })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.userId, students.userId))
      .where(
        and(
          eq(enrollments.sectionId, sectionId),
          eq(enrollments.academicYearClassId, examRow.academicYearClassId),
          ne(students.status, "active")
        )
      ),
  ])
  const inactiveStudentCount = Number(inactiveCountRow?.count ?? 0)

  const appIds = enrolledRows.map((r) => r.applicationId)
  if (appIds.length === 0) {
    return {
      exam: examRow,
      section: sectionRow,
      inactiveStudentCount,
      rows: [] as AdminAdmitCardStudentRow[],
      printableCards: [] as PrintableAdmitCardData[],
    }
  }

  const appIdChunks = chunkIds(appIds)
  const [dueRows, exceptionRows, papersMap] = await Promise.all([
    Promise.all(
      appIdChunks.map((ids) =>
        db
      .select({
        applicationId: feeDues.applicationId,
        totalPaise: feeDues.totalPaise,
        paidPaise: feeDues.paidPaise,
        status: feeDues.status,
      })
      .from(feeDues)
      .where(
        and(
          inArray(feeDues.applicationId, ids),
          eq(feeDues.semester, examRow.semester)
        )
      )
      )
    ).then((rows) => rows.flat()),
    Promise.all(
      appIdChunks.map((ids) =>
        db.select({
        applicationId: admitCardExceptions.applicationId,
        status: admitCardExceptions.status,
        reason: admitCardExceptions.reason,
        decisionNote: admitCardExceptions.decisionNote,
        reviewedAt: admitCardExceptions.reviewedAt,
        updatedAt: admitCardExceptions.updatedAt,
      })
      .from(admitCardExceptions)
      .where(
        and(
          eq(admitCardExceptions.examId, examRow.examId),
          inArray(admitCardExceptions.applicationId, ids)
        )
      )
      )
    ).then((rows) => rows.flat()),
    getSelectedPapersByApplication(
      examRow.examId,
      examRow.academicYearClassId,
      appIds
    ),
  ])

  const dueByApp = new Map(dueRows.map((d) => [d.applicationId, d] as const))
  const excByApp = new Map(
    exceptionRows.map((e) => [e.applicationId, e] as const)
  )

  const rows: AdminAdmitCardStudentRow[] = []
  const printableCards: PrintableAdmitCardData[] = []

  for (const student of enrolledRows) {
    const eligibility = evaluateEligibility(
      dueByApp.get(student.applicationId) ?? null,
      excByApp.get(student.applicationId) ?? null
    )
    const studentPapers = papersMap.get(student.applicationId) ?? []
    const canPrint = eligibility.isEligible && studentPapers.length > 0

    rows.push({
      applicationId: student.applicationId,
      userId: student.userId,
      studentName: student.studentName,
      studentNumber: student.studentNumber,
      rollNumber: student.rollNumber,
      guardianPhone: student.guardianPhone,
      streamName: student.streamName,
      paperCount: studentPapers.length,
      eligibility,
      canPrint,
    })

    if (canPrint) {
      printableCards.push({
        cardNumber: buildCardNumber(
          examRow.academicYearLabel,
          examRow.semester,
          student.studentNumber
        ),
        academicYearLabel: examRow.academicYearLabel,
        boardName: examRow.boardName ?? null,
        semester: examRow.semester,
        examId: examRow.examId,
        studentName: student.studentName,
        studentNumber: student.studentNumber,
        rollNumber: student.rollNumber,
        className: examRow.className,
        sectionName: sectionRow.name,
        streamName: student.streamName,
        guardianName: student.guardianName,
        dateOfBirth: student.dateOfBirth,
        photoUrl: student.photoUrl ?? null,
        clearanceLabel: eligibility.isFeeCleared
          ? "Fees Cleared"
          : "Exception Approved",
        papers: studentPapers,
      })
    }
  }

  return {
    exam: examRow,
    section: sectionRow,
    inactiveStudentCount,
    rows,
    printableCards,
  }
}