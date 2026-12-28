import "server-only"

import { and, asc, desc, eq, inArray } from "drizzle-orm"

import { getDb } from "@/lib/db"
import {
  academicYearClasses,
  academicYears,
  boardRules,
  classes,
  enrollmentSubjects,
  enrollments,
  feeDueItems,
  feeDues,
  feePayments,
  feeReceipts,
  feeStructures,
  sections,
  streams,
  students,
  subjects,
  users,
} from "@/lib/db/schema"

export async function getFeeManagementData() {
  const db = getDb()
  const [activeYear] = await db
    .select()
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1)

  if (!activeYear) {
    return { activeYear: null, students: [], dues: [] }
  }

  const studentsRows = await db
    .select({
      applicationId: enrollments.applicationId,
      userId: users.id,
      studentName: users.name,
      studentNumber: students.studentNumber,
      rollNumber: enrollments.rollNumber,
      academicYearClassId: enrollments.academicYearClassId,
      streamId: enrollments.streamId,
      semesterCount: boardRules.semesterCount,
      className: classes.name,
      sectionName: sections.name,
      yearLabel: academicYears.label,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.userId, students.userId))
    .innerJoin(users, eq(students.userId, users.id))
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .leftJoin(
      boardRules,
      eq(boardRules.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .innerJoin(
      academicYears,
      eq(academicYearClasses.academicYearId, academicYears.id)
    )
    .where(
      and(
        eq(academicYearClasses.academicYearId, activeYear.id),
        eq(students.status, "active")
      )
    )
    .orderBy(asc(classes.sortOrder), asc(sections.name), asc(users.name))

  const dueRows = await db
    .select({
      id: feeDues.id,
      applicationId: feeDues.applicationId,
      userId: feeDues.userId,
      semester: feeDues.semester,
      totalPaise: feeDues.totalPaise,
      paidPaise: feeDues.paidPaise,
      status: feeDues.status,
      updatedAt: feeDues.updatedAt,
      studentName: users.name,
      studentNumber: students.studentNumber,
      className: classes.name,
      sectionName: sections.name,
    })
    .from(feeDues)
    .innerJoin(users, eq(feeDues.userId, users.id))
    .innerJoin(students, eq(feeDues.userId, students.userId))
    .innerJoin(
      enrollments,
      eq(feeDues.applicationId, enrollments.applicationId)
    )
    .innerJoin(
      academicYearClasses,
      eq(enrollments.academicYearClassId, academicYearClasses.id)
    )
    .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(eq(academicYearClasses.academicYearId, activeYear.id))
    .orderBy(desc(feeDues.updatedAt), desc(feeDues.id))

  if (dueRows.length === 0) {
    return { activeYear, students: studentsRows, dues: [] }
  }

  const dueIds = dueRows.map((due) => due.id)
  const [items, payments] = await Promise.all([
    db
      .select({
        feeDueId: feeDueItems.feeDueId,
        description: feeDueItems.description,
        amountPaise: feeDueItems.amountPaise,
      })
      .from(feeDueItems)
      .where(inArray(feeDueItems.feeDueId, dueIds))
      .orderBy(asc(feeDueItems.id)),
    db
      .select({
        id: feePayments.id,
        feeDueId: feePayments.feeDueId,
        amountPaise: feePayments.amountPaise,
        recordedAt: feePayments.recordedAt,
        receiptId: feeReceipts.id,
        receiptNumber: feeReceipts.receiptNumber,
      })
      .from(feePayments)
      .leftJoin(feeReceipts, eq(feePayments.id, feeReceipts.paymentId))
      .where(inArray(feePayments.feeDueId, dueIds))
      .orderBy(desc(feePayments.recordedAt)),
  ])

  return {
    activeYear,
    students: studentsRows,
    dues: dueRows.map((due) => ({
      ...due,
      items: items.filter((item) => item.feeDueId === due.id),
      payments: payments.filter((payment) => payment.feeDueId === due.id),
    })),
  }
}

export async function getStudentFeeData(userId: string) {
  const db = getDb()
  const dues = await db
    .select({
      id: feeDues.id,
      applicationId: feeDues.applicationId,
      semester: feeDues.semester,
      totalPaise: feeDues.totalPaise,
      paidPaise: feeDues.paidPaise,
      status: feeDues.status,
      updatedAt: feeDues.updatedAt,
      yearLabel: academicYears.label,
      className: classes.name,
      sectionName: sections.name,
    })
    .from(feeDues)
    .innerJoin(
      enrollments,
      eq(feeDues.applicationId, enrollments.applicationId)
    )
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
    .where(eq(feeDues.userId, userId))
    .orderBy(desc(academicYears.startDate), desc(feeDues.semester))

  if (dues.length === 0) {
    return { dues: [], balancePaise: 0, receipts: [] }
  }

  const dueIds = dues.map((due) => due.id)
  const [items, payments, receipts] = await Promise.all([
    db
      .select({
        feeDueId: feeDueItems.feeDueId,
        description: feeDueItems.description,
        amountPaise: feeDueItems.amountPaise,
      })
      .from(feeDueItems)
      .where(inArray(feeDueItems.feeDueId, dueIds)),
    db
      .select({
        feeDueId: feePayments.feeDueId,
        amountPaise: feePayments.amountPaise,
        recordedAt: feePayments.recordedAt,
      })
      .from(feePayments)
      .where(inArray(feePayments.feeDueId, dueIds))
      .orderBy(desc(feePayments.recordedAt)),
    db
      .select({
        id: feeReceipts.id,
        receiptNumber: feeReceipts.receiptNumber,
        className: feeReceipts.className,
        sectionName: feeReceipts.sectionName,
        semester: feeReceipts.semester,
        amountPaise: feeReceipts.amountPaise,
        balancePaise: feeReceipts.balancePaise,
        issuedAt: feeReceipts.issuedAt,
      })
      .from(feeReceipts)
      .innerJoin(feePayments, eq(feeReceipts.paymentId, feePayments.id))
      .innerJoin(feeDues, eq(feePayments.feeDueId, feeDues.id))
      .where(eq(feeDues.userId, userId))
      .orderBy(desc(feeReceipts.issuedAt)),
  ])

  const balancePaise = dues.reduce(
    (balance, due) => balance + due.totalPaise - due.paidPaise,
    0
  )

  return {
    balancePaise,
    receipts,
    dues: dues.map((due) => ({
      ...due,
      balancePaise: due.totalPaise - due.paidPaise,
      items: items.filter((item) => item.feeDueId === due.id),
      payments: payments.filter((payment) => payment.feeDueId === due.id),
    })),
  }
}

type FeeStudent = {
  applicationId: number
  academicYearClassId: number
  streamId: number | null
}

export type CalculatedFeeItem = {
  feeStructureId: number | null
  description: string
  amountPaise: number
}

export async function calculateDueItemsForStudents(
  studentsToCalculate: FeeStudent[],
  semester: number
) {
  if (studentsToCalculate.length === 0) {
    return new Map<number, CalculatedFeeItem[]>()
  }

  const db = getDb()
  const offeringIds = Array.from(
    new Set(studentsToCalculate.map((student) => student.academicYearClassId))
  )

  const [fees, chosenSubjectRows] = await Promise.all([
    db
      .select({
        id: feeStructures.id,
        academicYearClassId: feeStructures.academicYearClassId,
        semester: feeStructures.semester,
        streamId: feeStructures.streamId,
        subjectId: feeStructures.subjectId,
        amountPaise: feeStructures.amountPaise,
        streamName: streams.name,
        subjectName: subjects.name,
      })
      .from(feeStructures)
      .leftJoin(streams, eq(feeStructures.streamId, streams.id))
      .leftJoin(subjects, eq(feeStructures.subjectId, subjects.id))
      .where(inArray(feeStructures.academicYearClassId, offeringIds)),
    db
      .select({
        applicationId: enrollmentSubjects.applicationId,
        subjectId: enrollmentSubjects.subjectId,
      })
      .from(enrollmentSubjects)
      .where(inArray(enrollmentSubjects.academicYearClassId, offeringIds)),
  ])

  const feesByOffering = new Map<number, typeof fees>()
  for (const fee of fees) {
    const offeringFees = feesByOffering.get(fee.academicYearClassId) ?? []
    offeringFees.push(fee)
    feesByOffering.set(fee.academicYearClassId, offeringFees)
  }

  const subjectsByApplication = new Map<number, Set<number>>()
  for (const row of chosenSubjectRows) {
    const applicationSubjects =
      subjectsByApplication.get(row.applicationId) ?? new Set<number>()
    applicationSubjects.add(row.subjectId)
    subjectsByApplication.set(row.applicationId, applicationSubjects)
  }

  return new Map(
    studentsToCalculate.map((student) => {
      const chosenSubjectIds =
        subjectsByApplication.get(student.applicationId) ?? new Set<number>()
      const items = (feesByOffering.get(student.academicYearClassId) ?? [])
        .filter((fee) => {
          if (fee.semester !== semester) {
            return false
          }
          if (fee.streamId !== null) {
            return fee.streamId === student.streamId
          }
          if (fee.subjectId !== null) {
            return chosenSubjectIds.has(fee.subjectId)
          }
          return true
        })
        .map((fee) => ({
          feeStructureId: fee.id,
          description: fee.subjectName
            ? `Subject fee: ${fee.subjectName}`
            : fee.streamName
              ? `Stream fee: ${fee.streamName}`
              : "Base class fee",
          amountPaise: fee.amountPaise,
        }))

      return [student.applicationId, items]
    })
  )
}
