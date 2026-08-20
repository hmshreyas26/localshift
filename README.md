# LocalShift

LocalShift is a Next.js and Supabase research prototype that connects university students with transparent local part-time jobs. Matching considers both technical fit and practical fit such as availability, working hours, location, and work arrangement.

## Current milestone

Implemented:

- Responsive public landing, job search preview, and job detail preview
- Email/password registration, login, confirmation callback, logout, and password-reset request
- Student, employer, and administrator protected application shells
- Student profile with skills, availability, and job preferences
- Employer profile with private contact details and verification status
- Initial dashboards for all three roles
- Full initial PostgreSQL schema, lookup seed data, constraints, indexes, triggers, and RLS policies
- Database enforcement preventing self-assigned administrator roles and employer self-verification
- Database enforcement preventing unverified employers from publishing vacancies

Vacancy CRUD, live database search, matching, applications, and administrator review are the next implementation milestones.

## Local setup

Requirements:

- Node.js 20+
- A Supabase project, or the Supabase CLI and Docker for local Supabase

Install and configure:

```bash
npm install
cp .env.example .env.local
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env.local
```

Add the Supabase project URL and publishable key to `.env.local`. Legacy
Supabase projects may use `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead. Do not place
the secret or service-role key in any `NEXT_PUBLIC_*` variable.

Apply the database files in order:

1. `supabase/migrations/202608190001_initial_schema.sql`
2. `supabase/migrations/202608200001_workflow_integrity.sql`
3. `supabase/migrations/202608200002_dataset_provenance.sql`
4. `supabase/seed.sql`

When using the Supabase CLI locally:

```bash
supabase start
supabase db reset
npm run dev
```

Open `http://localhost:3000`.

## Test accounts

The configured hosted Supabase project contains these confirmed demonstration
accounts:

| Role | Email | Password | Current state |
|---|---|---|---|
| Student | `student.test@localshift-demo.com` | `StudentTest#2026!` | Registered student; profile onboarding incomplete |
| Employer | `employer.test@localshift-demo.com` | `EmployerTest#2026!` | Registered and verified employer |
| Administrator | `admin@gmail.com` | `AdminTest#2026!` | Confirmed administrator account |

Use these accounts only for prototype development and functional testing. Do
not reuse these passwords for personal accounts or a real production system.
The employer has been verified and can publish active vacancies. The
administrator account can access `/admin/dashboard`.

### Browser-extension hydration warnings

If the Next.js development overlay reports a hydration mismatch containing an
attribute such as `bis_skin_checked`, a browser security extension (commonly
Bitdefender TrafficLight) changed the page HTML before React started. This is
not application-generated markup. Disable that extension for `localhost`, or
open the application in a private browser window with extensions disabled,
then reload the page.

## Administrator bootstrap

Public registration deliberately permits only student and employer accounts. After registering the intended administrator, assign the role through the Supabase SQL editor using a trusted database session:

```sql
update public.profiles
set role = 'admin'
where email = 'administrator@example.com';
```

Never expose role assignment as a public browser action.

## Quality commands

```bash
npm run lint
npm run typecheck
npm run build
```

## Important files

- `DEVELOPMENT_PLAN.md` — implementation roadmap, acceptance tests, and scope
- `DATABASE_DESIGN.md` — ERD, table catalogue, lifecycles, integrity rules, and RLS matrix
- `DATA_PIPELINE.md` — reproducible Kaggle preparation, provenance, loading, and validation workflow
- `supabase/migrations/202608190001_initial_schema.sql` — schema and RLS source of truth
- `supabase/migrations/202608200001_workflow_integrity.sql` — workflow snapshots, notifications, and audit hardening
- `supabase/seed.sql` — controlled industries and skills
- `.env.example` — required environment variables

## Research constraint

Matching weights are prototype design values until primary research justifies them. The interface must display the criterion breakdown rather than presenting the score as an opaque or objective hiring decision.
