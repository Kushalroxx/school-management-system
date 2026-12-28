import { sql } from "drizzle-orm"

import { DEFAULT_GRADE_SCALE_JSON } from "../grading"
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core"

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    image: text("image"),
    username: text("username"),
    displayUsername: text("display_username"),
    role: text("role", { enum: ["admin", "teacher", "student"] })
      .notNull()
      .default("student"),
    banned: integer("banned", { mode: "boolean" }).notNull().default(false),
    banReason: text("ban_reason"),
    banExpires: integer("ban_expires", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    uniqueIndex("users_email_case_insensitive_unique").on(
      sql`lower(${table.email})`
    ),
    uniqueIndex("users_username_unique").on(table.username),
    index("users_role_index").on(table.role),
  ]
)

export const authSessions = sqliteTable(
  "auth_sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    token: text("token").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_unique").on(table.token),
    index("auth_sessions_user_id_index").on(table.userId),
  ]
)

export const authAccounts = sqliteTable(
  "auth_accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp",
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("auth_accounts_provider_account_unique").on(
      table.providerId,
      table.accountId
    ),
    index("auth_accounts_user_id_index").on(table.userId),
  ]
)

export const authVerifications = sqliteTable(
  "auth_verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }),
    updatedAt: integer("updated_at", { mode: "timestamp" }),
  },
  (table) => [index("auth_verifications_identifier_index").on(table.identifier)]
)

export const teachers = sqliteTable(
  "teachers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    employeeCode: text("employee_code").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("teachers_user_unique").on(table.userId),
    uniqueIndex("teachers_employee_code_unique").on(table.employeeCode),
  ]
)

export const academicYears = sqliteTable(
  "academic_years",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    label: text("label").notNull(),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("academic_year_label_unique").on(table.label),
    uniqueIndex("academic_year_single_active_unique")
      .on(table.isActive)
      .where(sql`${table.isActive} = 1`),
  ]
)

export const classes = sqliteTable(
  "classes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("classes_name_case_insensitive_unique").on(
      sql`lower(${table.name})`
    ),
    uniqueIndex("classes_order_unique").on(table.sortOrder),
  ]
)

export const academicYearClasses = sqliteTable(
  "academic_year_classes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearId: integer("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "restrict" }),
    classId: integer("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "restrict" }),
    streamsEnabled: integer("streams_enabled", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("academic_year_classes_year_class_unique").on(
      table.academicYearId,
      table.classId
    ),
    index("academic_year_classes_class_index").on(table.classId),
  ]
)

export const streams = sqliteTable(
  "streams",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("streams_class_name_unique").on(
      table.academicYearClassId,
      table.name
    ),
    uniqueIndex("streams_id_offering_unique").on(
      table.id,
      table.academicYearClassId
    ),
  ]
)

export const sections = sqliteTable(
  "sections",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    seatLimit: integer("seat_limit").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("sections_class_name_unique").on(
      table.academicYearClassId,
      table.name
    ),
    uniqueIndex("sections_id_offering_unique").on(
      table.id,
      table.academicYearClassId
    ),
    check("sections_seat_limit_positive", sql`${table.seatLimit} > 0`),
  ]
)

export const subjects = sqliteTable(
  "subjects",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    streamId: integer("stream_id"),
    code: text("code").notNull(),
    name: text("name").notNull(),
    category: text("category", {
      enum: ["language", "compulsory", "elective", "additional"],
    }).notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "subjects_stream_offering_fk",
      columns: [table.streamId, table.academicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("subjects_id_offering_unique").on(
      table.id,
      table.academicYearClassId
    ),
    uniqueIndex("subjects_base_code_unique")
      .on(table.academicYearClassId, table.code)
      .where(sql`${table.streamId} IS NULL`),
    uniqueIndex("subjects_stream_code_unique")
      .on(table.academicYearClassId, table.streamId, table.code)
      .where(sql`${table.streamId} IS NOT NULL`),
  ]
)

