import { hashPassword } from "better-auth/crypto"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo data in production.")
  process.exit(1)
}

const now = new Date().toISOString()
const nowSeconds = Math.floor(Date.now() / 1000)
const listSeparator = ", "

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`
}

const demoYear = {
  label: "2026-27",
  startDate: "2026-04-01",
  endDate: "2027-03-31",
}

const demoClasses = [
  { name: "Class 11", sortOrder: 11 },
  { name: "Class 12", sortOrder: 12 },
]

const demoOfferings = [
  {
    className: "Class 11",
    streamsEnabled: true,
    streams: ["Science", "Commerce"],
    sections: [
      { name: "A", seatLimit: 40 },
      { name: "B", seatLimit: 40 },
    ],
    rule: {
      boardName: "CBSE",
      semesterCount: 2,
      minimumLanguages: 1,
      minimumCompulsory: 2,
      minimumElectives: 1,
      passPercentage: 33,
      combinationNotes:
        "Demo rule: choose one language, the compulsory subjects for the stream and at least one elective.",
    },
    subjects: [
      {
        code: "ENG",
        name: "English Core",
        category: "language",
        stream: null,
      },
      {
        code: "CS",
        name: "Computer Science",
        category: "elective",
        stream: null,
      },
      {
        code: "PHY",
        name: "Physics",
        category: "compulsory",
        stream: "Science",
      },
      {
        code: "CHEM",
        name: "Chemistry",
        category: "compulsory",
        stream: "Science",
      },
      {
        code: "MATH",
        name: "Mathematics",
        category: "elective",
        stream: "Science",
      },
      {
        code: "ACC",
        name: "Accountancy",
        category: "compulsory",
        stream: "Commerce",
      },
      {
        code: "BST",
        name: "Business Studies",
        category: "compulsory",
        stream: "Commerce",
      },
      {
        code: "ECO",
        name: "Economics",
        category: "elective",
        stream: "Commerce",
      },
    ],
    exams: [
      {
        semester: 1,
        papers: [
          {
            subjectCode: "ENG",
            stream: null,
            date: "2026-09-14",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 80,
          },
          {
            subjectCode: "PHY",
            stream: "Science",
            date: "2026-09-16",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 70,
          },
          {
            subjectCode: "CHEM",
            stream: "Science",
            date: "2026-09-18",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 70,
          },
          {
            subjectCode: "MATH",
            stream: "Science",
            date: "2026-09-21",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 80,
          },
          {
            subjectCode: "ACC",
            stream: "Commerce",
            date: "2026-09-15",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 80,
          },
          {
            subjectCode: "BST",
            stream: "Commerce",
            date: "2026-09-17",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 80,
          },
        ],
      },
      { semester: 2, papers: [] },
    ],
  },
  {
    className: "Class 12",
    streamsEnabled: false,
    streams: [],
    sections: [{ name: "A", seatLimit: 40 }],
    rule: {
      boardName: "CBSE",
      semesterCount: 2,
      minimumLanguages: 1,
      minimumCompulsory: 2,
      minimumElectives: 1,
      passPercentage: 33,
      combinationNotes:
        "Demo rule for testing a class without a configured exam.",
    },
    subjects: [
      {
        code: "ENG",
        name: "English Core",
        category: "language",
        stream: null,
      },
      {
        code: "PHY",
        name: "Physics",
        category: "compulsory",
        stream: null,
      },
      {
        code: "CHEM",
        name: "Chemistry",
        category: "compulsory",
        stream: null,
      },
      {
        code: "MATH",
        name: "Mathematics",
        category: "elective",
        stream: null,
      },
    ],
    exams: [],
  },
]

const demoTeacher = {
  id: "demo-user-teacher",
  name: "Priya Sharma",
  email: "teacher@example.com",
  username: "teacher",
  password: "Teacher@123456",
  employeeCode: "T-DEMO-01",
  assignment: {
    className: "Class 11",
    sectionName: "A",
    subjectCode: "PHY",
    streamName: "Science",
  },
}

const demoStudentPassword = "Student@123456"

const demoStudents = [
  {
    id: "demo-user-student-1",
    name: "Aarav Mehta",
    email: "student1@example.com",
    username: "student1",
    studentNumber: "STU-2026-9001",
    className: "Class 11",
    sectionName: "A",
    streamName: "Science",
    subjects: ["ENG", "PHY", "CHEM", "MATH"],
    dateOfBirth: "2009-05-14",
    gender: "male",
    guardianName: "Rohan Mehta",
    guardianPhone: "+91 9876543210",
    address: "12 Lake View Road, Bengaluru",
    previousSchool: "Green Valley School",
  },
  {
    id: "demo-user-student-2",
    name: "Diya Rao",
    email: "student2@example.com",
    username: "student2",
    studentNumber: "STU-2026-9002",
    className: "Class 11",
    sectionName: "A",
    streamName: "Science",
    subjects: ["ENG", "PHY", "CHEM", "CS"],
    dateOfBirth: "2009-08-22",
    gender: "female",
    guardianName: "Meera Rao",
    guardianPhone: "+91 9876543211",
    address: "44 Park Street, Bengaluru",
    previousSchool: "Sunrise Public School",
  },
  {
    id: "demo-user-student-3",
    name: "Kabir Singh",
    email: "student3@example.com",
    username: "student3",
    studentNumber: "STU-2026-9003",
    className: "Class 11",
    sectionName: "A",
    streamName: "Commerce",
    subjects: ["ENG", "ACC", "BST", "ECO"],
    dateOfBirth: "2009-02-09",
    gender: "male",
    guardianName: "Harpreet Singh",
    guardianPhone: "+91 9876543212",
    address: "8 Market Road, Bengaluru",
    previousSchool: "City Model School",
  },
  {
    id: "demo-user-student-4",
    name: "Isha Verma",
    email: "student4@example.com",
    username: "student4",
    studentNumber: "STU-2026-9004",
    className: "Class 11",
    sectionName: "B",
    streamName: "Science",
    subjects: ["ENG", "PHY", "CHEM", "MATH"],
    dateOfBirth: "2009-11-30",
    gender: "female",
    guardianName: "Anil Verma",
    guardianPhone: "+91 9876543213",
    address: "27 Hill Avenue, Bengaluru",
    previousSchool: "Green Valley School",
  },
]

const demoTeacherPasswordHash = await hashPassword(demoTeacher.password)
const demoStudentPasswordHash = await hashPassword(demoStudentPassword)

const statements = [
  `INSERT OR IGNORE INTO academic_years (
    label,
    start_date,
    end_date,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    ${sqlString(demoYear.label)},
    ${sqlString(demoYear.startDate)},
    ${sqlString(demoYear.endDate)},
    0,
    ${sqlString(now)},
    ${sqlString(now)}
  );`,
  `UPDATE academic_years
  SET is_active = 1, updated_at = ${sqlString(now)}
  WHERE label = ${sqlString(demoYear.label)}
    AND NOT EXISTS (
      SELECT 1
      FROM academic_years
      WHERE is_active = 1 AND label <> ${sqlString(demoYear.label)}
    );`,
]

for (const schoolClass of demoClasses) {
  statements.push(`INSERT OR IGNORE INTO classes (name, sort_order, created_at)
