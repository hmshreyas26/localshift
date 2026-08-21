import { Building2, CheckCircle2, Clock3, MapPin, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile } from "@/lib/auth/require-profile";

type SearchParams = { q?: string; status?: string; updated?: string; error?: string };
type VerificationStatus = "pending" | "verified" | "rejected";

export const metadata = { title: "Employer verification" };

export default async function AdminEmployersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const { supabase } = await requireProfile("admin");
  const status = isStatus(filters.status) ? filters.status : null;
  const keyword = filters.q?.replace(/[,().%_]/g, " ").trim();

  let employersQuery = supabase
    .from("employers")
    .select("id, company_name, contact_name, contact_email, phone, company_size, location_text, website, description, verification_status, verified_at, created_at, profiles!employers_id_fkey(full_name, email, onboarding_complete), industries(name), jobs(count)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status) employersQuery = employersQuery.eq("verification_status", status);
  if (keyword) employersQuery = employersQuery.or(`company_name.ilike.%${keyword}%,contact_name.ilike.%${keyword}%,contact_email.ilike.%${keyword}%`);

  const [
    { data: employers, error },
    { count: total },
    { count: pending },
    { count: verified },
    { count: rejected },
  ] = await Promise.all([
    employersQuery,
    supabase.from("employers").select("*", { count: "exact", head: true }),
    supabase.from("employers").select("*", { count: "exact", head: true }).eq("verification_status", "pending"),
    supabase.from("employers").select("*", { count: "exact", head: true }).eq("verification_status", "verified"),
    supabase.from("employers").select("*", { count: "exact", head: true }).eq("verification_status", "rejected"),
  ]);

  return (
    <>
      <div>
        <p className="text-sm font-bold text-brand-600">Platform administration</p>
        <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Employer verification</h1>
        <p className="mt-2 text-muted">Review company profiles before allowing employers to publish vacancies.</p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="All employers" value={total ?? 0} helper="Registered companies" icon={Building2} />
        <StatCard label="Pending" value={pending ?? 0} helper="Awaiting review" icon={Clock3} />
        <StatCard label="Verified" value={verified ?? 0} helper="Approved employers" icon={CheckCircle2} />
        <StatCard label="Rejected" value={rejected ?? 0} helper="Not approved" icon={ShieldCheck} />
      </div>

      <form className="mt-8 grid gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:grid-cols-[1fr_190px_auto]">
        <input className="field" name="q" defaultValue={filters.q} placeholder="Search company or contact" aria-label="Search employers" />
        <select className="field" name="status" defaultValue={status ?? ""} aria-label="Filter by verification status">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
        <button className="primary-button">Filter employers</button>
      </form>

      {filters.updated ? <Notice tone="success">Employer verification was updated. History and notification records were generated.</Notice> : null}
      {filters.error ? <Notice tone="error">The verification decision could not be saved. Please try again.</Notice> : null}
      {error ? <Notice tone="error">Employers could not be loaded. Please check the database connection and policies.</Notice> : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted"><strong className="text-ink">{employers?.length ?? 0}</strong> employers shown</p>
        {keyword || status ? <a href="/admin/employers" className="text-sm font-bold text-brand-700">Clear filters</a> : null}
      </div>

      <div className="mt-4 space-y-4">
        {employers?.length ? employers.map((employer) => {
          const profile = first(employer.profiles);
          const industry = first(employer.industries);
          const jobCount = first(employer.jobs)?.count ?? 0;
          return (
            <article key={employer.id} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                <div className="flex min-w-0 gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Building2 className="size-5" /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold">{employer.company_name || "Company name incomplete"}</h2>
                      <StatusBadge variant={statusVariant(employer.verification_status)}>{label(employer.verification_status)}</StatusBadge>
                      {profile ? <StatusBadge variant={profile.onboarding_complete ? "green" : "amber"}>{profile.onboarding_complete ? "Profile complete" : "Profile incomplete"}</StatusBadge> : null}
                    </div>
                    <p className="mt-1 text-sm text-muted">{employer.contact_name || profile?.full_name || "Contact not provided"} | {employer.contact_email || profile?.email}</p>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-1.5"><MapPin className="size-4" />{employer.location_text || "Location not provided"}</span>
                      <span>{industry?.name || "Industry not selected"}</span>
                      <span>{employer.company_size || "Company size not provided"}</span>
                      <span>{jobCount} job{jobCount === 1 ? "" : "s"}</span>
                    </div>
                    {employer.description ? <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">{employer.description}</p> : null}
                    <p className="mt-4 text-xs text-muted">Registered {formatDate(employer.created_at)}{employer.verified_at ? ` | Verified ${formatDate(employer.verified_at)}` : ""}</p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-xs lg:justify-end">
                  {employer.verification_status !== "verified" ? <VerificationForm employerId={employer.id} status="verified">Verify</VerificationForm> : null}
                  {employer.verification_status === "rejected" ? <VerificationForm employerId={employer.id} status="pending">Reopen review</VerificationForm> : null}
                  {employer.verification_status !== "rejected" ? <VerificationForm employerId={employer.id} status="rejected" danger>{employer.verification_status === "verified" ? "Revoke" : "Reject"}</VerificationForm> : null}
                </div>
              </div>
            </article>
          );
        }) : (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center">
            <Building2 className="mx-auto size-8 text-brand-600" />
            <h2 className="mt-4 text-lg font-extrabold">No employers found</h2>
            <p className="mt-2 text-sm text-muted">Try clearing or changing the search filters.</p>
            <a className="secondary-button mt-6" href="/admin/employers">Clear filters</a>
          </div>
        )}
      </div>
    </>
  );
}

function VerificationForm({ employerId, status, danger = false, children }: { employerId: string; status: VerificationStatus; danger?: boolean; children: React.ReactNode }) {
  return (
    <form action="/api/admin/employers/verification" method="post">
      <input type="hidden" name="employerId" value={employerId} />
      <input type="hidden" name="status" value={status} />
      <button className={`secondary-button px-4 py-2 ${danger ? "text-red-700" : ""}`}>{children}</button>
    </form>
  );
}

function first<T>(value: T | T[] | null): T | null { return Array.isArray(value) ? value[0] ?? null : value; }
function isStatus(value: string | undefined): value is VerificationStatus { return value === "pending" || value === "verified" || value === "rejected"; }
function label(value: string) { return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
function formatDate(value: string) { return new Intl.DateTimeFormat("en-IE", { dateStyle: "medium" }).format(new Date(value)); }
function statusVariant(status: string): "green" | "amber" | "gray" { if (status === "verified") return "green"; if (status === "pending") return "amber"; return "gray"; }
function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "error" }) { return <p className={`mt-6 rounded-xl px-4 py-3 text-sm font-semibold ${tone === "success" ? "bg-brand-50 text-brand-700" : "bg-red-50 text-red-700"}`}>{children}</p>; }