export const boardRules = sqliteTable(
  "board_rules",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    boardName: text("board_name").notNull(),
    semesterCount: integer("semester_count").notNull(),
    minimumLanguages: integer("minimum_languages").notNull(),
    minimumCompulsory: integer("minimum_compulsory").notNull(),
    minimumElectives: integer("minimum_electives").notNull(),
    passPercentage: integer("pass_percentage").notNull(),
    gradeScale: text("grade_scale")
      .notNull()
      .default(DEFAULT_GRADE_SCALE_JSON),
    combinationNotes: text("combination_notes").notNull().default(""),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("board_rules_class_unique").on(table.academicYearClassId),
    check(
      "board_rules_semesters_range",
      sql`${table.semesterCount} BETWEEN 1 AND 12`
    ),
    check(
      "board_rules_pass_percentage_range",
      sql`${table.passPercentage} BETWEEN 1 AND 100`
    ),
    check(
      "board_rules_minimum_subjects_nonnegative",
      sql`${table.minimumLanguages} >= 0 AND ${table.minimumCompulsory} >= 0 AND ${table.minimumElectives} >= 0`
    ),
  ]
)

export const feeStructures = sqliteTable(
  "fee_structures",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    semester: integer("semester").notNull(),
    streamId: integer("stream_id"),
    subjectId: integer("subject_id"),
    amountPaise: integer("amount_paise").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "fee_structures_stream_offering_fk",
      columns: [table.streamId, table.academicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "fee_structures_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    check(
      "fee_structures_semester_range",
      sql`${table.semester} BETWEEN 1 AND 12`
    ),
    check("fee_structures_amount_nonnegative", sql`${table.amountPaise} >= 0`),
    check(
      "fee_structures_scope_exclusive",
      sql`${table.streamId} IS NULL OR ${table.subjectId} IS NULL`
    ),
    uniqueIndex("fee_structures_base_scope_unique")
      .on(table.academicYearClassId, table.semester)
      .where(sql`${table.streamId} IS NULL AND ${table.subjectId} IS NULL`),
    uniqueIndex("fee_structures_stream_scope_unique")
      .on(table.academicYearClassId, table.semester, table.streamId)
      .where(sql`${table.streamId} IS NOT NULL`),
    uniqueIndex("fee_structures_subject_scope_unique")
      .on(table.academicYearClassId, table.semester, table.subjectId)
      .where(sql`${table.subjectId} IS NOT NULL`),
  ]
)

export const feeDues = sqliteTable(
  "fee_dues",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    applicationId: integer("application_id")
      .notNull()
      .references(() => enrollments.applicationId, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    semester: integer("semester").notNull(),
    totalPaise: integer("total_paise").notNull(),
    paidPaise: integer("paid_paise").notNull().default(0),
    status: text("status", {
      enum: ["unpaid", "partly_paid", "paid"],
    })
      .notNull()
      .default("unpaid"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "fee_dues_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
    uniqueIndex("fee_dues_student_semester_unique").on(
      table.applicationId,
      table.semester
    ),
    index("fee_dues_user_index").on(table.userId),
    index("fee_dues_status_index").on(table.status),
    check("fee_dues_semester_range", sql`${table.semester} BETWEEN 1 AND 12`),
    check("fee_dues_amounts_valid", sql`${table.totalPaise} >= 0 AND ${table.paidPaise} >= 0 AND ${table.paidPaise} <= ${table.totalPaise}`),
  ]
)

export const feeDueItems = sqliteTable(
  "fee_due_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    feeDueId: integer("fee_due_id")
      .notNull()
      .references(() => feeDues.id, { onDelete: "cascade" }),
    feeStructureId: integer("fee_structure_id").references(
      () => feeStructures.id,
      { onDelete: "set null" }
    ),
    description: text("description").notNull(),
    amountPaise: integer("amount_paise").notNull(),
  },
  (table) => [
    index("fee_due_items_due_index").on(table.feeDueId),
    check("fee_due_items_amount_nonnegative", sql`${table.amountPaise} >= 0`),
  ]
)

export const feePayments = sqliteTable(
  "fee_payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    feeDueId: integer("fee_due_id")
      .notNull()
      .references(() => feeDues.id, { onDelete: "restrict" }),
    amountPaise: integer("amount_paise").notNull(),
    recordedBy: text("recorded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    recordedAt: text("recorded_at").notNull(),
  },
  (table) => [
    index("fee_payments_due_index").on(table.feeDueId),
    index("fee_payments_recorded_index").on(table.recordedAt),
    check("fee_payments_amount_positive", sql`${table.amountPaise} > 0`),
  ]
)

