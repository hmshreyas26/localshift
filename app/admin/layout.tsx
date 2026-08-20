import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireProfile } from "@/lib/auth/require-profile";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile("admin");
  return <DashboardShell role="admin" name={profile.full_name}>{children}</DashboardShell>;
}
