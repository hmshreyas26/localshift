import { BriefcaseBusiness, FileText, ShieldCheck, UsersRound } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { requireProfile } from "@/lib/auth/require-profile";

export const metadata = { title: "Administrator dashboard" };

export default async function AdminDashboard() {
  const { supabase } = await requireProfile("admin");
  const [{ count: users }, { count: employers }, { count: jobs }, { count: applications }] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("employers").select("*", { count: "exact", head: true }).eq("verification_status", "pending"),
    supabase.from("jobs").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("applications").select("*", { count: "exact", head: true }),
  ]);
  return <><div><p className="text-sm font-bold text-brand-600">Platform administration</p><h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Trust and moderation</h1><p className="mt-2 text-muted">Review employers, vacancies, and platform activity.</p></div><div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard label="Users" value={users ?? 0} helper="All registered accounts" icon={UsersRound} /><StatCard label="Pending verification" value={employers ?? 0} helper="Employers awaiting review" icon={ShieldCheck} /><StatCard label="Active jobs" value={jobs ?? 0} helper="Public vacancies" icon={BriefcaseBusiness} /><StatCard label="Applications" value={applications ?? 0} helper="Submitted on the platform" icon={FileText} /></div></>;
}
