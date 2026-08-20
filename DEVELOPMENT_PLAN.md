# Student Local Jobs Platform — Development Plan

## 1. Project outcome

Build a responsive research prototype that proves three complete, connected workflows:

1. A student registers, completes a profile, searches and filters local part-time jobs, understands a suitability score, saves a job, applies, and tracks the application.
2. An employer registers, is verified, creates and manages a structured vacancy, reviews applicants, and updates application statuses.
3. An administrator verifies employers, moderates vacancies, and manages platform trust.

The prototype should favour complete, explainable workflows over commercial-scale features.

## 2. Analysis of the supplied brief

### What is already well defined

- The three user roles and their core journeys are clear.
- Next.js and Supabase are appropriate for a small, defensible research artefact.
- The proposed rule-based matching system is explainable and testable.
- The required search facets follow directly from the research evidence.
- The proposed implementation order has sensible dependencies.
- The scope explicitly excludes costly distractions such as chat, payments, and advanced AI.

### Decisions to resolve before implementation

The following refinements should be treated as part of the approved technical design:

- Use one `profiles` row per Supabase Auth user. Student and employer records use the profile ID as their primary key.
- Users select only `student` or `employer` during public registration. Administrator accounts are assigned securely, never through the registration form.
- Represent work arrangement as `onsite`, `hybrid`, or `remote`, instead of a single remote boolean.
- Store job schedules in a child table rather than one free-text `working_hours` field. This makes availability matching possible.
- Store latitude and longitude for students and jobs. Text location remains visible, while coordinates support distance matching.
- Store salaries as minimum, maximum, currency, and pay period. Validate that maximum is not below minimum.
- Prevent duplicate saved jobs and duplicate applications with database unique constraints.
- Only verified employers may publish an active job. Unverified employers may save drafts.
- Keep match scores reproducible: calculate from stored profile/job facts and store the score plus a criterion breakdown when an application is submitted.
- Add audit fields (`created_at`, `updated_at`) and moderation fields to important tables.
- Treat notifications as a later enhancement unless required for the demonstration; status changes remain visible in dashboards.

## 3. Recommended architecture

### Application

- Next.js App Router with TypeScript
- Server Components for data-heavy pages
- Client Components only for interactive filters, forms, and optimistic actions
- Server Actions or Route Handlers for controlled mutations
- Responsive, accessible component library and shared design tokens
- Schema-based form validation on both client and server

### Backend

- Supabase Authentication for email/password authentication and password reset
- Supabase PostgreSQL for application data
- Row-Level Security (RLS) on every user-owned or protected table
- Supabase Storage only if employer logos or application documents enter the agreed MVP
- SQL migrations and seed data kept in source control

### Suggested project structure

```text
app/
  (public)/
  (auth)/
  student/
  employer/
  admin/
  api/
components/
  ui/
  jobs/
  dashboards/
  forms/
lib/
  supabase/
  auth/
  matching/
  validation/
supabase/
  migrations/
  seed.sql
tests/
```

## 4. MVP data model

### Identity and role records

- `profiles`: auth user ID, email, full name, role, onboarding state, timestamps
- `students`: profile ID, university, course, study level, location text, coordinates, travel distance, job/industry/remote/salary/hour preferences
- `employers`: profile ID, company/contact details, industry, size, location, description, website, verification status and review metadata

### Controlled values and matching data

- `skills`
- `student_skills` with unique `(student_id, skill_id)`
- `student_availability` with day, start time, end time and unique interval validation
- `job_skills` with required/preferred indicator
- `job_schedule` with day, start time, end time
- Optionally `industries` and `job_categories` lookup tables for consistent filtering

### Recruitment data

- `jobs`: employer, structured vacancy details, coordinates, work arrangement, salary fields, experience level, dates, positions and status
- `saved_jobs` with unique `(student_id, job_id)`
- `applications` with unique `(student_id, job_id)`, status, score, score breakdown and timestamps
- `application_status_history` for an auditable status timeline
- `employer_verification_history` for administrator decisions
- `job_moderation_history` if job moderation is demonstrated

### Important status values

- Role: `student`, `employer`, `admin`
- Verification: `pending`, `verified`, `rejected`
- Job: `draft`, `active`, `paused`, `closed`, `expired`
- Application: `submitted`, `under_review`, `shortlisted`, `interview`, `accepted`, `rejected`, `withdrawn`

## 5. Security and access model

- Public users can read only active, non-expired jobs and public employer information.
- Students can update only their own profile, skills, availability, saved jobs, and applications.
- Employers can update only their own company and vacancies and can read applications only for their vacancies.
- Employers cannot activate vacancies until verified.
- Students cannot alter employer-controlled application statuses; they may only withdraw eligible applications.
- Administrators can review employers, jobs, and users through explicit admin policies.
- Role checks must exist in both route protection and database RLS; hiding navigation is not security.
- Never expose the Supabase service-role key to browser code.