VALUES (
  ${sqlString(schoolClass.name)},
  ${schoolClass.sortOrder},
  ${sqlString(now)}
);`)
}

for (const offering of demoOfferings) {
  statements.push(`INSERT OR IGNORE INTO academic_year_classes (
  academic_year_id,
  class_id,
  streams_enabled,
  created_at
)
SELECT
  ay.id,
  c.id,
  ${offering.streamsEnabled ? 1 : 0},
  ${sqlString(now)}
FROM academic_years ay
JOIN classes c ON lower(c.name) = lower(${sqlString(offering.className)})
WHERE ay.label = ${sqlString(demoYear.label)};`)

  for (const streamName of offering.streams) {
    statements.push(`INSERT OR IGNORE INTO streams (
  academic_year_class_id,
  name,
  created_at
)
SELECT
  ayc.id,
  ${sqlString(streamName)},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)});`)
  }

  for (const section of offering.sections) {
    statements.push(`INSERT OR IGNORE INTO sections (
  academic_year_class_id,
  name,
  seat_limit,
  created_at
)
SELECT
  ayc.id,
  ${sqlString(section.name)},
  ${section.seatLimit},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)});`)
  }

  for (const subject of offering.subjects) {
    const streamIdSql = subject.stream
      ? `(
    SELECT s.id
    FROM streams s
    WHERE s.academic_year_class_id = ayc.id
      AND lower(s.name) = lower(${sqlString(subject.stream)})
    LIMIT 1
  )`
      : "NULL"

    statements.push(`INSERT OR IGNORE INTO subjects (
  academic_year_class_id,
  stream_id,
  code,
  name,
  category,
  created_at
)
SELECT
  ayc.id,
  ${streamIdSql},
  ${sqlString(subject.code)},
  ${sqlString(subject.name)},
  ${sqlString(subject.category)},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)});`)
  }

  statements.push(`INSERT INTO board_rules (
  academic_year_class_id,
  board_name,
  semester_count,
  minimum_languages,
  minimum_compulsory,
  minimum_electives,
  pass_percentage,
  combination_notes,
  updated_at
)
SELECT
  ayc.id,
  ${sqlString(offering.rule.boardName)},
  ${offering.rule.semesterCount},
  ${offering.rule.minimumLanguages},
  ${offering.rule.minimumCompulsory},
  ${offering.rule.minimumElectives},
  ${offering.rule.passPercentage},
  ${sqlString(offering.rule.combinationNotes)},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)})
