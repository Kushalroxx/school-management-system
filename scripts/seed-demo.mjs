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
          {
            subjectCode: "CS",
            stream: null,
            date: "2026-09-19",
            startTime: "09:00",
            endTime: "12:00",
            maxMarks: 70,
          },
          {
            subjectCode: "ECO",
            stream: "Commerce",
            date: "2026-09-19",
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

const demoGradeScale = [
  { grade: "A+", minPercentage: 90 },
  { grade: "A", minPercentage: 80 },
  { grade: "B+", minPercentage: 70 },
  { grade: "B", minPercentage: 60 },
  { grade: "C", minPercentage: 50 },
  { grade: "D", minPercentage: 40 },
  { grade: "E", minPercentage: 0 },
]

const demoTeacherPasswordHash = await hashPassword(demoTeacher.password)
const demoStudentPasswordHash = await hashPassword(demoStudentPassword)

const demoScoreProfiles = {
  "student1@example.com": { base: 88, spread: 4 },
  "student2@example.com": { base: 78, spread: 4 },
  "student3@example.com": { base: 68, spread: 4 },
  "student4@example.com": { base: 58, spread: 4 },
}

function demoScoreFor(student, paperIndex, maxMarks) {
  const profile = demoScoreProfiles[student.email]
  const offset = [0, -profile.spread, profile.spread][paperIndex % 3]
  const percentage = Math.max(50, Math.min(95, profile.base + offset))
  return Math.min(
    maxMarks,
    Math.max(1, Math.round((maxMarks * percentage) / 100))
  )
}

function isoDateInKolkata(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(date)
}

function recentSchoolDays(count) {
  const days = []
  const cursor = new Date()
  while (days.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() - 1)
    const iso = isoDateInKolkata(cursor)
    const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay()
    if (weekday !== 0 && weekday !== 6) {
      days.push(iso)
    }
  }
  return days
}

const demoAttendanceDays = recentSchoolDays(6)
const demoAbsenceDays = {
  "student1@example.com": [2],
  "student2@example.com": [],
  "student3@example.com": [4],
  "student4@example.com": [1],
}

const demoNotices = [
  {
    targetType: "school",
    title: "Welcome to the 2026-27 academic year",
    body: "Classes begin on 1 April 2026. Please check the notice board and your dashboard for updates throughout the term.",
  },
  {
    targetType: "class",
    className: "Class 11",
    title: "Class 11 semester 1 exam schedule published",
    body: "The semester 1 papers run from 14 September to 21 September 2026. Review your admit card and subject schedule before the exams.",
  },
  {
    targetType: "section",
    className: "Class 11",
    sectionName: "A",
    title: "Section A parent-teacher meeting",
    body: "The parent-teacher meeting for Class 11 Section A is on Saturday, 22 August 2026 at 10:00 AM in the school auditorium.",
  },
  {
    targetType: "stream",
    className: "Class 11",
    streamName: "Science",
    title: "Science practical lab schedule",
    body: "Science practical sessions are held every Tuesday and Thursday afternoon in the Physics and Chemistry labs. Bring your lab record book.",
  },
  {
    targetType: "subject",
    className: "Class 11",
    subjectCode: "PHY",
    title: "Physics formula sheet",
    body: "A formula sheet for the semester 1 Physics paper is available from the subject teacher. Practice numerical problems from chapters 1 to 4.",
  },
]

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
  grade_scale,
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
  ${sqlString(JSON.stringify(demoGradeScale))},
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
  grade_scale = excluded.grade_scale,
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

