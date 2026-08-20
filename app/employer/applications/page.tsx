import Link from "next/link";
import {
  BriefcaseBusiness,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile } from "@/lib/auth/require-profile";

type SearchParams = { job?: string; status?: string; updated?: string; error?: string };

export const metadata = { title: "Review applications" };

export default async function EmployerApplicationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const { supabase, user } = await requireProfile("employer");
  let query = supabase
    .from("applications")
    .select("id, student_id, student_name_snapshot, status, match_score, applied_at, jobs!inner(id, title, employer_id), students(university, course, location_text)")
    .eq("jobs.employer_id", user.id)
    .order("applied_at", { ascending: false });
  if (filters.job) query = query.eq("job_id", filters.job);
  if (filters.status) query = query.eq("status", filters.status);

  const [{ data: applications, error: loadError }, { data: jobs }] = await Promise.all([
    query,
    supabase.from("jobs").select("id, title").eq("employer_id", user.id).order("title"),
  ]);

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-bold text-brand-600">Applicant management</p><h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Review applications</h1><p className="mt-2 text-muted">Assess students fairly and keep each application status current.</p></div>
        <Link className="secondary-button" href="/employer/jobs">Manage jobs</Link>
      </div>
      {filters.updated && <p className="mt-6 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700"><CheckCircle2 className="size-5" /> Application updated to {label(filters.updated)}.</p>}
      {(filters.error || loadError) && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">The application could not be loaded or updated. Final decisions cannot be changed.</p>}
      <form className="mt-7 grid gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto]">
        <label><span className="field-label">Vacancy</span><select className="field py-2.5" name="job" defaultValue={filters.job ?? ""}><option value="">All vacancies</option>{jobs?.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
        <label><span className="field-label">Application status</span><select className="field py-2.5" name="status" defaultValue={filters.status ?? ""}><option value="">All statuses</option>{["submitted", "under_review", "shortlisted", "interview", "accepted", "rejected", "withdrawn"].map((status) => <option key={status} value={status}>{label(status)}</option>)}</select></label>
        <button className="primary-button self-end gap-2 py-2.5"><Search className="size-4" /> Filter</button>
      </form>
      <div className="mt-7 space-y-4">
        {applications?.length ? applications.map((application) => {
          const job = first(application.jobs);
          const student = first(application.students);
          const final = ["accepted", "rejected", "withdrawn"].includes(application.status);
          return <article key={application.id} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm"><div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start"><div className="flex min-w-0 gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><UserRound className="size-5" /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold">{application.student_name_snapshot}</h2><StatusBadge variant={statusVariant(application.status)}>{label(application.status)}</StatusBadge>{application.match_score !== null && <StatusBadge variant="green">{application.match_score}% match</StatusBadge>}</div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted"><span className="flex items-center gap-1.5"><BriefcaseBusiness className="size-4" />{job?.title}</span>{student?.university && <span className="flex items-center gap-1.5"><GraduationCap className="size-4" />{student.university}{student.course ? ` · ${student.course}` : ""}</span>}{student?.location_text && <span className="flex items-center gap-1.5"><MapPin className="size-4" />{student.location_text}</span>}</div><p className="mt-3 text-xs text-muted">Applied {new Intl.DateTimeFormat("en-IE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(application.applied_at))}</p></div></div><div className="flex max-w-xl flex-wrap gap-2">{final ? <span className="rounded-xl bg-canvas px-4 py-2 text-sm font-semibold text-muted">Final status recorded</span> : <>{application.status === "submitted" && <StatusButton id={application.id} status="under_review">Start review</StatusButton>}<StatusButton id={application.id} status="shortlisted">Shortlist</StatusButton><StatusButton id={application.id} status="interview">Interview</StatusButton><StatusButton id={application.id} status="accepted">Accept</StatusButton><StatusButton id={application.id} status="rejected" danger>Reject</StatusButton></>}</div></div></article>;
        }) : <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center"><UserRound className="mx-auto size-8 text-brand-600" /><h2 className="mt-4 text-lg font-extrabold">No applications found</h2><p className="mt-2 text-sm text-muted">Applications to your active vacancies will appear here.</p><Link className="secondary-button mt-6" href="/employer/jobs">View vacancies</Link></div>}
      </div>
    </>
  );
}

function StatusButton({ id, status, danger = false, children }: { id: string; status: string; danger?: boolean; children: React.ReactNode }) { return <form action="/api/employer/applications/status" method="post"><input type="hidden" name="applicationId" value={id} /><input type="hidden" name="status" value={status} /><button className={danger ? "secondary-button px-4 py-2 text-red-700" : "secondary-button px-4 py-2"}>{children}</button></form>; }
function first<T>(value: T | T[] | null): T | null { return Array.isArray(value) ? value[0] ?? null : value; }
function label(value: string) { return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
function statusVariant(status: string): "green" | "amber" | "gray" | "blue" { if (status === "accepted") return "green"; if (["shortlisted", "interview"].includes(status)) return "amber"; if (["rejected", "withdrawn"].includes(status)) return "gray"; return "blue"; }
