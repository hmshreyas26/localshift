import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parse } from "csv-parse";

type Row = Record<string, string>;
type Candidate = {
  score: number;
  job: Record<string, unknown> & { source_job_id: string; source_company_id: string | null };
};

const args = readArgs(process.argv.slice(2));
const rawRoot = resolve(args.input ?? "data/raw/linkedin-job-postings");
const output = resolve(args.output ?? "data/processed/linkedin-part-time-sample.json");
const limit = Math.max(1, Number(args.limit ?? 100));
const seed = args.seed ?? "localshift-research-v1";
const locationFilter = args.location?.toLowerCase();

const files = {
  postings: join(rawRoot, "postings.csv"),
  jobSkills: join(rawRoot, "jobs", "job_skills.csv"),
  skills: join(rawRoot, "mappings", "skills.csv"),
  jobIndustries: join(rawRoot, "jobs", "job_industries.csv"),
  industries: join(rawRoot, "mappings", "industries.csv"),
  companies: join(rawRoot, "companies", "companies.csv"),
  employeeCounts: join(rawRoot, "companies", "employee_counts.csv"),
};

const stats = { scanned: 0, partTime: 0, complete: 0, selected: 0, excludedMissingSalary: 0, excludedLocation: 0 };
const candidates: Candidate[] = [];

for await (const row of rows(files.postings)) {
  stats.scanned += 1;
  const workType = normalize(pick(row, "formatted_work_type", "work_type"));
  if (workType !== "parttime") continue;
  stats.partTime += 1;
  const location = pick(row, "location");
  if (locationFilter && !location.toLowerCase().includes(locationFilter)) { stats.excludedLocation += 1; continue; }
  const title = pick(row, "title").trim();
  const description = cleanText(pick(row, "description"));
  const sourceJobId = pick(row, "job_id");
  if (!sourceJobId || title.length < 3 || description.length < 50 || !location) continue;
  const salaryMin = numberOrNull(pick(row, "min_salary", "med_salary", "max_salary"));
  const salaryMax = numberOrNull(pick(row, "max_salary", "med_salary", "min_salary"));
  if (salaryMin === null) { stats.excludedMissingSalary += 1; continue; }
  stats.complete += 1;
  candidates.push({
    score: sampleScore(seed, sourceJobId),
    job: {
      source_job_id: sourceJobId,
      source_company_id: pick(row, "company_id") || null,
      title,
      description,
      location,
      salary_min: salaryMin,
      salary_max: salaryMax && salaryMax >= salaryMin ? salaryMax : salaryMin,
      currency: (pick(row, "currency") || "USD").slice(0, 3).toUpperCase(),
      pay_period: mapPayPeriod(pick(row, "pay_period")),
      experience_level: mapExperience(pick(row, "formatted_experience_level")),
      work_arrangement: truthy(pick(row, "remote_allowed")) ? "remote" : "onsite",
      source_url: pick(row, "job_posting_url") || null,
      source_listed_at: epochToIso(pick(row, "original_listed_time", "listed_time")),
      source_expiry_at: epochToIso(pick(row, "expiry")),
      application_type: pick(row, "application_type") || null,
    },
  });
  if (candidates.length > limit * 3) candidates.sort((a, b) => a.score - b.score).splice(limit);
}

candidates.sort((a, b) => a.score - b.score).splice(limit);
stats.selected = candidates.length;
const selectedJobIds = new Set(candidates.map((item) => item.job.source_job_id));
const selectedCompanyIds = new Set(candidates.map((item) => item.job.source_company_id).filter((id): id is string => Boolean(id)));

const skillNames = await readLookup(files.skills, ["skill_abr", "skill_id"], ["skill_name", "name"]);
const industryNames = await readLookup(files.industries, ["industry_id"], ["industry_name", "name"]);
const jobSkills = new Map<string, Set<string>>();
for await (const row of rows(files.jobSkills)) {
  const jobId = pick(row, "job_id");
  if (!selectedJobIds.has(jobId)) continue;
  const skillId = pick(row, "skill_abr", "skill_id");
  const name = skillNames.get(skillId);
  if (name) addToSet(jobSkills, jobId, name);
}
const jobIndustries = new Map<string, Set<string>>();
for await (const row of rows(files.jobIndustries)) {
  const jobId = pick(row, "job_id");
  if (!selectedJobIds.has(jobId)) continue;
  const name = industryNames.get(pick(row, "industry_id"));
  if (name) addToSet(jobIndustries, jobId, name);
}

