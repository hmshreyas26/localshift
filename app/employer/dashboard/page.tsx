import Link from "next/link";
import { BriefcaseBusiness, Clock3, FileText, Plus, UsersRound } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile } from "@/lib/auth/require-profile";

export const metadata = { title: "Employer dashboard" };

export default async function EmployerDashboard() {
  const { supabase, profile } = await requireProfile("employer");
  const { data: employer } = await supabase.from("employers").select("company_name, verification_status").eq("id", profile.id).single();
  const { count: jobs } = await supabase.from("jobs").select("*", { count: "exact", head: true });
  return <><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="flex items-center gap-3"><p className="text-sm font-bold text-brand-600">Employer dashboard</p><StatusBadge variant={employer?.verification_status === "verified" ? "green" : "amber"}>{employer?.verification_status ?? "pending"}</StatusBadge></div><h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">{employer?.company_name || "Build your company profile"}</h1><p className="mt-2 text-muted">Create clear vacancies and find students who can make the shift.</p></div><Link className="primary-button gap-2" href="/employer/jobs/create"><Plus className="size-4" /> Post a job</Link></div>{!profile.onboarding_complete && <div className="mt-7 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center"><div><p className="font-extrabold text-amber-900">Complete your company profile</p><p className="mt-1 text-sm text-amber-800">Your account must be complete and verified before a vacancy can be published.</p></div><Link href="/employer/profile" className="secondary-button">Complete profile</Link></div>}<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard label="Active jobs" value={jobs ?? 0} helper="Published and accepting applications" icon={BriefcaseBusiness} /><StatCard label="Applications" value="0" helper="Across your vacancies" icon={FileText} /><StatCard label="Shortlisted" value="0" helper="Candidates under consideration" icon={UsersRound} /><StatCard label="Expired jobs" value="0" helper="No longer accepting applications" icon={Clock3} /></div><section className="mt-8 rounded-2xl border border-black/5 bg-white p-6"><h2 className="text-xl font-extrabold">Recruitment activity</h2><p className="mt-2 text-sm text-muted">Activity will appear after you publish your first vacancy.</p><Link href="/employer/jobs/create" className="secondary-button mt-6">Create first vacancy</Link></section></>;
}
