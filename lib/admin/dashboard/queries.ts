import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm"
import { getDb } from "@/lib/db"
import { getExamResultPendingSummaries } from "@/lib/services/results"
import {
    academicYearClasses,
    academicYears,
    admissionApplications,
    boardRules,
    classes,
    enrollments,
    feeDues,
    feeStructures,
    notices,
    sections,
    students,
    subjects,
    teacherAssignments,
    teachers,
    users,
} from "@/lib/db/schema"

export async function getAdminDashboardData() {
  const db = getDb()
    const [activeYear] = await db
        .select()
        .from(academicYears)
        .where(eq(academicYears.isActive, true))
        .limit(1)

    const [teacherCountRow] = await db
        .select({ count: sql<number>`count(*)` })
        .from(teachers)

    if (!activeYear) {
        return {
            activeYear: null,
            stats: {
                enrolledStudents: 0,
                totalSeats: 0,
                pendingApplications: 0,
                changesNeededApplications: 0,
                totalTeachers: Number(teacherCountRow?.count ?? 0),
                activeAssignments: 0,
                publishedNotices: 0,
                unplacedApprovedApplications: 0,
                examsMissingMarks: 0,
                resultsAwaitingPublication: 0,
                resultsNeedingRepublish: 0,
                feesCollectedPaise: 0,
                feesDuePaise: 0,
            },
            classBreakdown: [],
            recentApplications: [],
            recentNotices: [],
        }
    }

    const offerings = await db
        .select({
            id: academicYearClasses.id,
            className: classes.name,
            sortOrder: classes.sortOrder,
            streamsEnabled: academicYearClasses.streamsEnabled,
        })
        .from(academicYearClasses)
        .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
        .where(eq(academicYearClasses.academicYearId, activeYear.id))
        .orderBy(classes.sortOrder)

    const offeringIds = offerings.map((o) => o.id)

    if (offeringIds.length === 0) {
        const recentNoticeRows = await db
            .select({
                id: notices.id,
                title: notices.title,
                targetType: notices.targetType,
                createdAt: notices.createdAt,
            })
            .from(notices)
            .where(eq(notices.academicYearId, activeYear.id))
            .orderBy(desc(notices.createdAt))
            .limit(5)

        return {
            activeYear,
            stats: {
                enrolledStudents: 0,
                totalSeats: 0,
                pendingApplications: 0,
                changesNeededApplications: 0,
                totalTeachers: Number(teacherCountRow?.count ?? 0),
                activeAssignments: 0,
                publishedNotices: recentNoticeRows.length,
                unplacedApprovedApplications: 0,
                examsMissingMarks: 0,
                resultsAwaitingPublication: 0,
                resultsNeedingRepublish: 0,
                feesCollectedPaise: 0,
                feesDuePaise: 0,
            },
            classBreakdown: [],
            recentApplications: [],
            recentNotices: recentNoticeRows,
        }
    }

    const [
        sectionRows,
        enrollmentRows,
        applicationRows,
        subjectRows,
        boardRuleRows,
        feeRows,
        feeTotalRows,
        assignmentCountRow,
        noticeCountRow,
        recentApplications,
        recentNotices,
        unplacedApprovedRows,
        resultPendingSummaries,
    ] = await Promise.all([
        db
            .select({
                academicYearClassId: sections.academicYearClassId,
                seatLimit: sections.seatLimit,
            })
            .from(sections)
            .where(inArray(sections.academicYearClassId, offeringIds)),
        db
            .select({
                academicYearClassId: enrollments.academicYearClassId,
            })
            .from(enrollments)
            .innerJoin(students, eq(enrollments.userId, students.userId))
            .where(
                and(
                    inArray(enrollments.academicYearClassId, offeringIds),
                    eq(students.status, "active")
                )
            ),
        db
            .select({
                status: admissionApplications.status,
            })
            .from(admissionApplications)
            .where(
                and(
                    inArray(admissionApplications.academicYearClassId, offeringIds),
                    eq(admissionApplications.source, "admission")
                )
            ),
        db
            .select({
                academicYearClassId: subjects.academicYearClassId,
            })
            .from(subjects)
            .where(inArray(subjects.academicYearClassId, offeringIds)),
        db
            .select({
                academicYearClassId: boardRules.academicYearClassId,
            })
            .from(boardRules)
            .where(inArray(boardRules.academicYearClassId, offeringIds)),
        db
            .select({
                academicYearClassId: feeStructures.academicYearClassId,
            })
            .from(feeStructures)
            .where(inArray(feeStructures.academicYearClassId, offeringIds)),
        db
            .select({
                feesCollectedPaise: sql<number>`coalesce(sum(${feeDues.paidPaise}), 0)`,
                feesDuePaise: sql<number>`coalesce(sum(${feeDues.totalPaise} - ${feeDues.paidPaise}), 0)`,
            })
            .from(feeDues),
        db
            .select({ count: sql<number>`count(*)` })
            .from(teacherAssignments)
            .where(inArray(teacherAssignments.academicYearClassId, offeringIds)),
        db
            .select({ count: sql<number>`count(*)` })
            .from(notices)
            .where(eq(notices.academicYearId, activeYear.id)),
        db
            .select({
                id: admissionApplications.id,
                applicantName: users.name,
                className: classes.name,
                status: admissionApplications.status,
                createdAt: admissionApplications.createdAt,
            })
            .from(admissionApplications)
            .innerJoin(users, eq(admissionApplications.userId, users.id))
            .innerJoin(
                academicYearClasses,
                eq(admissionApplications.academicYearClassId, academicYearClasses.id)
            )
            .innerJoin(classes, eq(academicYearClasses.classId, classes.id))
            .where(
                and(
                    inArray(admissionApplications.academicYearClassId, offeringIds),
                    eq(admissionApplications.source, "admission")
                )
            )
            .orderBy(desc(admissionApplications.createdAt))
            .limit(5),
        db
            .select({
                id: notices.id,
                title: notices.title,
                targetType: notices.targetType,
                createdAt: notices.createdAt,
            })
            .from(notices)
            .where(eq(notices.academicYearId, activeYear.id))
            .orderBy(desc(notices.createdAt))
            .limit(5),
        db
            .select({ id: admissionApplications.id })
            .from(admissionApplications)
            .leftJoin(
                enrollments,
                eq(enrollments.applicationId, admissionApplications.id)
            )
            .where(
                and(
                    inArray(
                        admissionApplications.academicYearClassId,
                        offeringIds
                    ),
                    eq(admissionApplications.status, "approved"),
                    eq(admissionApplications.source, "admission"),
                    isNull(enrollments.applicationId)
                )
            ),
        getExamResultPendingSummaries(),
    ])

    const boardRuleSet = new Set(boardRuleRows.map((r) => r.academicYearClassId))
    const feeSet = new Set(feeRows.map((r) => r.academicYearClassId))

    const classBreakdown = offerings.map((offering) => {
        const classSections = sectionRows.filter(
            (s) => s.academicYearClassId === offering.id
        )
        const seats = classSections.reduce((sum, s) => sum + s.seatLimit, 0)
        const enrolled = enrollmentRows.filter(
            (e) => e.academicYearClassId === offering.id
        ).length
        const subjectCount = subjectRows.filter(
            (s) => s.academicYearClassId === offering.id
        ).length

        return {
            id: offering.id,
            className: offering.className,
            sectionCount: classSections.length,
            subjectCount,
            enrolled,
            seats,
            hasBoardRules: boardRuleSet.has(offering.id),
            hasFeeStructure: feeSet.has(offering.id),
        }
    })

    const totalSeats = classBreakdown.reduce((sum, c) => sum + c.seats, 0)
    const pendingApplications = applicationRows.filter(
        (a) => a.status === "submitted"
    ).length
    const changesNeededApplications = applicationRows.filter(
        (a) => a.status === "changes_needed"
    ).length
    const examsMissingMarks = resultPendingSummaries.filter(
        (summary) => summary.missingMarks > 0
    ).length
    const resultsAwaitingPublication = resultPendingSummaries.filter(
        (summary) => !summary.published
    ).length
    const resultsNeedingRepublish = resultPendingSummaries.filter(
        (summary) => summary.published && summary.changedSincePublication
    ).length
    const feesCollectedPaise = Number(feeTotalRows[0]?.feesCollectedPaise ?? 0)
    const feesDuePaise = Number(feeTotalRows[0]?.feesDuePaise ?? 0)

    return {
        activeYear,
        stats: {
            enrolledStudents: enrollmentRows.length,
            totalSeats,
            pendingApplications,
            changesNeededApplications,
            totalTeachers: Number(teacherCountRow?.count ?? 0),
            activeAssignments: Number(assignmentCountRow[0]?.count ?? 0),
            publishedNotices: Number(noticeCountRow[0]?.count ?? 0),
            unplacedApprovedApplications: unplacedApprovedRows.length,
            examsMissingMarks,
            resultsAwaitingPublication,
            resultsNeedingRepublish,
            feesCollectedPaise,
            feesDuePaise,
        },
        classBreakdown,
        recentApplications,
        recentNotices,
    }
}