const companies = new Map<string, Record<string, unknown>>();
for await (const row of rows(files.companies)) {
  const id = pick(row, "company_id");
  if (!selectedCompanyIds.has(id)) continue;
  companies.set(id, {
    source_company_id: id,
    name: pick(row, "name") || "Unknown company",
    description: cleanText(pick(row, "description")) || null,
    company_size: pick(row, "company_size") || null,
    country: pick(row, "country") || null,
    state: pick(row, "state") || null,
    city: pick(row, "city") || null,
    source_url: pick(row, "url") || null,
  });
}
const latestCounts = new Map<string, { time: number; count: number }>();
for await (const row of rows(files.employeeCounts)) {
  const id = pick(row, "company_id");
  if (!selectedCompanyIds.has(id)) continue;
  const time = Number(pick(row, "time_recorded")) || 0;
  const count = Number(pick(row, "employee_count"));
  if (Number.isFinite(count) && (!latestCounts.has(id) || latestCounts.get(id)!.time < time)) latestCounts.set(id, { time, count });
}
for (const [id, value] of latestCounts) if (companies.has(id)) companies.get(id)!.employee_count = value.count;

const jobs = candidates.map(({ job }) => ({
  ...job,
  company: job.source_company_id ? companies.get(job.source_company_id) ?? null : null,
  skills: [...(jobSkills.get(job.source_job_id) ?? [])].sort(),
  industries: [...(jobIndustries.get(job.source_job_id) ?? [])].sort(),
}));

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify({
  dataset: {
    slug: "kaggle-linkedin-job-postings-2023-2024",
    name: "LinkedIn Job Postings (2023–2024)",
    provider: "Kaggle / Arsh Koneru",
    source_url: "https://www.kaggle.com/datasets/arshkon/linkedin-job-postings",
    selection: { work_type: "part-time", requires_salary: true, location: args.location ?? null, limit, seed },
  },
  stats,
  jobs,
}, null, 2));
console.log(`Prepared ${jobs.length} jobs from ${stats.scanned} postings → ${output}`);

async function* rows(file: string): AsyncGenerator<Row> {
  const parser = createReadStream(file).pipe(parse({ columns: true, bom: true, skip_empty_lines: true, relax_quotes: true, relax_column_count: true }));
  for await (const row of parser) yield row as Row;
}
async function readLookup(file: string, idColumns: string[], nameColumns: string[]) { const map = new Map<string, string>(); for await (const row of rows(file)) { const id = pick(row, ...idColumns); const name = pick(row, ...nameColumns); if (id && name) map.set(id, name.trim()); } return map; }
function pick(row: Row, ...keys: string[]) { for (const key of keys) if (row[key]?.trim()) return row[key].trim(); return ""; }
function normalize(value: string) { return value.toLowerCase().replace(/[^a-z]/g, ""); }
function cleanText(value: string) { return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim(); }
function numberOrNull(value: string) { const number = Number(value); return Number.isFinite(number) && number >= 0 ? number : null; }
function truthy(value: string) { return ["1", "true", "yes"].includes(value.toLowerCase()); }
function mapPayPeriod(value: string) { const normalized = normalize(value); return (["hour", "day", "week", "month", "year"] as const).find((item) => normalized.startsWith(item)) ?? "year"; }
function mapExperience(value: string) { const normalized = value.toLowerCase(); if (normalized.includes("entry") || normalized.includes("intern")) return "entry_level"; if (!normalized) return "no_experience"; return "intermediate"; }
function epochToIso(value: string) { const number = Number(value); if (!Number.isFinite(number) || number <= 0) return null; const millis = number < 10_000_000_000 ? number * 1000 : number; return new Date(millis).toISOString(); }
function sampleScore(seedValue: string, id: string) { return createHash("sha256").update(`${seedValue}:${id}`).digest().readUInt32BE(0); }
function addToSet(map: Map<string, Set<string>>, key: string, value: string) { if (!map.has(key)) map.set(key, new Set()); map.get(key)!.add(value); }
function readArgs(values: string[]) { const result: Record<string, string> = {}; for (let index = 0; index < values.length; index += 1) { const current = values[index]; if (!current.startsWith("--")) continue; const [key, inline] = current.slice(2).split("=", 2); result[key] = inline ?? values[++index]; } return result; }
