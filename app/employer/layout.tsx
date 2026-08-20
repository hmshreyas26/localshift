import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireProfile } from "@/lib/auth/require-profile";

export const dynamic = "force-dynamic";

export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile("employer");
  return <DashboardShell role="employer" name={profile.full_name}>{children}</DashboardShell>;
}
