import { requireRole } from "@/lib/auth/session";

export default async function StudentDashboardPage() {
  await requireRole("student");

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">Student dashboard</h1>
      <p className="mt-2 text-muted-foreground">
        Your account is active. Student self-service workflows are not part of
        this setup step.
      </p>
    </main>
  );
}
