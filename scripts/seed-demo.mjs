import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo data in production.")
  process.exit(1)
}

const now = new Date().toISOString()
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
    [wranglerBin, "d1", "execute", "DB", "--local", "--file", tempFile],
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
console.log("  Open:          /admin/academic-setup/exams")
