import Link from "next/link";
import { BriefcaseBusiness, CalendarDays, FileText, MapPin, PauseCircle } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile } from "@/lib/auth/require-profile";
import { formatPay } from "@/lib/utils";

type SearchParams = { q?: string; status?: string; updated?: string; error?: string };
type JobStatus = "draft" | "active" | "paused" | "closed" | "expired";

export const metadata = { title: "Job moderation" };

export default async function AdminJobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const { supabase } = await requireProfile("admin");
  const status = isStatus(filters.status) ? filters.status : null;
  const keyword = filters.q?.replace(/[,().%_]/g, " ").trim();

  let jobsQuery = supabase
    .from("jobs")
    .select("id, title, company_name_snapshot, location_text, employment_type, work_arrangement, salary_min, salary_max, currency, pay_period, closing_date, status, created_at, employers!jobs_employer_id_fkey(verification_status), applications(count)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status) jobsQuery = jobsQuery.eq("status", status);
  if (keyword) jobsQuery = jobsQuery.or(`title.ilike.%${keyword}%,company_name_snapshot.ilike.%${keyword}%`);

  const [
    { data: jobs, error },
    { count: total },
    { count: active },
    { count: drafts },
    { count: paused },
  ] = await Promise.all([
    jobsQuery,
    supabase.from("jobs").select("*", { count: "exact", head: true }),
    supabase.from("jobs").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("jobs").select("*", { count: "exact", head: true }).eq("status", "draft"),
    supabase.from("jobs").select("*", { count: "exact", head: true }).eq("status", "paused"),
  ]);

  return (
    <>
      <div>
        <p className="text-sm font-bold text-brand-600">Platform administration</p>
        <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Job moderation</h1>
        <p className="mt-2 text-muted">Review vacancies and control which opportunities remain visible to students.</p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="All jobs" value={total ?? 0} helper="Across every status" icon={BriefcaseBusiness} />
        <StatCard label="Active" value={active ?? 0} helper="Visible to students" icon={FileText} />
        <StatCard label="Drafts" value={drafts ?? 0} helper="Not yet published" icon={CalendarDays} />
        <StatCard label="Paused" value={paused ?? 0} helper="Hidden by employer or admin" icon={PauseCircle} />
      </div>

      <form className="mt-8 grid gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:grid-cols-[1fr_190px_auto]">
        <input className="field" name="q" defaultValue={filters.q} placeholder="Search title or company" aria-label="Search jobs" />
        <select className="field" name="status" defaultValue={status ?? ""} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="closed">Closed</option>
          <option value="expired">Expired</option>
        </select>
        <button className="primary-button">Filter jobs</button>
      </form>

      {filters.updated ? <Notice tone="success">The vacancy status was updated and recorded in moderation history.</Notice> : null}
      {filters.error ? <Notice tone="error">The vacancy could not be updated. Check its closing date and employer verification status.</Notice> : null}
      {error ? <Notice tone="error">Jobs could not be loaded. Please check the database connection and policies.</Notice> : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted"><strong className="text-ink">{jobs?.length ?? 0}</strong> jobs shown</p>
        {keyword || status ? <Link href="/admin/jobs" className="text-sm font-bold text-brand-700">Clear filters</Link> : null}
      </div>

      <div className="mt-4 space-y-4">
        {jobs?.length ? jobs.map((job) => {
          const employer = first(job.employers);
          const applicationCount = first(job.applications)?.count ?? 0;
          const canRestore = employer?.verification_status === "verified" && new Date(`${job.closing_date}T23:59:59`).getTime() >= Date.now();
          return (
            <article key={job.id} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                <div className="flex min-w-0 gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><BriefcaseBusiness className="size-5" /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/jobs/${job.id}`} className="text-lg font-extrabold hover:text-brand-700">{job.title}</Link>
                      <StatusBadge variant={statusVariant(job.status)}>{label(job.status)}</StatusBadge>
                      {employer ? <StatusBadge variant={employer.verification_status === "verified" ? "green" : "amber"}>{label(employer.verification_status)} employer</StatusBadge> : null}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-muted">{job.company_name_snapshot}</p>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-1.5"><MapPin className="size-4" />{job.location_text} | {label(job.work_arrangement)}</span>
                      <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />Closes {formatDate(job.closing_date)}</span>
                      <span>{applicationCount} application{applicationCount === 1 ? "" : "s"}</span>
                      <strong className="text-ink">{formatPay(Number(job.salary_min), job.salary_max === null ? null : Number(job.salary_max), job.currency, job.pay_period)}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                  {job.status === "active" ? <StatusForm jobId={job.id} status="paused">Pause</StatusForm> : null}
                  {(job.status === "paused" || job.status === "closed") && canRestore ? <StatusForm jobId={job.id} status="active">Restore</StatusForm> : null}
                  {!(["closed", "expired"] as string[]).includes(job.status) ? <StatusForm jobId={job.id} status="closed" danger>Close</StatusForm> : null}
                </div>
              </div>
            </article>
          );
        }) : (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center">
            <BriefcaseBusiness className="mx-auto size-8 text-brand-600" />
            <h2 className="mt-4 text-lg font-extrabold">No jobs found</h2>
            <p className="mt-2 text-sm text-muted">Try clearing or changing the search filters.</p>
            <Link className="secondary-button mt-6" href="/admin/jobs">Clear filters</Link>
          </div>
        )}
      </div>
    </>
  );
}

function StatusForm({ jobId, status, danger = false, children }: { jobId: string; status: "active" | "paused" | "closed"; danger?: boolean; children: React.ReactNode }) {
  return (
    <form action="/api/admin/jobs/status" method="post">
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="status" value={status} />
      <button className={`secondary-button px-4 py-2 ${danger ? "text-red-700" : ""}`}>{children}</button>
    </form>
  );
}

function first<T>(value: T | T[] | null): T | null { return Array.isArray(value) ? value[0] ?? null : value; }
function isStatus(value: string | undefined): value is JobStatus { return ["draft", "active", "paused", "closed", "expired"].includes(value ?? ""); }
function label(value: string) { return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
function formatDate(value: string) { return new Intl.DateTimeFormat("en-IE", { dateStyle: "medium" }).format(new Date(value)); }
function statusVariant(status: string): "green" | "amber" | "gray" | "blue" { if (status === "active") return "green"; if (status === "paused") return "amber"; if (status === "draft") return "blue"; return "gray"; }
function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "error" }) { return <p className={`mt-6 rounded-xl px-4 py-3 text-sm font-semibold ${tone === "success" ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-700"}`}>{children}</p>; }
