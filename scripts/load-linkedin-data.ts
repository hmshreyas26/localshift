import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { createClient } from "@supabase/supabase-js";

try { loadEnvFile(".env.local"); } catch { /* Environment may already be configured. */ }
const input = resolve(process.argv[2] ?? "data/processed/linkedin-part-time-sample.json");
const payload = JSON.parse(readFileSync(input, "utf8")) as PreparedPayload;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL and non-public SUPABASE_SERVICE_ROLE_KEY are required.");
const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: dataset, error: datasetError } = await supabase.from("source_datasets").upsert({
  slug: payload.dataset.slug,
  name: payload.dataset.name,
  provider: payload.dataset.provider,
  source_url: payload.dataset.source_url,
  retrieved_at: new Date().toISOString(),
  notes: JSON.stringify(payload.dataset.selection),
}, { onConflict: "slug" }).select("id").single();
if (datasetError || !dataset) throw datasetError ?? new Error("Dataset upsert failed");

const uniqueCompanies = [...new Map(payload.jobs.filter((job) => job.company).map((job) => [job.company!.source_company_id, job.company!])).values()];
const companyIdBySource = new Map<string, string>();
for (const batch of chunks(uniqueCompanies, 100)) {
  const { data, error } = await supabase.from("source_companies").upsert(batch.map((company) => ({ ...company, dataset_id: dataset.id })), { onConflict: "dataset_id,source_company_id" }).select("id, source_company_id");
  if (error) throw error;
  data?.forEach((company) => companyIdBySource.set(company.source_company_id, company.id));
}

const industryNames = [...new Set(payload.jobs.flatMap((job) => job.industries))];
const skillNames = [...new Set(payload.jobs.flatMap((job) => job.skills))];
const industries = await upsertLookups("industries", industryNames);
const skills = await upsertLookups("skills", skillNames);
const closingDate = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
const jobIdBySource = new Map<string, string>();

for (const batch of chunks(payload.jobs, 50)) {
  const rows = batch.map((job) => ({
    employer_id: null,
    company_name_snapshot: job.company?.name ?? "Source employer unavailable",
    title: job.title,
    description: job.description,
    industry_id: job.industries[0] ? industries.get(job.industries[0]) ?? null : null,
    employment_type: "part_time",
    experience_level: job.experience_level,
    location_text: job.location,
    work_arrangement: job.work_arrangement,
    salary_min: job.salary_min,
    salary_max: job.salary_max,
    currency: job.currency,
    pay_period: job.pay_period,
    closing_date: closingDate,
    status: "active",
    origin: "secondary",
    source_dataset_id: dataset.id,
    source_company_id: job.source_company_id ? companyIdBySource.get(job.source_company_id) ?? null : null,
    source_job_id: job.source_job_id,
    source_url: job.source_url,
    source_listed_at: job.source_listed_at,
    source_expiry_at: job.source_expiry_at,
    accepts_platform_applications: false,
    source_payload: { application_type: job.application_type },
  }));
  const { data, error } = await supabase.from("jobs").upsert(rows, { onConflict: "source_dataset_id,source_job_id" }).select("id, source_job_id");
  if (error) throw error;
  data?.forEach((job) => jobIdBySource.set(job.source_job_id, job.id));
}

for (const batch of chunks(payload.jobs, 25)) {
  const ids = batch.map((job) => jobIdBySource.get(job.source_job_id)).filter((id): id is string => Boolean(id));
  if (ids.length) { await supabase.from("job_skills").delete().in("job_id", ids); }
  const rows = batch.flatMap((job) => job.skills.map((name) => ({ job_id: jobIdBySource.get(job.source_job_id)!, skill_id: skills.get(name)!, required: true }))).filter((row) => row.job_id && row.skill_id);
  if (rows.length) { const { error } = await supabase.from("job_skills").insert(rows); if (error) throw error; }
}
console.log(`Loaded ${payload.jobs.length} secondary jobs, ${uniqueCompanies.length} source companies, ${skillNames.length} skills, and ${industryNames.length} industries.`);

async function upsertLookups(table: "skills" | "industries", names: string[]) { const map = new Map<string, number>(); for (const batch of chunks(names, 100)) { const { data, error } = await supabase.from(table).upsert(batch.map((name) => ({ name, slug: slugify(name) })), { onConflict: "slug" }).select("id, name"); if (error) throw error; data?.forEach((row) => map.set(row.name, row.id)); } return map; }
function slugify(value: string) { return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100); }
function chunks<T>(values: T[], size: number) { const result: T[][] = []; for (let index = 0; index < values.length; index += size) result.push(values.slice(index, index + size)); return result; }

type PreparedPayload = {
  dataset: { slug: string; name: string; provider: string; source_url: string; selection: Record<string, unknown> };
  jobs: Array<{
    source_job_id: string; source_company_id: string | null; title: string; description: string; location: string;
    salary_min: number; salary_max: number; currency: string; pay_period: string; experience_level: string;
    work_arrangement: string; source_url: string | null; source_listed_at: string | null; source_expiry_at: string | null;
    application_type: string | null; skills: string[]; industries: string[];
    company: null | { source_company_id: string; name: string; description: string | null; company_size: string | null; employee_count?: number; country: string | null; state: string | null; city: string | null; source_url: string | null };
  }>;
};
