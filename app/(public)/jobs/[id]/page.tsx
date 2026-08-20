import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, BriefcaseBusiness, Check, Clock3, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { applyToJob, saveJob } from "@/app/student/applications/actions";
import { createClient } from "@/lib/supabase/server";
import { formatPay } from "@/lib/utils";

type PageParams = { params: Promise<{ id: string }>; searchParams: Promise<{ apply?: string; error?: string; saved?: string }> };

const demo = {
  id: "retail-sales-assistant", title: "Retail Sales Assistant", company: "Morrow & Co.", description: "Join a welcoming retail team in central Dublin. You will help customers, keep displays organised, and support smooth evening and weekend trading.", responsibilities: ["Welcome customers and answer product questions", "Process purchases accurately", "Replenish stock and maintain displays", "Work collaboratively during busy periods"], skills: ["Customer Service", "Sales", "Communication", "Teamwork"], location: "Dublin 2", arrangement: "On-site", shift: "Evening shifts", salary: "€14–€16/hour", closing: "30 September", isPreview: true,
};

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params, searchParams }: PageParams) {
  const [{ id }, state] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid && id === demo.id) {
    const { data: matchingJob } = await supabase.from("jobs").select("id").eq("title", demo.title).eq("status", "active").limit(1).maybeSingle();
    if (matchingJob) redirect(`/jobs/${matchingJob.id}${state.apply ? "?apply=1" : ""}`);
  }

  const { data: databaseJob } = isUuid ? await supabase.from("jobs").select("id, title, company_name_snapshot, description, responsibilities, location_text, work_arrangement, shift_label, salary_min, salary_max, currency, pay_period, closing_date, status, accepts_platform_applications, job_skills(skills(name)), job_schedule(day, start_time, end_time)").eq("id", id).maybeSingle() : { data: null };
  const job = databaseJob ? {
    id: databaseJob.id, title: databaseJob.title, company: databaseJob.company_name_snapshot, description: databaseJob.description,
    responsibilities: databaseJob.responsibilities?.split(/\r?\n/).map((item: string) => item.replace(/^[-•]\s*/, "").trim()).filter(Boolean) ?? [],
    skills: (databaseJob.job_skills ?? []).map((item: { skills: { name: string } | { name: string }[] | null }) => Array.isArray(item.skills) ? item.skills[0]?.name : item.skills?.name).filter((name): name is string => Boolean(name)),
    location: databaseJob.location_text, arrangement: displayLabel(databaseJob.work_arrangement), shift: databaseJob.shift_label ?? scheduleSummary(databaseJob.job_schedule ?? []),
    salary: formatPay(Number(databaseJob.salary_min), databaseJob.salary_max ? Number(databaseJob.salary_max) : null, databaseJob.currency, databaseJob.pay_period),
    closing: new Intl.DateTimeFormat("en-IE", { dateStyle: "long" }).format(new Date(databaseJob.closing_date)), isPreview: false,
    acceptsApplications: databaseJob.accepts_platform_applications,
  } : { ...demo, acceptsApplications: false };

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("role, full_name, onboarding_complete").eq("id", user.id).single() : { data: null };
  const { data: existingApplication } = user && profile?.role === "student" && !job.isPreview ? await supabase.from("applications").select("id, status").eq("job_id", job.id).eq("student_id", user.id).maybeSingle() : { data: null };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
      <Link href="/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-brand-700"><ArrowLeft className="size-4" /> Back to jobs</Link>
      {state.error && <p className="mt-6 rounded-xl bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">{state.error === "duplicate" ? "You have already applied for this job." : "The application could not be submitted. Check that the vacancy is still active."}</p>}
      {state.saved && <p className="mt-6 rounded-xl bg-brand-50 px-5 py-4 text-sm font-semibold text-brand-700">Job saved to your dashboard.</p>}
      {state.apply && profile?.role === "student" && <p className="mt-6 rounded-xl bg-brand-50 px-5 py-4 text-sm font-semibold text-brand-700">You are logged in as {profile.full_name}. You can now submit your application below.</p>}
      <div className="mt-7 grid gap-7 lg:grid-cols-[1fr_330px]">
        <article className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm sm:p-9">
          <div className="flex gap-5"><div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><BriefcaseBusiness className="size-6" /></div><div><div className="flex flex-wrap items-center gap-2"><h1 className="font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">{job.title}</h1><StatusBadge variant="green">Active</StatusBadge>{job.isPreview && <StatusBadge variant="amber">Preview</StatusBadge>}</div><p className="mt-2 flex items-center gap-1.5 font-semibold text-muted">{job.company} <BadgeCheck className="size-4 text-brand-600" /></p></div></div>
          <div className="mt-7 flex flex-wrap gap-5 border-y border-black/5 py-5 text-sm text-muted"><span className="flex items-center gap-2"><MapPin className="size-4" /> {job.location} · {job.arrangement}</span><span className="flex items-center gap-2"><Clock3 className="size-4" /> {job.shift}</span><span className="font-bold text-ink">{job.salary}</span></div>
          <section className="mt-8"><h2 className="text-xl font-extrabold">About the role</h2><p className="mt-3 whitespace-pre-line leading-7 text-muted">{job.description}</p></section>
          {job.responsibilities.length > 0 && <section className="mt-8"><h2 className="text-xl font-extrabold">What you will do</h2><ul className="mt-4 space-y-3 text-muted">{job.responsibilities.map((item: string) => <li key={item} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand-600" />{item}</li>)}</ul></section>}
          <section className="mt-8"><h2 className="text-xl font-extrabold">Skills</h2><div className="mt-4 flex flex-wrap gap-2">{job.skills.length ? job.skills.map((skill) => <span key={skill} className="rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">{skill}</span>) : <span className="text-sm text-muted">No structured skills supplied.</span>}</div></section>
        </article>
        <aside><div className="sticky top-24 rounded-2xl border border-brand-100 bg-white p-6 shadow-card"><div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-brand-600">Application</p><p className="mt-2 text-2xl font-black text-ink">Ready to apply?</p></div><span className="grid size-11 place-items-center rounded-full bg-brand-50 text-brand-700"><BadgeCheck /></span></div><p className="mt-4 text-sm leading-6 text-muted">Review the role details and submit a short note to the employer.</p><ApplicationControls jobId={job.id} preview={job.isPreview} acceptsApplications={job.acceptsApplications} profile={profile} existingStatus={existingApplication?.status} /><p className="mt-4 text-center text-xs text-muted">Applications close {job.closing}</p></div></aside>
      </div>
    </div>
  );
}

function ApplicationControls({ jobId, preview, acceptsApplications, profile, existingStatus }: { jobId: string; preview: boolean; acceptsApplications: boolean; profile: { role: string; full_name: string; onboarding_complete: boolean } | null; existingStatus?: string }) {
  if (!profile) return <><Link href={`/login?next=${encodeURIComponent(`/jobs/${jobId}?apply=1`)}`} className="primary-button mt-7 w-full">Log in to apply</Link><Link href="/register?role=student" className="secondary-button mt-3 w-full">Create student account</Link></>;
  if (profile.role !== "student") return <><p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Only student accounts can apply for vacancies.</p><Link href={`/${profile.role}/dashboard`} className="secondary-button mt-3 w-full">Return to dashboard</Link></>;
  if (preview || !acceptsApplications) return <><p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">This is a reference/preview vacancy and does not accept platform applications.</p><Link href="/jobs" className="primary-button mt-3 w-full">Find active jobs</Link></>;
  if (existingStatus) return <><p className="mt-6 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">Application already submitted · {existingStatus.replace("_", " ")}</p><Link href="/student/applications" className="primary-button mt-3 w-full">Track application</Link></>;
  return <><form action={applyToJob.bind(null, jobId)} className="mt-6"><label><span className="field-label">Short cover note (optional)</span><textarea className="field min-h-24 resize-y" name="coverNote" maxLength={2000} placeholder="Why are you interested in this role?" /></label><button className="primary-button mt-4 w-full">Submit application</button></form><form action={saveJob.bind(null, jobId)}><button className="secondary-button mt-3 w-full">Save job</button></form></>;
}

function displayLabel(value: string) { return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
function scheduleSummary(schedule: Array<{ day: string; start_time: string; end_time: string }>) { if (!schedule.length) return "Schedule provided by employer"; return `${displayLabel(schedule[0].day)} ${schedule[0].start_time.slice(0, 5)}–${schedule[0].end_time.slice(0, 5)}`; }
