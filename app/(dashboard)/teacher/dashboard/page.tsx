import { requireRole } from "@/lib/auth/session";

export default async function TeacherDashboardPage() {
  await requireRole("teacher");

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">Teacher dashboard</h1>
      <p className="mt-2 text-muted-foreground">
        Your account is active. Teacher attendance and marks workflows are not
        part of this setup step.
      </p>
    </main>
  );
}