ON CONFLICT(academic_year_class_id) DO UPDATE SET
  board_name = excluded.board_name,
  semester_count = excluded.semester_count,
  minimum_languages = excluded.minimum_languages,
  minimum_compulsory = excluded.minimum_compulsory,
  minimum_electives = excluded.minimum_electives,
  pass_percentage = excluded.pass_percentage,
  combination_notes = excluded.combination_notes,
  updated_at = excluded.updated_at;`)

  for (const exam of offering.exams) {
    statements.push(`INSERT OR IGNORE INTO exams (
  academic_year_class_id,
  semester,
  created_at,
  updated_at
)
SELECT
  ayc.id,
  ${exam.semester},
  ${sqlString(now)},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)});`)

    for (const paper of exam.papers) {
      const streamJoin = paper.stream
        ? `JOIN streams st
    ON st.id = subj.stream_id
   AND st.academic_year_class_id = e.academic_year_class_id
   AND lower(st.name) = lower(${sqlString(paper.stream)})`
        : ""
      const streamCondition = paper.stream ? "" : "AND subj.stream_id IS NULL"

      statements.push(`INSERT OR IGNORE INTO papers (
  exam_id,
  academic_year_class_id,
  subject_id,
  exam_date,
  start_time,
  end_time,
  max_marks,
  created_at
)
SELECT
  e.id,
  e.academic_year_class_id,
  subj.id,
  ${sqlString(paper.date)},
  ${sqlString(paper.startTime)},
  ${sqlString(paper.endTime)},
  ${paper.maxMarks},
  ${sqlString(now)}
FROM exams e
JOIN academic_year_classes ayc ON ayc.id = e.academic_year_class_id
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN subjects subj
  ON subj.academic_year_class_id = e.academic_year_class_id
 AND subj.code = ${sqlString(paper.subjectCode)}
 ${streamCondition}
${streamJoin}
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)})
  AND e.semester = ${exam.semester}
