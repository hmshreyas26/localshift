-- Separate research secondary data from user/test and system-generated data.
-- Apply after 202608200001_workflow_integrity.sql.

create type public.data_origin as enum ('secondary', 'test', 'user');

create table public.source_datasets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  provider text not null,
  source_url text not null,
  version text,
  license text,
  retrieved_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table public.source_companies (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.source_datasets(id) on delete cascade,
  source_company_id text not null,
  name text not null,
  description text,
  company_size text,
  employee_count integer check (employee_count is null or employee_count >= 0),
  country text,
  state text,
  city text,
  source_url text,
  source_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (dataset_id, source_company_id)
);

alter table public.jobs alter column employer_id drop not null;
alter table public.jobs
  add column origin public.data_origin not null default 'user',
  add column source_dataset_id uuid references public.source_datasets(id) on delete restrict,
  add column source_company_id uuid references public.source_companies(id) on delete set null,
  add column source_job_id text,
  add column source_url text,
  add column source_listed_at timestamptz,
  add column source_expiry_at timestamptz,
  add column accepts_platform_applications boolean not null default true,
  add column source_payload jsonb not null default '{}'::jsonb;

alter table public.jobs add constraint jobs_origin_ownership_check check (
  (
    origin = 'secondary'
    and employer_id is null
    and source_dataset_id is not null
    and source_job_id is not null
    and accepts_platform_applications = false
  )
  or
  (
    origin in ('test', 'user')
    and employer_id is not null
  )
);

create unique index jobs_source_identity_idx
  on public.jobs (source_dataset_id, source_job_id)
  where source_dataset_id is not null and source_job_id is not null;
create index source_companies_dataset_idx
  on public.source_companies (dataset_id, name);
create index jobs_origin_idx on public.jobs (origin, status);

create or replace function public.validate_job_publish()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'active' then
    if new.origin <> 'secondary' and not exists (
      select 1 from public.employers
      where id = new.employer_id and verification_status = 'verified'
    ) then
      raise exception 'Employer must be verified before publishing a job';
    end if;
    if new.closing_date < current_date then
      raise exception 'An active job cannot have a past prototype closing date';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create or replace function public.notify_application_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  vacancy public.jobs%rowtype;
begin
  select * into vacancy from public.jobs where id = new.job_id;

  if tg_op = 'INSERT' and vacancy.employer_id is not null then
    insert into public.notifications (
      recipient_id, type, title, message, link, payload
    ) values (
      vacancy.employer_id,
      'application_received',
      'New application received',
      new.student_name_snapshot || ' applied for ' || vacancy.title || '.',
      '/employer/applications',
      jsonb_build_object('application_id', new.id, 'job_id', new.job_id)
    );
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.notifications (
      recipient_id, type, title, message, link, payload
    ) values (
      new.student_id,
      'application_status',
      'Application status updated',
      'Your application for ' || vacancy.title || ' is now ' || replace(new.status::text, '_', ' ') || '.',
      '/student/applications',
      jsonb_build_object('application_id', new.id, 'job_id', new.job_id, 'status', new.status)
    );
  end if;
  return new;
end;
$$;

drop policy if exists "applications_insert_self" on public.applications;
create policy "applications_insert_self"
  on public.applications for insert
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.jobs j
      where j.id = applications.job_id
        and j.status = 'active'
        and j.closing_date >= current_date
        and j.accepts_platform_applications = true
    )
  );

alter table public.source_datasets enable row level security;
alter table public.source_companies enable row level security;

create policy "source_datasets_public_read"
  on public.source_datasets for select using (true);
create policy "source_companies_public_read"
  on public.source_companies for select using (true);

grant select on public.source_datasets, public.source_companies to anon, authenticated;

comment on table public.source_datasets is
  'Provenance records for real secondary datasets used by the research artefact.';
comment on table public.source_companies is
  'Read-only source organisations; these are not authenticated employer accounts.';
comment on column public.jobs.accepts_platform_applications is
  'False for historical/reference vacancies; platform applications belong only to managed prototype vacancies.';
comment on column public.jobs.closing_date is
  'Prototype display window. For secondary jobs, the original expiry is preserved separately in source_expiry_at.';
