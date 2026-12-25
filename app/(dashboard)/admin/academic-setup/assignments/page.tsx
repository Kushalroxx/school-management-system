import { TeacherAssignmentForm } from "@/components/admin/academic-setup/teacher-assignment-form"
import {
  getSetupOptions,
  getTeacherAssignments,
  getTeachers,
} from "@/lib/services/academic"

export default async function AssignmentsPage() {
  const [options, teachers, assignments] = await Promise.all([
    getSetupOptions(),
    getTeachers(),
    getTeacherAssignments(),
  ])

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Teaching assignments</h1>
        <p className="mt-2 text-muted-foreground">
          Assign one active teacher to a section and a subject offered to that
          class.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Current assignments</h2>
          <table className="mt-4 w-full min-w-[34rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Teacher</th>
                <th className="pb-2 font-medium">Year / class / section</th>
                <th className="pb-2 font-medium">Subject</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td className="py-3">
                    <span className="font-medium">
                      {assignment.teacherName}
                    </span>
                    <span className="block text-muted-foreground">
                      {assignment.employeeCode}
                    </span>
                  </td>
                  <td className="py-3">
                    {assignment.yearLabel} / {assignment.className} /{" "}
                    {assignment.sectionName}
                  </td>
                  <td className="py-3">{assignment.subjectName}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {assignments.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No teaching assignments yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Assign teacher</h2>
          <TeacherAssignmentForm
            teachers={teachers.filter((teacher) => teacher.isActive)}
            sections={options.sections}
            subjects={options.subjects}
          />
        </div>
      </div>
    </section>
  )
}
