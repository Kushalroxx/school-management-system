import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/session";

export default async function DashboardRedirectPage() {
  const user = await requireUser();

  if (user.role === "admin") {
    redirect("/admin/dashboard");
  }
  if (user.role === "teacher") {
    redirect("/teacher/dashboard");
  }

  redirect("/student/dashboard");
}
