-- Student fact required by the approved explainable matching model.

alter table public.students
  add column if not exists experience_level public.experience_level not null default 'no_experience';

comment on column public.students.experience_level is
  'Student self-reported experience tier used by the deterministic matching engine.';