for (const offering of demoOfferings) {
  const baseFeePaise = offering.className === "Class 11" ? 150_000 : 180_000

  for (const semester of [1, 2]) {
    statements.push(`INSERT OR IGNORE INTO fee_structures (
  academic_year_class_id,
  semester,
  stream_id,
  subject_id,
  amount_paise,
  created_at
)
SELECT
  ayc.id,
  ${semester},
  NULL,
  NULL,
  ${baseFeePaise},
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)});`)

    for (const streamName of offering.streams) {
      statements.push(`INSERT OR IGNORE INTO fee_structures (
  academic_year_class_id,
  semester,
  stream_id,
  subject_id,
  amount_paise,
  created_at
)
SELECT
  ayc.id,
  ${semester},
  st.id,
  NULL,
  30000,
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN streams st ON st.academic_year_class_id = ayc.id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)})
  AND lower(st.name) = lower(${sqlString(streamName)});`)
    }

    for (const subject of offering.subjects) {
      const subjectStreamJoin = subject.stream
        ? "JOIN streams st ON st.id = subj.stream_id"
        : ""
      const subjectStreamCondition = subject.stream
        ? `AND lower(st.name) = lower(${sqlString(subject.stream)})`
        : "AND subj.stream_id IS NULL"

      statements.push(`INSERT OR IGNORE INTO fee_structures (
  academic_year_class_id,
  semester,
  stream_id,
  subject_id,
  amount_paise,
  created_at
)
SELECT
  ayc.id,
  ${semester},
  NULL,
  subj.id,
  5000,
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN subjects subj ON subj.academic_year_class_id = ayc.id
${subjectStreamJoin}
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)})
  AND subj.code = ${sqlString(subject.code)}
  ${subjectStreamCondition};`)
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

for (const student of demoStudents) {
  const absentDays = demoAbsenceDays[student.email] ?? []
  for (const [dayIndex, attendanceDate] of demoAttendanceDays.entries()) {
    const status = absentDays.includes(dayIndex) ? "absent" : "present"
    statements.push(`INSERT INTO attendance_records (
  application_id,
  academic_year_class_id,
  section_id,
  attendance_date,
  status,
  marked_by,
  created_at,
  updated_at
)
SELECT
  e.application_id,
  e.academic_year_class_id,
  e.section_id,
  ${sqlString(attendanceDate)},
  ${sqlString(status)},
  ${sqlString(demoTeacher.id)},
  ${sqlString(now)},
  ${sqlString(now)}
FROM enrollments e
JOIN users u ON u.id = e.user_id
JOIN academic_year_classes ayc ON ayc.id = e.academic_year_class_id
JOIN academic_years ay ON ay.id = ayc.academic_year_id
WHERE lower(u.email) = lower(${sqlString(student.email)})
  AND ay.label = ${sqlString(demoYear.label)}
ON CONFLICT(application_id, attendance_date) DO UPDATE SET
  status = excluded.status,
  marked_by = excluded.marked_by,
  updated_at = excluded.updated_at;`)
  }
}

let seededMarkCount = 0
let leftForTeacherMarkCount = 0
for (const offering of demoOfferings) {
  for (const exam of offering.exams) {
    for (const [paperIndex, paper] of exam.papers.entries()) {
      for (const student of demoStudents) {
        if (student.className !== offering.className) continue
        if (!student.subjects.includes(paper.subjectCode)) continue
        if (paper.stream && student.streamName !== paper.stream) continue
        if (
          paper.subjectCode === demoTeacher.assignment.subjectCode &&
          student.className === demoTeacher.assignment.className &&
          student.sectionName === demoTeacher.assignment.sectionName
        ) {
          leftForTeacherMarkCount += 1
          continue
        }
        const score = demoScoreFor(student, paperIndex, paper.maxMarks)
        statements.push(`INSERT INTO marks (
  paper_id,
  application_id,
  academic_year_class_id,
  subject_id,
  score,
  is_absent,
  entered_by,
  updated_by,
  created_at,
  updated_at
)
SELECT
  p.id,
  e.application_id,
  p.academic_year_class_id,
  p.subject_id,
  ${score},
  0,
  ${sqlString(demoTeacher.id)},
  ${sqlString(demoTeacher.id)},
  ${sqlString(now)},
  ${sqlString(now)}
FROM papers p
JOIN exams ex ON ex.id = p.exam_id
JOIN academic_year_classes ayc ON ayc.id = p.academic_year_class_id
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
JOIN subjects subj ON subj.id = p.subject_id
JOIN enrollments e ON e.academic_year_class_id = p.academic_year_class_id
JOIN users u ON u.id = e.user_id
WHERE ay.label = ${sqlString(demoYear.label)}
  AND lower(c.name) = lower(${sqlString(offering.className)})
  AND ex.semester = ${exam.semester}
  AND subj.code = ${sqlString(paper.subjectCode)}
  AND lower(u.email) = lower(${sqlString(student.email)})
ON CONFLICT(paper_id, application_id) DO UPDATE SET
  score = excluded.score,
  is_absent = excluded.is_absent,
  updated_by = excluded.updated_by,
  updated_at = excluded.updated_at;`)
        seededMarkCount += 1
      }
    }
  }
}

for (const notice of demoNotices) {
  const from = ["academic_years ay"]
  const where = [
    `ay.label = ${sqlString(demoYear.label)}`,
    "EXISTS (SELECT 1 FROM users WHERE role = 'admin')",
    `NOT EXISTS (
    SELECT 1
    FROM notices existing
    WHERE existing.academic_year_id = ay.id
      AND existing.title = ${sqlString(notice.title)}
  )`,
  ]
  let scope
  if (notice.targetType === "school") {
    scope = ["NULL", "NULL", "NULL", "NULL"]
  } else {
    from.push("JOIN academic_year_classes ayc ON ayc.academic_year_id = ay.id")
    from.push("JOIN classes c ON c.id = ayc.class_id")
    where.push(`lower(c.name) = lower(${sqlString(notice.className)})`)
    if (notice.targetType === "class") {
      scope = ["ayc.id", "NULL", "NULL", "NULL"]
    } else if (notice.targetType === "section") {
      from.push("JOIN sections sec ON sec.academic_year_class_id = ayc.id")
      where.push(`lower(sec.name) = lower(${sqlString(notice.sectionName)})`)
      scope = ["ayc.id", "sec.id", "NULL", "NULL"]
    } else if (notice.targetType === "stream") {
      from.push("JOIN streams st ON st.academic_year_class_id = ayc.id")
      where.push(`lower(st.name) = lower(${sqlString(notice.streamName)})`)
      scope = ["ayc.id", "NULL", "st.id", "NULL"]
    } else if (notice.targetType === "subject") {
      from.push("JOIN subjects subj ON subj.academic_year_class_id = ayc.id")
      where.push(`subj.code = ${sqlString(notice.subjectCode)}`)
      scope = ["ayc.id", "NULL", "NULL", "subj.id"]
    }
  }

  const selectValues = [
    "ay.id",
    sqlString(notice.targetType),
    ...scope,
    sqlString(notice.title),
    sqlString(notice.body),
    "(SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1)",
    sqlString(now),
  ]

  statements.push(`INSERT INTO notices (
  academic_year_id,
  target_type,
  academic_year_class_id,
  section_id,
  stream_id,
  subject_id,
  title,
  body,
  created_by,
  created_at
)
SELECT
  ${selectValues.join(",\n  ")}
FROM ${from.join("\n")}
WHERE ${where.join("\n  AND ")};`)
}

const nextDemoYear = {
  label: "2027-28",
  startDate: "2027-04-01",
  endDate: "2028-03-31",
}

const nextYearSubjects = [
  { code: "ENG", name: "English Core", category: "language", stream: null },
  { code: "PHY", name: "Physics", category: "compulsory", stream: "Science" },
  { code: "CHEM", name: "Chemistry", category: "compulsory", stream: "Science" },
  { code: "MATH", name: "Mathematics", category: "elective", stream: "Science" },
  { code: "CS", name: "Computer Science", category: "elective", stream: "Science" },
  { code: "ACC", name: "Accountancy", category: "compulsory", stream: "Commerce" },
  { code: "BST", name: "Business Studies", category: "compulsory", stream: "Commerce" },
  { code: "ECO", name: "Economics", category: "elective", stream: "Commerce" },
]

statements.push(`INSERT OR IGNORE INTO academic_years (
  label,
  start_date,
  end_date,
  is_active,
  created_at,
  updated_at
) VALUES (
  ${sqlString(nextDemoYear.label)},
  ${sqlString(nextDemoYear.startDate)},
  ${sqlString(nextDemoYear.endDate)},
  0,
  ${sqlString(now)},
  ${sqlString(now)}
);`)

statements.push(`INSERT OR IGNORE INTO academic_year_classes (
  academic_year_id,
  class_id,
  streams_enabled,
  created_at
)
SELECT
  ay.id,
  c.id,
  1,
  ${sqlString(now)}
FROM academic_years ay
JOIN classes c ON lower(c.name) = lower('Class 12')
WHERE ay.label = ${sqlString(nextDemoYear.label)};`)

for (const streamName of ["Science", "Commerce"]) {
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
WHERE ay.label = ${sqlString(nextDemoYear.label)}
  AND lower(c.name) = lower('Class 12');`)
}

for (const sectionName of ["A", "B"]) {
  statements.push(`INSERT OR IGNORE INTO sections (
  academic_year_class_id,
  name,
  seat_limit,
  created_at
)
SELECT
  ayc.id,
  ${sqlString(sectionName)},
  40,
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(nextDemoYear.label)}
  AND lower(c.name) = lower('Class 12');`)
}

for (const subject of nextYearSubjects) {
  const streamIdSql = subject.stream
    ? `(
    SELECT st.id
    FROM streams st
    WHERE st.academic_year_class_id = ayc.id
      AND lower(st.name) = lower(${sqlString(subject.stream)})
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
WHERE ay.label = ${sqlString(nextDemoYear.label)}
  AND lower(c.name) = lower('Class 12');`)
}

statements.push(`INSERT INTO board_rules (
  academic_year_class_id,
  board_name,
  semester_count,
  minimum_languages,
  minimum_compulsory,
  minimum_electives,
  pass_percentage,
  grade_scale,
  combination_notes,
  updated_at
)
SELECT
  ayc.id,
  'CBSE',
  2,
  1,
  2,
  1,
  33,
  ${sqlString(JSON.stringify(demoGradeScale))},
  'Demo rule for the 2027-28 Class 12 promotion target.',
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(nextDemoYear.label)}
  AND lower(c.name) = lower('Class 12')
ON CONFLICT(academic_year_class_id) DO UPDATE SET
  board_name = excluded.board_name,
  semester_count = excluded.semester_count,
  minimum_languages = excluded.minimum_languages,
  minimum_compulsory = excluded.minimum_compulsory,
  minimum_electives = excluded.minimum_electives,
  pass_percentage = excluded.pass_percentage,
  grade_scale = excluded.grade_scale,
  combination_notes = excluded.combination_notes,
  updated_at = excluded.updated_at;`)

for (const semester of [1, 2]) {
  statements.push(`INSERT OR IGNORE INTO fee_structures (
  academic_year_class_id,
  semester,
  stream_id,
  subject_id,
  amount_paise,
  created_at
)
SELECT
  ayc.id,
  ${semester},
  NULL,
  NULL,
  180000,
  ${sqlString(now)}
FROM academic_year_classes ayc
JOIN academic_years ay ON ay.id = ayc.academic_year_id
JOIN classes c ON c.id = ayc.class_id
WHERE ay.label = ${sqlString(nextDemoYear.label)}
  AND lower(c.name) = lower('Class 12');`)
}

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
console.log("Demo academic, attendance, marks and notice data ready (local D1 only):")
console.log(
  `  Academic year: ${demoYear.label} (next-year target ${nextDemoYear.label} ready for Year end)`
)
console.log(
  `  Classes:       ${demoClasses.map((item) => item.name).join(listSeparator)}`
)
console.log(`  Exams:         ${examSummary.join("; ")}`)
console.log("  Sections:      Class 11 A/B, Class 12 A")
console.log(
  `  Attendance:    ${demoAttendanceDays.length} recent school days x ${demoStudents.length} students (today left unmarked)`
)
console.log(
  `  Marks:         ${seededMarkCount} seeded; ${leftForTeacherMarkCount} Physics Section A entries left for the teacher`
)
console.log(
  `  Notices:       ${demoNotices.length} targeted samples (requires the seeded admin account)`
)
console.log(
  `  Teacher login: ${demoTeacher.email} / ${demoTeacher.password} (Physics, Class 11 Section A)`
)
console.log(
  `  Student login: ${demoStudents.map((student) => student.email).join(", ")} / ${demoStudentPassword}`
)
console.log("  Open:          /admin/academic-setup/exams, /admin/marks, /admin/results")
console.log("                 /teacher/marks, /teacher/dashboard, /student/dashboard")