export const feeReceipts = sqliteTable(
  "fee_receipts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => feePayments.id, { onDelete: "restrict" }),
    receiptNumber: text("receipt_number").notNull(),
    studentName: text("student_name").notNull(),
    studentNumber: text("student_number").notNull(),
    className: text("class_name").notNull(),
    sectionName: text("section_name").notNull(),
    semester: integer("semester").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    balancePaise: integer("balance_paise").notNull(),
    issuedAt: text("issued_at").notNull(),
  },
  (table) => [
    uniqueIndex("fee_receipts_payment_unique").on(table.paymentId),
    uniqueIndex("fee_receipts_number_unique").on(table.receiptNumber),
  ]
)

export const teacherAssignments = sqliteTable(
  "teacher_assignments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    teacherId: integer("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "restrict" }),
    sectionId: integer("section_id").notNull(),
    subjectId: integer("subject_id").notNull(),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "teacher_assignments_section_offering_fk",
      columns: [table.sectionId, table.academicYearClassId],
      foreignColumns: [sections.id, sections.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "teacher_assignments_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("teacher_assignments_unique").on(
      table.teacherId,
      table.sectionId,
      table.subjectId
    ),
    uniqueIndex("teacher_assignments_section_subject_unique").on(
      table.sectionId,
      table.subjectId
    ),
  ]
)