## 6. Matching model

Use the proposed weighted score for the first version:

| Criterion | Weight |
|---|---:|
| Skills | 30% |
| Experience level | 10% |
| Job type | 10% |
| Availability | 20% |
| Travel distance/location | 15% |
| Working hours | 10% |
| Remote preference | 5% |

Implementation rules:

- Each criterion returns a normalized value from 0 to 1.
- Missing optional student preferences should be neutral, not an automatic failure.
- Required constraints can be shown as warnings but should not silently hide a job unless used as an explicit filter.
- Skills score is matched required skills divided by total required skills.
- Availability compares job schedule intervals with student availability intervals.
- Distance uses coordinates; remote roles receive location compatibility according to the student's preference.
- Return both the overall percentage and plain-language reasons.
- Unit-test each criterion separately and test several fixed student/job fixtures end to end.
- Label the weights as prototype design values unless later primary research justifies changing them.

## 7. Delivery phases

The estimates below are focused development days for one developer and should be adjusted for the assignment deadline.

### Phase 0 — Requirements freeze and UX map (1–2 days)

- Confirm MVP boundaries and the refined decisions above.
- Turn each role journey into user stories and acceptance criteria.
- Create low-fidelity layouts for desktop and mobile.
- Define design tokens, reusable components, form patterns, and status badge conventions.
- Prepare a requirements traceability table linking research evidence to features and tests.

**Exit condition:** routes, flows, data fields, matching rules, and exclusions are agreed.

### Phase 1 — Foundation and security (2–4 days)

- Create the Next.js TypeScript project and environment configuration.
- Create Supabase local/project configuration and migration workflow.
- Implement schema, enums/check constraints, indexes, triggers, and initial RLS policies.
- Implement email/password registration, login, logout, and password reset.
- Implement role selection, profile creation trigger, middleware/layout guards, and role redirects.
- Establish shared UI shell, responsive navigation, error states, loading states, and form validation.
- Seed skills, industries, demo users, and sample vacancies.

**Exit condition:** each role can authenticate and can access only its permitted area.

### Phase 2 — Onboarding and profiles (3–5 days)

- Build student onboarding: personal details, skills, weekly availability, and preferences.
- Build employer onboarding: organisation/contact details and verification state.
- Add student and employer profile edit pages.
- Add profile completion calculation and incomplete-profile prompts.
- Validate time ranges, URLs, salary preferences, and travel distance.

**Exit condition:** both public roles can create complete, persisted profiles and safely edit only their own data.

### Phase 3 — Employer vacancy management (3–5 days)

- Build create/edit vacancy forms with structured skills, schedule, location, salary, and dates.
- Add draft, publish, pause, close, and expiry behaviour.
- Enforce verified-employer publishing in the database and application layer.
- Build employer jobs list and vacancy summary pages.
- Add public job cards and the job detail page.

**Exit condition:** a verified employer can manage the full vacancy lifecycle; an unverified employer cannot publish.

### Phase 4 — Search, filters, and saving (3–5 days)

- Build keyword search across title, company, and description.
- Add location/distance, skills, industry, experience, salary, work arrangement, job type, and date filters.
- Store filter state in URL query parameters for repeatability and sharing.
- Add sorting, pagination, empty states, and mobile collapsible filters.
- Add save/remove saved job and the saved-jobs page.

**Exit condition:** students can combine filters, compare structured cards, open details, and maintain a saved list.

### Phase 5 — Explainable matching (3–4 days)

- Implement pure matching functions for each weighted criterion.
- Add overall score, criterion breakdown, and explanation generation.
- Show recommended/top matches on student pages.
- Show “Why this job matches you” on job details.
- Add unit tests for exact boundary conditions and the three illustrative score tiers.

**Exit condition:** fixed inputs always generate an explainable, tested score and recommendations are ordered correctly.

### Phase 6 — Applications and applicant review (3–5 days)

- Add application submission with duplicate prevention and eligibility checks.
- Snapshot the match score/breakdown at application time.
- Build student application list, details/timeline, and withdrawal action.
- Build employer applicant list with vacancy and status filters.
- Add profile review and valid status transitions: review, shortlist, interview, accept, or reject.
- Record status history and surface updated status to students.

**Exit condition:** the complete student-to-employer application lifecycle works without cross-account data exposure.

### Phase 7 — Administration and moderation (2–4 days)

- Build statistics cards from real database queries.
- Build pending employer review and approve/reject flows.
- Build job moderation and basic user listings.
- Add decision notes/history and appropriate confirmation dialogs.
- Create the first admin account through a secure documented process.

**Exit condition:** an administrator can verify an employer and control whether its vacancy may become public.

### Phase 8 — Quality, evaluation, and handover (4–6 days)