LIMIT 1;`)
    }
  }
}

const demoUsers = [
  { ...demoTeacher, role: "teacher" },
  ...demoStudents.map((student) => ({ ...student, role: "student" })),
]

for (const user of demoUsers) {
  statements.push(`INSERT INTO users (
  id,
  name,
  email,
  email_verified,
  image,
  username,
  display_username,
  role,
  banned,
  ban_reason,
  ban_expires,
  created_at,
  updated_at
) VALUES (
  ${sqlString(user.id)},
  ${sqlString(user.name)},
  ${sqlString(user.email)},
  1,
  NULL,
  ${sqlString(user.username)},
  ${sqlString(user.username)},
  ${sqlString(user.role)},
  0,
  NULL,
  NULL,
  ${nowSeconds},
  ${nowSeconds}
)
ON CONFLICT(email) DO UPDATE SET
  name = excluded.name,
  username = excluded.username,
  display_username = excluded.display_username,
  role = excluded.role,
  email_verified = 1,
  banned = 0,
  ban_reason = NULL,
  ban_expires = NULL,
  updated_at = excluded.updated_at;`)

  const passwordHash =
    user.role === "teacher" ? demoTeacherPasswordHash : demoStudentPasswordHash
  statements.push(`INSERT INTO auth_accounts (
  id,
  account_id,
  provider_id,
  user_id,
  password,
  created_at,
  updated_at
)
SELECT
  ${sqlString(`demo-account-${user.username}`)},
  u.id,
  'credential',
  u.id,
  ${sqlString(passwordHash)},
  ${nowSeconds},
  ${nowSeconds}
FROM users u
WHERE lower(u.email) = lower(${sqlString(user.email)})
ON CONFLICT(provider_id, account_id) DO UPDATE SET
  password = excluded.password,
  updated_at = excluded.updated_at;`)
}

statements.push(`INSERT INTO teachers (user_id, employee_code, created_at)
SELECT u.id, ${sqlString(demoTeacher.employeeCode)}, ${sqlString(now)}
FROM users u
WHERE lower(u.email) = lower(${sqlString(demoTeacher.email)})
ON CONFLICT(user_id) DO UPDATE SET
  employee_code = excluded.employee_code;`)

for (const student of demoStudents) {
  statements.push(`INSERT INTO students (user_id, student_number, created_at)
SELECT u.id, ${sqlString(student.studentNumber)}, ${sqlString(now)}
FROM users u
WHERE lower(u.email) = lower(${sqlString(student.email)})
ON CONFLICT(user_id) DO UPDATE SET
  student_number = excluded.student_number;`)

  statements.push(`INSERT INTO admission_applications (
  user_id,
  academic_year_class_id,
  stream_id,
  date_of_birth,
  gender,
  guardian_name,
  guardian_phone,
  address,
  previous_school,
  photo_key,
  status,
  admin_message,
  reviewed_by,
  created_at,
  updated_at,
  revision
)
SELECT
  u.id,
  ayc.id,
  (
    SELECT st.id
    FROM streams st
    WHERE st.academic_year_class_id = ayc.id
      AND lower(st.name) = lower(${sqlString(student.streamName)})
    LIMIT 1
  ),
  ${sqlString(student.dateOfBirth)},
  ${sqlString(student.gender)},
  ${sqlString(student.guardianName)},
  ${sqlString(student.guardianPhone)},
  ${sqlString(student.address)},
  ${sqlString(student.previousSchool)},
  ${sqlString(`demo/${student.username}.svg`)},
  'approved',
  '',
  NULL,
  ${sqlString(now)},
  ${sqlString(now)},
  0
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN users u ON lower(u.email) = lower(${sqlString(student.email)})
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(student.className)})
ON CONFLICT(user_id, academic_year_class_id) DO UPDATE SET
  stream_id = excluded.stream_id,
  date_of_birth = excluded.date_of_birth,
  gender = excluded.gender,
  guardian_name = excluded.guardian_name,
  guardian_phone = excluded.guardian_phone,
  address = excluded.address,
  previous_school = excluded.previous_school,
  status = 'approved',
  admin_message = '',
  updated_at = excluded.updated_at;`)

  statements.push(`INSERT INTO enrollments (
  application_id,
  user_id,
  academic_year_class_id,
  section_id,
  stream_id,
  roll_number,
  created_at
)
SELECT
  a.id,
  a.user_id,
  a.academic_year_class_id,
  s.id,
  a.stream_id,
  printf('%03d', coalesce((
    SELECT max(cast(e.roll_number as integer))
    FROM enrollments e
    WHERE e.section_id = s.id
  ), 0) + 1),
  ${sqlString(now)}
