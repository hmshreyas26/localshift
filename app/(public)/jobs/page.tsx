import Link from "next/link";
import { BriefcaseBusiness, Clock3, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { createClient } from "@/lib/supabase/server";
import { formatPay } from "@/lib/utils";

type SearchParams = { q?: string; location?: string; arrangement?: string; experience?: string; industry?: string; jobType?: string; minSalary?: string; sort?: string };
type JobCard = { id: string; title: string; company: string; location: string; salary: string; type: string; arrangement: string; posted: string; skills: string[] };

const previewJobs: JobCard[] = [
  { id: "retail-sales-assistant", title: "Retail Sales Assistant", company: "Morrow & Co.", location: "Dublin 2", salary: "€14–€16/hour", type: "Part-time", arrangement: "On-site", posted: "2 days ago", skills: ["Sales", "Customer Service"] },
  { id: "weekend-barista", title: "Weekend Barista", company: "Fieldwork Coffee", location: "Dublin 8", salary: "€13.50/hour", type: "Part-time", arrangement: "On-site", posted: "3 days ago", skills: ["Hospitality", "Teamwork"] },
  { id: "student-it-support", title: "Student IT Support", company: "Northstar Labs", location: "Dublin", salary: "€16–€19/hour", type: "Part-time", arrangement: "Hybrid", posted: "Today", skills: ["Information Technology", "Communication"] },
];

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("jobs").select("id, title, company_name_snapshot, location_text, work_arrangement, employment_type, experience_level, salary_min, salary_max, currency, pay_period, created_at, job_skills(skills(name))", { count: "exact" }).eq("status", "active").gte("closing_date", new Date().toISOString().slice(0, 10));
  const keyword = filters.q?.replace(/[,().%_]/g, " ").trim();
  if (keyword) query = query.or(`title.ilike.%${keyword}%,company_name_snapshot.ilike.%${keyword}%`);
  if (filters.location) query = query.ilike("location_text", `%${filters.location.replace(/[%_]/g, " ")}%`);
  if (["onsite", "hybrid", "remote"].includes(filters.arrangement ?? "")) query = query.eq("work_arrangement", filters.arrangement!);
  if (["no_experience", "entry_level", "intermediate"].includes(filters.experience ?? "")) query = query.eq("experience_level", filters.experience!);
  if (["part_time", "temporary", "seasonal", "internship"].includes(filters.jobType ?? "")) query = query.eq("employment_type", filters.jobType!);
  if (filters.industry && Number.isInteger(Number(filters.industry))) query = query.eq("industry_id", Number(filters.industry));
  if (filters.minSalary && Number(filters.minSalary) >= 0) query = query.gte("salary_min", Number(filters.minSalary));
  query = filters.sort === "salary" ? query.order("salary_min", { ascending: false }) : query.order("created_at", { ascending: false });
  const [{ data, error, count }, { data: industries }] = await Promise.all([query.limit(50), supabase.from("industries").select("id, name").order("name")]);
  const liveJobs: JobCard[] = (data ?? []).map((job) => ({
    id: job.id, title: job.title, company: job.company_name_snapshot, location: job.location_text,
    salary: formatPay(Number(job.salary_min), job.salary_max ? Number(job.salary_max) : null, job.currency, job.pay_period),
    type: displayLabel(job.employment_type), arrangement: displayLabel(job.work_arrangement), posted: relativeDate(job.created_at),
    skills: (job.job_skills ?? []).map((item: { skills: { name: string } | { name: string }[] | null }) => Array.isArray(item.skills) ? item.skills[0]?.name : item.skills?.name).filter((name): name is string => Boolean(name)),
  }));
  const usingPreview = Boolean(error);
  const jobs = usingPreview ? previewJobs : liveJobs;
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="max-w-2xl"><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">Local opportunities</p><h1 className="mt-3 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">Find your next part-time role</h1><p className="mt-3 text-muted">Search transparent jobs designed to work around study and life.</p></div>
      {usingPreview && <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900"><strong>Preview data:</strong> the Supabase schema has not been deployed yet. Search will switch to live vacancies automatically after migration.</p>}
      <form className="mt-8 grid gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-[1fr_1fr_auto]"><label><span className="sr-only">Keyword</span><div className="relative"><Search className="absolute left-4 top-3.5 size-5 text-muted" /><input className="field pl-12" name="q" defaultValue={filters.q} placeholder="Title or company" /></div></label><label><span className="sr-only">Location</span><div className="relative"><MapPin className="absolute left-4 top-3.5 size-5 text-muted" /><input className="field pl-12" name="location" defaultValue={filters.location} placeholder="Location" /></div></label><button className="primary-button gap-2"><SlidersHorizontal className="size-4" /> Search jobs</button></form>
      <div className="mt-10 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-2xl border border-black/5 bg-white p-5"><h2 className="font-extrabold">Filter results</h2><form className="mt-5 space-y-4"><input type="hidden" name="q" value={filters.q ?? ""} /><input type="hidden" name="location" value={filters.location ?? ""} /><FilterSelect label="Work arrangement" name="arrangement" value={filters.arrangement} options={[["", "Any arrangement"], ["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} /><FilterSelect label="Experience" name="experience" value={filters.experience} options={[["", "Any experience"], ["no_experience", "No experience"], ["entry_level", "Entry level"], ["intermediate", "Intermediate"]]} /><FilterSelect label="Job type" name="jobType" value={filters.jobType} options={[["", "Any type"], ["part_time", "Part-time"], ["temporary", "Temporary"], ["seasonal", "Seasonal"], ["internship", "Internship"]]} /><label><span className="field-label">Industry</span><select className="field py-2.5" name="industry" defaultValue={filters.industry ?? ""}><option value="">Any industry</option>{industries?.map((industry) => <option value={industry.id} key={industry.id}>{industry.name}</option>)}</select></label><label><span className="field-label">Minimum pay</span><input className="field py-2.5" name="minSalary" type="number" min="0" step="0.5" defaultValue={filters.minSalary} placeholder="€ 13.50" /></label><button className="primary-button w-full py-2.5">Apply filters</button><Link href="/jobs" className="block text-center text-sm font-bold text-muted">Clear filters</Link></form></aside>
        <section><div className="mb-5 flex items-center justify-between gap-4"><p className="text-sm text-muted"><strong className="text-ink">{usingPreview ? jobs.length : count ?? jobs.length} jobs</strong> available</p><form><input type="hidden" name="q" value={filters.q ?? ""} /><input type="hidden" name="location" value={filters.location ?? ""} /><select className="rounded-xl border border-black/10 bg-white px-3 py-2 text-sm" name="sort" defaultValue={filters.sort ?? "newest"}><option value="newest">Newest</option><option value="salary">Highest salary</option></select><button className="sr-only">Sort</button></form></div><div className="space-y-4">{jobs.length ? jobs.map((job) => <JobResult key={job.id} job={job} />) : <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center"><Search className="mx-auto size-8 text-brand-600" /><h2 className="mt-4 text-lg font-extrabold">No jobs match these filters</h2><p className="mt-2 text-sm text-muted">Try a broader location, arrangement, or salary range.</p><Link className="secondary-button mt-6" href="/jobs">Clear filters</Link></div>}</div></section>
      </div>
    </div>
  );
}

function JobResult({ job }: { job: JobCard }) { return <article className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm transition hover:border-brand-200 hover:shadow-card"><div className="flex gap-4"><div className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><BriefcaseBusiness className="size-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-col justify-between gap-3 sm:flex-row"><div><Link href={`/jobs/${job.id}`} className="text-lg font-extrabold hover:text-brand-700">{job.title}</Link><p className="mt-1 text-sm text-muted">{job.company}</p></div><p className="font-bold text-ink">{job.salary}</p></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted"><span className="flex items-center gap-1.5"><MapPin className="size-4" />{job.location} · {job.arrangement}</span><span className="flex items-center gap-1.5"><Clock3 className="size-4" />{job.posted}</span><StatusBadge variant="green">{job.type}</StatusBadge></div><div className="mt-4 flex flex-wrap gap-2">{job.skills.map((skill) => <span key={skill} className="rounded-lg bg-canvas px-2.5 py-1 text-xs font-medium text-muted">{skill}</span>)}</div></div></div></article>; }
function FilterSelect({ label, name, value, options }: { label: string; name: string; value?: string; options: string[][] }) { return <label><span className="field-label">{label}</span><select className="field py-2.5" name={name} defaultValue={value ?? ""}>{options.map(([optionValue, optionLabel]) => <option value={optionValue} key={optionValue}>{optionLabel}</option>)}</select></label>; }
function displayLabel(value: string) { return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
function relativeDate(value: string) { const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000)); return days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`; }
