# LinkedIn Secondary-Data Pipeline

## Purpose

This pipeline keeps four evidence classes separate:

| Class | Examples | How it enters the database |
|---|---|---|
| Real secondary data | Industries, skills, source companies, selected part-time vacancies and job-skill links | Reproducible Kaggle ETL |
| Dummy/test data | Students, employer accounts, student skills, availability, test vacancies and schedules | Controlled test fixtures |
| System-generated data | Saved jobs, applications, histories, moderation events and notifications | Application workflows and database triggers |
| Real evaluation data | Tester feedback and evaluation findings | Separate research/evaluation records, not seed data |

Imported LinkedIn vacancies are historical research samples. They use
`origin = secondary`, preserve source identifiers and dates, and do not accept
in-platform applications. Complete application/employer-review tests use clearly
labelled dummy vacancies owned by test employers.

## Source

- Dataset: [LinkedIn Job Postings (2023–2024)](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)
- Provider: Kaggle, Arsh Koneru and collaborator
- Dataset version should be recorded at download time.
- Do not redistribute the raw archive in this repository.

Expected extracted files:

```text
data/raw/linkedin-job-postings/
  postings.csv
  jobs/
    job_skills.csv
    job_industries.csv
  mappings/
    skills.csv
    industries.csv
  companies/
    companies.csv
    employee_counts.csv
```

## 1. Download and extract

Download the dataset from Kaggle into `data/raw/linkedin-job-postings`.
With the Kaggle CLI configured:

```powershell
kaggle datasets download -d arshkon/linkedin-job-postings -p data/raw --unzip
```

If the archive extracts into a differently named directory, pass that directory
to the preparation command with `--input`.

## 2. Prepare a deterministic part-time sample

```powershell
npm run data:prepare -- --input data/raw/linkedin-job-postings --limit 100
```

Optional location filter:

```powershell
npm run data:prepare -- --input data/raw/linkedin-job-postings --limit 100 --location Dublin
```

The preparation script:

1. Streams `postings.csv` instead of loading the 500+ MB file into memory.
2. Keeps rows whose normalized work type is `parttime`.
3. Requires a usable title, location, description and disclosed salary.
4. Selects a deterministic sample using a seeded SHA-256 score.
5. Resolves source companies, latest employee counts, industries and skills.
6. Preserves original job/company identifiers, URLs, listed dates and expiry dates.
7. Writes `data/processed/linkedin-part-time-sample.json` with selection statistics.

Reusing the same source version, filter, seed and limit produces the same sample.
The sample is suitable for demonstrating the artefact; it must not be described
as a new statistically representative sample of the full market.

## 3. Apply database migrations

Apply these files to Supabase in order:

1. `202608190001_initial_schema.sql`
2. `202608200001_workflow_integrity.sql`
3. `202608200002_dataset_provenance.sql`
4. `seed.sql`

The third migration creates `source_datasets`, `source_companies`, provenance
columns, and rules separating historical/reference jobs from platform vacancies.

## 4. Load the prepared sample

The loader requires a Supabase service-role key because public clients must never
be allowed to insert trusted secondary data. Add the key only to local
`.env.local` and never prefix it with `NEXT_PUBLIC_`:

```text
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Run:

```powershell
npm run data:load -- data/processed/linkedin-part-time-sample.json
```

The loader upserts by stable source identifiers, so rerunning the same prepared
sample does not create duplicate source jobs or companies.

## 5. Dummy/test fixtures

Create confirmed Auth accounts separately for:

- One student with skills, availability and preferences
- One verified employer with a company profile
- Optionally one pending employer to test verification gating

Test employers should create test vacancies through the application. Those rows
use `origin = test` or `origin = user`, include schedules, and accept platform
applications. Never relabel a Kaggle company as an authenticated employer.

## 6. Validation queries

```sql
select origin, count(*) from public.jobs group by origin order by origin;

select count(*) as secondary_jobs
from public.jobs
where origin = 'secondary'
  and source_dataset_id is not null
  and accepts_platform_applications = false;

select count(*) as orphan_job_skills
from public.job_skills js
left join public.jobs j on j.id = js.job_id
left join public.skills s on s.id = js.skill_id
where j.id is null or s.id is null;

select source_job_id, count(*)
from public.jobs
where source_job_id is not null
group by source_dataset_id, source_job_id
having count(*) > 1;
```

All four queries should return valid counts, zero orphans, and zero duplicates.

## Methodological boundary

The Kaggle data describes vacancy-market characteristics. It does not prove
student preferences. Student needs and evaluation claims must be supported by
primary research and tester feedback. The application should always distinguish
historical secondary vacancies from active prototype vacancies.
