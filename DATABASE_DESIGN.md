# LocalShift Database Design

## 1. Design goals

The PostgreSQL database supports three complete and auditable journeys:

- Students maintain matching facts, discover jobs, save vacancies, apply once, and track status.
- Employers maintain a private company record, publish only after verification, manage vacancies, and review only their applicants.
- Administrators verify employers, moderate vacancies, and audit trust-related decisions.

Supabase Auth owns credentials and sessions. Application tables reference the Auth user UUID but never store passwords.

## 2. Entity relationship model

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : owns
    PROFILES ||--o| STUDENTS : "role = student"
    PROFILES ||--o| EMPLOYERS : "role = employer"

    STUDENTS ||--o{ STUDENT_SKILLS : has
    SKILLS ||--o{ STUDENT_SKILLS : selected
    STUDENTS ||--o{ STUDENT_AVAILABILITY : provides
    INDUSTRIES ||--o{ STUDENTS : preferred

    EMPLOYERS ||--o{ JOBS : posts
    SOURCE_DATASETS ||--o{ SOURCE_COMPANIES : contains
    SOURCE_DATASETS ||--o{ JOBS : supplies
    SOURCE_COMPANIES ||--o{ JOBS : originally_posted
    INDUSTRIES ||--o{ EMPLOYERS : classifies
    INDUSTRIES ||--o{ JOBS : classifies
    JOBS ||--o{ JOB_SKILLS : requires
    SKILLS ||--o{ JOB_SKILLS : classifies
    JOBS ||--o{ JOB_SCHEDULE : schedules

    STUDENTS ||--o{ SAVED_JOBS : saves
    JOBS ||--o{ SAVED_JOBS : saved
    STUDENTS ||--o{ APPLICATIONS : submits
    JOBS ||--o{ APPLICATIONS : receives
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : records

    EMPLOYERS ||--o{ EMPLOYER_VERIFICATION_HISTORY : audited
    JOBS ||--o{ JOB_MODERATION_HISTORY : audited
    PROFILES ||--o{ NOTIFICATIONS : receives
```

## 3. Table catalogue

### Identity and role specialisation

| Table | Purpose | Ownership |
|---|---|---|
| `auth.users` | Supabase-managed credentials and sessions | Supabase Auth |
| `profiles` | Common identity, application role, and onboarding state | The user; admins may review |
| `students` | Study details, location, and job preferences | The student |
| `employers` | Organisation, private contact details, and verification | Employer profile; verification is admin-only |

`students.id` and `employers.id` are both primary keys and foreign keys to `profiles.id`. A registration trigger creates exactly one appropriate role record.

### Controlled matching vocabulary

| Table | Purpose |
|---|---|
| `industries` | Consistent employer, job, and preference classification |
| `skills` | Controlled skills used by profiles, filters, and matching |
| `student_skills` | Many-to-many student skill selection |
| `student_availability` | One or more available time intervals per weekday |
| `job_skills` | Required or preferred skills per vacancy |
| `job_schedule` | Structured working intervals used by availability matching |

Controlled lookup rows prevent spelling variants from weakening filters and matching.

### Recruitment workflow

| Table | Purpose | Important rule |
|---|---|---|
| `jobs` | Structured vacancy information | Only verified employers can activate a vacancy |
| `saved_jobs` | Student shortlist | Unique per student and job |
| `applications` | Application and match snapshot | Unique per student and job; submitted facts are immutable |
| `application_status_history` | Status audit timeline | Written automatically by trigger |
| `notifications` | In-app workflow updates | Visible only to the recipient |

The application stores `match_score` and `match_breakdown` as a submission-time snapshot. Later profile changes therefore do not rewrite historical recruitment evidence.

Secondary vacancies have `origin = secondary`, preserve their dataset/job/company
identifiers, and do not claim ownership by an authenticated employer. They can be
searched, matched, and saved as research samples, but do not accept platform
applications. Test and user-created vacancies remain the source for the complete
application and employer-review workflow.

### Trust and moderation

| Table | Purpose |
|---|---|
| `employer_verification_history` | Records every employer verification status change |
| `job_moderation_history` | Records administrator vacancy moderation actions and notes |

Employer verification fields are protected by a trigger in addition to RLS. Employers cannot verify themselves or forge reviewer metadata.
Trusted database sessions can bootstrap the first administrator; normal browser
sessions must pass the same administrator-profile check as the RLS policies.

## 4. Status lifecycles

### Employer verification

```text
pending → verified
pending → rejected
rejected → pending
verified → rejected
```

Only an administrator may change verification status. Every change creates history and an employer notification.

### Vacancy

```text
draft → active → paused → active
                 └──────→ closed
active ─────────────────→ closed
active ─────────────────→ expired
```

- Pending or rejected employers may keep drafts but cannot activate them.
- Active jobs require a current closing date.
- Public queries see only active, non-expired jobs.

### Application

```text
submitted → under_review → shortlisted → interview → accepted
     └──────────────┴───────────┴───────────→ rejected
     └──────────────┴───────────┴───────────→ withdrawn (student)
```

Accepted, rejected, and withdrawn are treated as final for normal users. Every status change creates history and a student notification.

## 5. Integrity rules

- Primary and foreign keys enforce entity relationships.
- Unique keys prevent duplicate skills, schedules, saved jobs, and applications.
- Time ranges require `start_time < end_time`.
- Salary maximum cannot be below salary minimum.
- Coordinates are constrained to valid latitude and longitude values.
- Application and deadline checks reject submissions to closed or expired jobs.
- Application identity, job, cover note, matching evidence, and submission timestamp become immutable after insertion.
- Applicant names are snapshotted onto applications, avoiding exposure of the common profile table to employers.
- `updated_at` triggers make changes traceable across core mutable tables.

## 6. Row-level security matrix

| Resource | Public | Student | Employer | Administrator |
|---|---|---|---|---|
| Active jobs and job requirements | Read | Read | Read plus own drafts | Read/manage |
| Student profile and preferences | None | Own | Applicants to own jobs | Read/manage |
| Employer private contact details | None | None | Own | Read/manage |
| Saved jobs | None | Own | None | Not required |
| Applications | None | Own | Own-job applications | Read/manage |
| Application history | None | Own | Own-job applications | Read |
| Notifications | None | Own | Own | Own |
| Verification/moderation history | None | None | None | Read/write |

Route guards improve navigation, but PostgreSQL RLS remains the authoritative security boundary.

## 7. Index strategy

- `(status, closing_date, created_at desc)` supports the public vacancy feed.
- `(employer_id, status)` supports employer job management.
- `(industry_id)` supports a frequent search filter.
- `(job_id, status)` supports applicant review.
- `(student_id, applied_at desc)` supports student tracking.
- `(verification_status)` supports the administrator queue.
- `(recipient_id, read_at, created_at desc)` supports notification lists and unread counts.
- Audit tables are indexed by their parent and newest event.

Additional indexes should be justified with query plans after realistic seed data is loaded; the prototype does not need speculative commercial-scale indexing.

## 8. Migration order

Apply in this exact order:

1. `supabase/migrations/202608190001_initial_schema.sql`
2. `supabase/migrations/202608200001_workflow_integrity.sql`
3. `supabase/migrations/202608200002_dataset_provenance.sql`
4. `supabase/seed.sql`

The first migration creates the domain model and RLS. The second closes workflow-integrity gaps and adds audit notifications. The seed file adds controlled industries and skills.

## 9. Administrative bootstrap

Public registration permits only `student` and `employer`. Create an intended administrator through normal registration, then use a trusted SQL session:

```sql
update public.profiles
set role = 'admin'
where email = 'administrator@example.com';
```

Never expose administrator assignment or any service-role key in browser code.