FROM admission_applications a
JOIN users u ON u.id = a.user_id
JOIN academic_year_classes ayc ON ayc.id = a.academic_year_class_id
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN sections s ON s.academic_year_class_id = a.academic_year_class_id
WHERE lower(u.email) = lower(${sqlString(student.email)})
  AND ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(student.className)})
  AND lower(s.name) = lower(${sqlString(student.sectionName)})
ON CONFLICT(application_id) DO UPDATE SET
  section_id = excluded.section_id,
  stream_id = excluded.stream_id;`)

  for (const subjectCode of student.subjects) {
    statements.push(`INSERT OR IGNORE INTO enrollment_subjects (
  application_id,
  academic_year_class_id,
  subject_id
)
SELECT
  a.id,
  a.academic_year_class_id,
  subj.id
FROM admission_applications a
JOIN users u ON u.id = a.user_id
JOIN academic_year_classes ayc ON ayc.id = a.academic_year_class_id
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN subjects subj
  ON subj.academic_year_class_id = a.academic_year_class_id
 AND subj.code = ${sqlString(subjectCode)}
 AND (subj.stream_id IS NULL OR subj.stream_id = a.stream_id)
WHERE lower(u.email) = lower(${sqlString(student.email)})
  AND ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(student.className)});`)
  }
}

const teacherAssignment = demoTeacher.assignment
statements.push(`INSERT OR IGNORE INTO teacher_assignments (
  teacher_id,
  section_id,
  subject_id,
  academic_year_class_id,
  created_at
)
SELECT
  t.id,
  s.id,
  subj.id,
  ayc.id,
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN sections s ON s.academic_year_class_id = ayc.id
JOIN subjects subj ON subj.academic_year_class_id = ayc.id
JOIN streams st ON st.id = subj.stream_id
JOIN users u ON lower(u.email) = lower(${sqlString(demoTeacher.email)})
JOIN teachers t ON t.user_id = u.id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(teacherAssignment.className)})
  AND lower(s.name) = lower(${sqlString(teacherAssignment.sectionName)})
  AND subj.code = ${sqlString(teacherAssignment.subjectCode)}
  AND lower(st.name) = lower(${sqlString(teacherAssignment.streamName)});`)

const sql = statements.join("\n\n") + "\n"
const tempFile = path.join(
  os.tmpdir(),
  `sms-seed-demo-${process.pid}-${Date.now()}.sql`
)
const wranglerBin = path.resolve(
  process.cwd(),
  "node_modules",
  "wrangler",
  "bin",
  "wrangler.js"
)

fs.writeFileSync(tempFile, sql, "utf8")

try {
  execFileSync(
    process.execPath,
    [
      wranglerBin,
      "d1",
      "execute",
      "DB",
      "--local",
      ...process.argv.slice(2),
      "--file",
      tempFile,
    ],
    { stdio: "inherit" }
  )
} finally {
  fs.rmSync(tempFile, { force: true })
}

const examSummary = demoOfferings.flatMap((offering) =>
  offering.exams.map(
    (exam) =>
      `${offering.className}, semester ${exam.semester} (${exam.papers.length} ${
        exam.papers.length === 1 ? "paper" : "papers"
      })`
  )
)

console.log("")
console.log("Demo academic and exam setup data ready (local D1 only):")
console.log(`  Academic year: ${demoYear.label}`)
console.log(
  `  Classes:       ${demoClasses.map((item) => item.name).join(listSeparator)}`
)
console.log(`  Exams:         ${examSummary.join("; ")}`)
console.log("  Sections:      Class 11 A/B, Class 12 A")
console.log(
  `  Teacher login: ${demoTeacher.email} / ${demoTeacher.password} (Physics, Class 11 Section A)`
)
console.log(
  `  Student login: ${demoStudents.map((student) => student.email).join(", ")} / ${demoStudentPassword}`
)
console.log("  Open:          /admin/academic-setup/exams, /admin/marks")
console.log("                 /teacher/marks, /student/exams")
