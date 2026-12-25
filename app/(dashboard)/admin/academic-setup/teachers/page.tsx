import { TeacherForm } from "@/components/admin/academic-setup/teacher-form"
import { getTeachers } from "@/lib/services/academic"

export default async function TeachersPage() {
  const teachers = await getTeachers()

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Teacher accounts</h1>
        <p className="mt-2 text-muted-foreground">
          Create login-enabled teacher accounts for the school.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
        <div className="overflow-x-auto rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Teachers</h2>
          <table className="mt-4 w-full min-w-[36rem] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 font-medium">Email</th>
                <th className="pb-2 font-medium">Username</th>
                <th className="pb-2 font-medium">Employee code</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {teachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td className="py-3 font-medium">{teacher.name}</td>
                  <td className="py-3">{teacher.email}</td>
                  <td className="py-3">{teacher.username}</td>
                  <td className="py-3">{teacher.employeeCode}</td>
                  <td className="py-3">
                    {teacher.isActive ? "Active" : "Disabled"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {teachers.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No teacher accounts created yet.
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="mb-5 text-lg font-semibold">Create teacher account</h2>
          <TeacherForm />
        </div>
      </div>
    </section>
  )
}
