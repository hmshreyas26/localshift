import Link from "next/link";
import { ArrowRight, Bookmark, BriefcaseBusiness, FileText, Sparkles } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { requireProfile } from "@/lib/auth/require-profile";

export const metadata = { title: "Student dashboard" };

export default async function StudentDashboard() {
  const { supabase, profile } = await requireProfile("student");
  const [{ count: saved }, { count: applications }] = await Promise.all([
    supabase.from("saved_jobs").select("*", { count: "exact", head: true }),
    supabase.from("applications").select("*", { count: "exact", head: true }),
  ]);
  return <><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-bold text-brand-600">Student dashboard</p><h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Welcome back, {profile.full_name.split(" ")[0]}</h1><p className="mt-2 text-muted">Your next student-friendly shift could be one search away.</p></div><Link className="primary-button gap-2" href="/jobs">Find jobs <ArrowRight className="size-4" /></Link></div>{!profile.onboarding_complete && <div className="mt-7 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center"><div><p className="font-extrabold text-amber-900">Complete your profile for meaningful matches</p><p className="mt-1 text-sm text-amber-800">Add skills, availability, and preferences before relying on suitability scores.</p></div><Link href="/student/profile" className="secondary-button whitespace-nowrap">Complete profile</Link></div>}<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard label="Top matches" value="—" helper="Available after profile completion" icon={Sparkles} /><StatCard label="Saved jobs" value={saved ?? 0} helper="Roles you want to revisit" icon={Bookmark} /><StatCard label="Applications" value={applications ?? 0} helper="Across all active statuses" icon={FileText} /><StatCard label="New jobs" value="3" helper="Sample opportunities today" icon={BriefcaseBusiness} /></div><section className="mt-8 rounded-2xl border border-black/5 bg-white p-6"><div className="flex items-center justify-between"><div><h2 className="text-xl font-extrabold">Recommended jobs</h2><p className="mt-1 text-sm text-muted">Recommendations will use your complete profile and the transparent scoring model.</p></div><Link className="text-sm font-bold text-brand-700" href="/jobs">Browse all</Link></div><div className="mt-8 rounded-xl border border-dashed border-black/15 bg-canvas px-5 py-10 text-center"><Sparkles className="mx-auto size-7 text-brand-600" /><p className="mt-3 font-bold">Complete your profile to unlock recommendations</p><p className="mt-1 text-sm text-muted">We need your skills and practical availability to calculate fit.</p></div></section></>;
}
