import { sql } from "drizzle-orm"
import {
  check,
  foreignKey,
  index,
  integer,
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
    index("papers_subject_index").on(table.subjectId),
    check("papers_max_marks_positive", sql`${table.maxMarks} > 0`),
    check("papers_time_range", sql`${table.endTime} > ${table.startTime}`),
  ]
)