export const admissionApplications = sqliteTable(
  "admission_applications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    streamId: integer("stream_id"),
    dateOfBirth: text("date_of_birth").notNull(),
    gender: text("gender", {
      enum: ["female", "male", "non_binary", "prefer_not_to_say"],
    }).notNull(),
    guardianName: text("guardian_name").notNull(),
    guardianPhone: text("guardian_phone").notNull(),
    address: text("address").notNull(),
    previousSchool: text("previous_school").notNull().default(""),
    photoKey: text("photo_key").notNull(),
    source: text("source", { enum: ["admission", "promotion"] })
      .notNull()
      .default("admission"),
    status: text("status", {
      enum: ["submitted", "changes_needed", "approved", "rejected"],
    })
      .notNull()
      .default("submitted"),
    adminMessage: text("admin_message").notNull().default(""),
    reviewedBy: text("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
    revision: integer("revision").notNull().default(0),
  },
  (table) => [
    foreignKey({
      name: "admission_applications_stream_offering_fk",
      columns: [table.streamId, table.academicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("admission_applications_user_offering_unique").on(
      table.userId,
      table.academicYearClassId
    ),
    uniqueIndex("admission_applications_id_offering_unique").on(
      table.id,
      table.academicYearClassId
    ),
    index("admission_applications_status_index").on(table.status),
    index("admission_applications_offering_index").on(
      table.academicYearClassId
    ),
    check(
      "admission_applications_gender_valid",
      sql`${table.gender} IN ('female', 'male', 'non_binary', 'prefer_not_to_say')`
    ),
  ]
)

export const admissionPhotoUploads = sqliteTable(
  "admission_photo_uploads",
  {
    fileKey: text("file_key").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    name: text("name").notNull(),
    size: integer("size").notNull(),
    contentType: text("content_type").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("admission_photo_uploads_user_id_index").on(table.userId)]
)

export const admissionApplicationSubjects = sqliteTable(
  "admission_application_subjects",
  {
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id").notNull(),
    subjectId: integer("subject_id").notNull(),
  },
  (table) => [
    foreignKey({
      name: "admission_application_subjects_application_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        admissionApplications.id,
        admissionApplications.academicYearClassId,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "admission_application_subjects_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("admission_application_subjects_unique").on(
      table.applicationId,
      table.subjectId
    ),
    index("admission_application_subjects_offering_index").on(
      table.academicYearClassId
    ),
  ]
)

export const students = sqliteTable(
  "students",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "restrict" }),
    studentNumber: text("student_number").notNull(),
    status: text("status", { enum: ["active", "graduated", "left"] })
      .notNull()
      .default("active"),
    statusChangedAt: text("status_changed_at"),
    exitReason: text("exit_reason"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("students_student_number_unique").on(table.studentNumber),
    index("students_status_index").on(table.status),
  ]
)

export const enrollments = sqliteTable(
  "enrollments",
  {
    applicationId: integer("application_id")
      .primaryKey()
      .references(() => admissionApplications.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => students.userId, { onDelete: "restrict" }),
    academicYearClassId: integer("academic_year_class_id").notNull(),
    sectionId: integer("section_id").notNull(),
    streamId: integer("stream_id"),
    rollNumber: text("roll_number").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "enrollments_application_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        admissionApplications.id,
        admissionApplications.academicYearClassId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "enrollments_section_offering_fk",
      columns: [table.sectionId, table.academicYearClassId],
      foreignColumns: [sections.id, sections.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "enrollments_stream_offering_fk",
      columns: [table.streamId, table.academicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("enrollments_user_offering_unique").on(
      table.userId,
      table.academicYearClassId
    ),
    uniqueIndex("enrollments_id_offering_unique").on(
      table.applicationId,
      table.academicYearClassId
    ),
    uniqueIndex("enrollments_section_roll_unique").on(
      table.sectionId,
      table.rollNumber
    ),
    index("enrollments_section_index").on(table.sectionId),
  ]
)

export const enrollmentSubjects = sqliteTable(
  "enrollment_subjects",
  {
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id").notNull(),
    subjectId: integer("subject_id").notNull(),
  },
  (table) => [
    foreignKey({
      name: "enrollment_subjects_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "enrollment_subjects_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("enrollment_subjects_unique").on(
      table.applicationId,
      table.subjectId
    ),
    index("enrollment_subjects_subject_index").on(table.subjectId),
  ]
)

export const notices = sqliteTable(
  "notices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearId: integer("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "restrict" }),
    targetType: text("target_type", {
      enum: ["school", "class", "section", "stream", "subject"],
    }).notNull(),
    academicYearClassId: integer("academic_year_class_id").references(
      () => academicYearClasses.id,
      { onDelete: "restrict" }
    ),
    sectionId: integer("section_id"),
    streamId: integer("stream_id"),
    subjectId: integer("subject_id"),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "notices_section_offering_fk",
      columns: [table.sectionId, table.academicYearClassId],
      foreignColumns: [sections.id, sections.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "notices_stream_offering_fk",
      columns: [table.streamId, table.academicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "notices_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    index("notices_year_created_index").on(
      table.academicYearId,
      table.createdAt
    ),
    index("notices_offering_index").on(table.academicYearClassId),
    check(
      "notices_target_scope_valid",
      sql`
        (${table.targetType} = 'school'  AND ${table.academicYearClassId} IS NULL     AND ${table.sectionId} IS NULL     AND ${table.streamId} IS NULL     AND ${table.subjectId} IS NULL) OR
        (${table.targetType} = 'class'   AND ${table.academicYearClassId} IS NOT NULL AND ${table.sectionId} IS NULL     AND ${table.streamId} IS NULL     AND ${table.subjectId} IS NULL) OR
        (${table.targetType} = 'section' AND ${table.academicYearClassId} IS NOT NULL AND ${table.sectionId} IS NOT NULL AND ${table.streamId} IS NULL     AND ${table.subjectId} IS NULL) OR
        (${table.targetType} = 'stream'  AND ${table.academicYearClassId} IS NOT NULL AND ${table.sectionId} IS NULL     AND ${table.streamId} IS NOT NULL AND ${table.subjectId} IS NULL) OR
        (${table.targetType} = 'subject' AND ${table.academicYearClassId} IS NOT NULL AND ${table.sectionId} IS NULL     AND ${table.streamId} IS NULL     AND ${table.subjectId} IS NOT NULL)
      `
    ),
  ]
)

export const exams = sqliteTable(
  "exams",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    semester: integer("semester").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("exams_id_offering_unique").on(
      table.id,
      table.academicYearClassId
    ),
    uniqueIndex("exams_class_semester_unique").on(
      table.academicYearClassId,
      table.semester
    ),
    check("exams_semester_range", sql`${table.semester} BETWEEN 1 AND 12`),
  ]
)

export const papers = sqliteTable(
  "papers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    examId: integer("exam_id").notNull(),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    subjectId: integer("subject_id").notNull(),
    examDate: text("exam_date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    maxMarks: integer("max_marks").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "papers_exam_offering_fk",
      columns: [table.examId, table.academicYearClassId],
      foreignColumns: [exams.id, exams.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "papers_subject_offering_fk",
      columns: [table.subjectId, table.academicYearClassId],
      foreignColumns: [subjects.id, subjects.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("papers_exam_subject_unique").on(table.examId, table.subjectId),
    uniqueIndex("papers_id_offering_subject_unique").on(
      table.id,
      table.academicYearClassId,
      table.subjectId
    ),
    index("papers_subject_index").on(table.subjectId),
    check("papers_max_marks_positive", sql`${table.maxMarks} > 0`),
    check("papers_time_range", sql`${table.endTime} > ${table.startTime}`),
  ]
)

export const marks = sqliteTable(
  "marks",
  {
    paperId: integer("paper_id").notNull(),
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id").notNull(),
    subjectId: integer("subject_id").notNull(),
    score: integer("score"),
    isAbsent: integer("is_absent", { mode: "boolean" })
      .notNull()
      .default(false),
    enteredBy: text("entered_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "marks_paper_enrollment_pk",
      columns: [table.paperId, table.applicationId],
    }),
    foreignKey({
      name: "marks_paper_offering_subject_fk",
      columns: [table.paperId, table.academicYearClassId, table.subjectId],
      foreignColumns: [papers.id, papers.academicYearClassId, papers.subjectId],
    }).onDelete("restrict"),
    foreignKey({
      name: "marks_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "marks_enrollment_subject_fk",
      columns: [table.applicationId, table.subjectId],
      foreignColumns: [
        enrollmentSubjects.applicationId,
        enrollmentSubjects.subjectId,
      ],
    }).onDelete("restrict"),
    index("marks_application_index").on(table.applicationId),
    check(
      "marks_value_valid",
      sql`
        (${table.isAbsent} = 1 AND ${table.score} IS NULL) OR
        (${table.isAbsent} = 0 AND ${table.score} IS NOT NULL AND ${table.score} >= 0)
      `
    ),
  ]
)

export const attendanceRecords = sqliteTable(
  "attendance_records",
  {
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    sectionId: integer("section_id").notNull(),
    attendanceDate: text("attendance_date").notNull(), // YYYY-MM-DD
    status: text("status", { enum: ["present", "absent"] })
      .notNull()
      .default("present"),
    markedBy: text("marked_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "attendance_enrollment_date_pk",
      columns: [table.applicationId, table.attendanceDate],
    }),
    foreignKey({
      name: "attendance_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "attendance_section_offering_fk",
      columns: [table.sectionId, table.academicYearClassId],
      foreignColumns: [sections.id, sections.academicYearClassId],
    }).onDelete("restrict"),
    index("attendance_section_date_index").on(
      table.sectionId,
      table.attendanceDate
    ),
  ]
)
export const resultPublications = sqliteTable("result_publications", {
  examId: integer("exam_id")
    .primaryKey()
    .references(() => exams.id, { onDelete: "restrict" }),
  publishedBy: text("published_by")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  publishedAt: text("published_at").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
})

export const studentResults = sqliteTable(
  "student_results",
  {
    examId: integer("exam_id")
      .notNull()
      .references(() => resultPublications.examId, { onDelete: "cascade" }),
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id").notNull(),
    totalScore: integer("total_score").notNull(),
    totalMaxMarks: integer("total_max_marks").notNull(),
    percentage: integer("percentage").notNull(),
    grade: text("grade").notNull(),
    passed: integer("passed", { mode: "boolean" }).notNull(),
    subjectCount: integer("subject_count").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "student_results_pk",
      columns: [table.examId, table.applicationId],
    }),
    index("student_results_application_index").on(table.applicationId),
    foreignKey({
      name: "student_results_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
  ]
)

export const studentResultSubjects = sqliteTable(
  "student_result_subjects",
  {
    examId: integer("exam_id").notNull(),
    applicationId: integer("application_id").notNull(),
    paperId: integer("paper_id")
      .notNull()
      .references(() => papers.id, { onDelete: "restrict" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "restrict" }),
    maxMarks: integer("max_marks").notNull(),
    score: integer("score"),
    isAbsent: integer("is_absent", { mode: "boolean" })
      .notNull()
      .default(false),
    percentage: integer("percentage").notNull(),
    grade: text("grade").notNull(),
    passed: integer("passed", { mode: "boolean" }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "student_result_subjects_pk",
      columns: [table.examId, table.applicationId, table.paperId],
    }),
    foreignKey({
      name: "student_result_subjects_result_fk",
      columns: [table.examId, table.applicationId],
      foreignColumns: [studentResults.examId, studentResults.applicationId],
    }).onDelete("cascade"),
    index("student_result_subjects_paper_index").on(table.paperId),
  ]
)

export const studentPromotions = sqliteTable(
  "student_promotions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceAcademicYearId: integer("source_academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "restrict" }),
    sourceAcademicYearClassId: integer("source_academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    sourceApplicationId: integer("source_application_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    decision: text("decision", {
      enum: ["promote", "repeat", "graduate"],
    }).notNull(),
    status: text("status", {
      enum: [
        "awaiting_choice",
        "choice_submitted",
        "choice_approved",
        "placed",
        "graduated",
      ],
    }).notNull(),
    targetAcademicYearId: integer("target_academic_year_id").references(
      () => academicYears.id,
      { onDelete: "restrict" }
    ),
    targetAcademicYearClassId: integer("target_academic_year_class_id").references(
      () => academicYearClasses.id,
      { onDelete: "restrict" }
    ),
    targetStreamId: integer("target_stream_id"),
    targetSectionId: integer("target_section_id"),
    targetApplicationId: integer("target_application_id").references(
      () => admissionApplications.id,
      { onDelete: "restrict" }
    ),
    placedAt: text("placed_at"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    foreignKey({
      name: "student_promotions_source_enrollment_fk",
      columns: [table.sourceApplicationId, table.sourceAcademicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "student_promotions_target_stream_fk",
      columns: [table.targetStreamId, table.targetAcademicYearClassId],
      foreignColumns: [streams.id, streams.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "student_promotions_target_section_fk",
      columns: [table.targetSectionId, table.targetAcademicYearClassId],
      foreignColumns: [sections.id, sections.academicYearClassId],
    }).onDelete("restrict"),
    uniqueIndex("student_promotions_source_application_unique").on(
      table.sourceApplicationId
    ),
    uniqueIndex("student_promotions_target_application_unique").on(
      table.targetApplicationId
    ),
    index("student_promotions_source_year_index").on(
      table.sourceAcademicYearId
    ),
    index("student_promotions_user_index").on(table.userId),
  ]
)

export const studentPromotionSubjects = sqliteTable(
  "student_promotion_subjects",
  {
    promotionId: integer("promotion_id")
      .notNull()
      .references(() => studentPromotions.id, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({
      name: "student_promotion_subjects_pk",
      columns: [table.promotionId, table.subjectId],
    }),
    index("student_promotion_subjects_subject_index").on(table.subjectId),
  ]
)

export const admitCardExceptions = sqliteTable(
  "admit_card_exceptions",
  {
    examId: integer("exam_id").notNull(),
    applicationId: integer("application_id").notNull(),
    academicYearClassId: integer("academic_year_class_id")
      .notNull()
      .references(() => academicYearClasses.id, { onDelete: "restrict" }),
    status: text("status", {
      enum: ["pending", "approved", "rejected"],
    })
      .notNull()
      .default("pending"),
    reason: text("reason").notNull(),
    decisionNote: text("decision_note").notNull().default(""),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    reviewedBy: text("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: text("reviewed_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "admit_card_exceptions_pk",
      columns: [table.examId, table.applicationId],
    }),
    foreignKey({
      name: "admit_card_exceptions_exam_offering_fk",
      columns: [table.examId, table.academicYearClassId],
      foreignColumns: [exams.id, exams.academicYearClassId],
    }).onDelete("restrict"),
    foreignKey({
      name: "admit_card_exceptions_enrollment_offering_fk",
      columns: [table.applicationId, table.academicYearClassId],
      foreignColumns: [
        enrollments.applicationId,
        enrollments.academicYearClassId,
      ],
    }).onDelete("restrict"),
    index("admit_card_exceptions_status_index").on(table.status),
    check(
      "admit_card_exceptions_status_valid",
      sql`${table.status} IN ('pending', 'approved', 'rejected')`
    ),
  ]
)