- Add unit tests for matching and validation.
- Add integration tests for database constraints and RLS.
- Add end-to-end tests for the three role journeys.
- Test keyboard use, labels, contrast, focus states, error messages, and mobile layouts.
- Test loading, empty, expired, rejected, duplicate, and unauthorized states.
- Run usability sessions using the research tasks and capture findings consistently.
- Fix priority defects and document limitations.
- Prepare seeded demonstration accounts and a reliable demonstration script.
- Write setup, migration, deployment, architecture, and testing documentation.

**Exit condition:** all must-have acceptance tests pass and the application can be demonstrated from a clean setup.

## 8. Prioritized backlog

### Must have

- Authentication and role protection
- Student profile, skills, availability, and preferences
- Employer profile and administrator verification
- Structured vacancy create/edit/status management
- Public job search, filters, cards, and details
- Explainable suitability score
- Saved jobs
- Application submission and student tracking
- Employer applicant review and status changes
- Responsive and accessible primary journeys
- RLS and automated tests for critical access boundaries

### Should have if time permits

- Application status history UI
- Employer logo upload
- In-app status notifications
- Job/category lookup management
- CSV export for evaluation or reporting
- Basic platform charts

### Explicitly defer

- Live chat
- Payments
- AI/ML recommendations
- CV parsing
- Video interviews
- Complex analytics
- Third-party job-board integrations
- Native mobile applications

## 9. Test and acceptance matrix

| ID | Scenario | Acceptance result |
|---|---|---|
| A01 | Student registration | Account and student profile are created; student dashboard opens |
| A02 | Employer registration | Employer is pending and cannot publish an active job |
| A03 | Admin verification | Employer becomes verified and may publish |
| A04 | Vacancy creation | All structured fields persist and an active job is publicly visible |
| A05 | Combined search | All selected filters are reflected in the URL and returned jobs satisfy them |
| A06 | Matching | Score and explanation agree with fixed test inputs |
| A07 | Saved job | Save is idempotent and removal affects only the current student |
| A08 | Application | One application is stored; a duplicate is rejected cleanly |
| A09 | Employer review | Only the owning employer can view/update its applicants |
| A10 | Status tracking | Student sees the latest employer status and history |
| A11 | Authorization | Cross-role and cross-account access is rejected by RLS |
| A12 | Responsive UX | Core journeys work at mobile, tablet, and desktop widths |
| A13 | Accessibility | Primary journeys are keyboard-operable with visible focus and labelled controls |
| A14 | Expiry | Expired/closed jobs cannot receive applications and do not appear in active search |

## 10. Demonstration dataset

Seed enough controlled data to prove the research claims and matching behaviour:

- One administrator
- Two employers: one verified and one pending
- Three students with contrasting skills, availability, distance, and remote preferences
- At least 12 vacancies across several industries, locations, salary types, experience levels, and work arrangements
- Three deliberately designed vacancies that produce high, medium, and low match scores for the main demo student
- Applications in several statuses and a few saved jobs

Use obviously fictional names and data. The main demonstration path should not depend on live external data.

## 11. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope expansion | Freeze the must-have list and move additions to “should have” |
| Weak role security | Design RLS with the schema and test it before building all screens |
| Unreliable distance matching | Capture coordinates, define a distance formula, and keep location text for display |
| Misleading score | Expose criterion breakdown, document weights, and test fixed fixtures |
| Sparse demo data | Use deterministic seed data designed around evaluation scenarios |
| Research overclaiming | State that secondary evidence informed features; validate preferences with primary research |
| Late usability findings | Conduct a small formative test after search/matching, then a final evaluation |

## 12. Recommended schedule

A practical seven-week sequence is:

| Week | Target |
|---|---|
| 1 | Requirements freeze, UX map, project setup, schema, authentication |
| 2 | RLS, student/employer onboarding, profiles |
| 3 | Vacancy management, public job details |
| 4 | Search, filters, saved jobs |
| 5 | Matching engine and applications |
| 6 | Employer review, administration, formative usability fixes |
| 7 | Full testing, responsive/accessibility work, evaluation, documentation, demo rehearsal |

If time is shorter, preserve the end-to-end student and employer journeys and reduce administrative reporting and optional polish first.

## 13. Definition of done

The MVP is complete when:

- All three role journeys work from a clean seeded environment.
- Authorization is enforced by RLS, not only by the interface.
- The matching calculation is deterministic, tested, and explained to the user.
- Search and application data are structured and auditable.
- Core pages work on mobile and desktop and meet baseline accessibility expectations.
- Must-have acceptance tests pass.
- The repository contains setup, schema, test, deployment, known-limitations, and demonstration documentation.
- Evaluation evidence can be traced back to the research problem and requirements.

## 14. Immediate next implementation tasks

1. Confirm the refined data and matching decisions in this plan.
2. Scaffold the Next.js application and Supabase configuration.
3. Write the first migration, including RLS and seed lookup values.
4. Implement authentication and protected role layouts.
5. Verify access-control tests before proceeding to profile screens.
