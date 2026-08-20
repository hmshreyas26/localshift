import Link from "next/link";
import { Bookmark, BriefcaseBusiness, Clock3, MapPin, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile } from "@/lib/auth/require-profile";
import { formatPay } from "@/lib/utils";

export const metadata = { title: "Saved jobs" };

export default async function SavedJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ removed?: string; error?: string }>;
}) {
  const { removed, error: actionError } = await searchParams;
  const { supabase, user } = await requireProfile("student");
  const { data: savedJobs, error } = await supabase
    .from("saved_jobs")
    .select("saved_at, jobs(id, title, company_name_snapshot, location_text, work_arrangement, employment_type, salary_min, salary_max, currency, pay_period, closing_date, job_skills(skills(name)))")
    .eq("student_id", user.id)
    .order("saved_at", { ascending: false });

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-bold text-brand-600">Your shortlist</p>
          <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Saved jobs</h1>
          <p className="mt-2 text-muted">Keep promising roles together and return when you are ready to apply.</p>
        </div>
        <Link className="primary-button" href="/jobs">Find more jobs</Link>
      </div>

      {removed ? <Notice tone="success">Job removed from your saved list.</Notice> : null}
      {actionError || error ? <Notice tone="error">We could not update your saved jobs. Please try again.</Notice> : null}

      <div className="mt-7 space-y-4">
        {savedJobs?.length ? savedJobs.map((saved) => {
          const job = first(saved.jobs);
          if (!job) return null;
          const skills = (job.job_skills ?? [])
            .map((item) => first(item.skills)?.name)
            .filter((name): name is string => Boolean(name));

          return (
            <article key={job.id} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                <div className="flex min-w-0 gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <BriefcaseBusiness className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <Link href={`/jobs/${job.id}`} className="text-lg font-extrabold hover:text-brand-700">{job.title}</Link>
                    <p className="mt-1 text-sm text-muted">{job.company_name_snapshot}</p>
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-1.5"><MapPin className="size-4" />{job.location_text}</span>
                      <span className="flex items-center gap-1.5"><Clock3 className="size-4" />Closes {formatDate(job.closing_date)}</span>
                      <StatusBadge variant="green">{label(job.employment_type)}</StatusBadge>
                    </div>
                    {skills.length ? <div className="mt-4 flex flex-wrap gap-2">{skills.slice(0, 4).map((skill) => <span key={skill} className="rounded-lg bg-canvas px-2.5 py-1 text-xs font-medium text-muted">{skill}</span>)}</div> : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                  <p className="mr-2 font-bold text-ink">{formatPay(Number(job.salary_min), job.salary_max === null ? null : Number(job.salary_max), job.currency, job.pay_period)}</p>
                  <Link href={`/jobs/${job.id}`} className="secondary-button">View job</Link>
                  <form action="/api/student/saved-jobs/remove" method="post">
                    <input type="hidden" name="jobId" value={job.id} />
                    <button className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50">
                      <Trash2 className="size-4" /> Remove
                    </button>
                  </form>
                </div>
              </div>
              <p className="mt-5 border-t border-black/5 pt-4 text-xs text-muted">Saved {formatDate(saved.saved_at)}</p>
            </article>
          );
        }) : (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center">
            <Bookmark className="mx-auto size-8 text-brand-600" />
            <h2 className="mt-4 text-lg font-extrabold">No saved jobs yet</h2>
            <p className="mt-2 text-sm text-muted">Save interesting roles while browsing and they will appear here.</p>
            <Link className="primary-button mt-6" href="/jobs">Browse jobs</Link>
          </div>
        )}
      </div>
    </>
  );
}

function first<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function label(value: string) {
  return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IE", { dateStyle: "medium" }).format(new Date(value));
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "error" }) {
  const colors = tone === "success" ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-700";
  return <p className={`mt-6 rounded-xl px-4 py-3 text-sm font-semibold ${colors}`}>{children}</p>;
}
