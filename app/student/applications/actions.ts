"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/require-profile";
import { calculateMatch, type EmploymentType, type ExperienceLevel, type WorkArrangement } from "@/lib/matching";

export async function applyToJob(jobId: string, formData: FormData) {
  const parsedId = z.uuid().safeParse(jobId);
  const coverNote = z.string().trim().max(2000).safeParse(formData.get("coverNote") || "");
  if (!parsedId.success || !coverNote.success) redirect(`/jobs/${jobId}?error=application`);
  const { supabase, user } = await requireProfile("student");

  const [{ data: student }, { data: studentSkills }, { data: availability }, { data: job }] = await Promise.all([
    supabase.from("students").select("experience_level, preferred_job_type, latitude, longitude, location_text, preferred_distance_km, preferred_weekly_hours, remote_preference").eq("id", user.id).single(),
    supabase.from("student_skills").select("skill_id").eq("student_id", user.id),
    supabase.from("student_availability").select("day, start_time, end_time").eq("student_id", user.id),
    supabase
      .from("jobs")
      .select("id, experience_level, employment_type, latitude, longitude, location_text, weekly_hours, work_arrangement, job_skills(skill_id, required, skills(name)), job_schedule(day, start_time, end_time)")
      .eq("id", parsedId.data)
      .eq("status", "active")
      .eq("accepts_platform_applications", true)
      .gte("closing_date", new Date().toISOString().slice(0, 10))
      .maybeSingle(),
  ]);
  if (!student || !job) redirect(`/jobs/${jobId}?error=application`);

  const match = calculateMatch({
    skillIds: (studentSkills ?? []).map((skill) => skill.skill_id),
    experienceLevel: student.experience_level as ExperienceLevel,
    preferredJobType: student.preferred_job_type as EmploymentType | null,
    availability: (availability ?? []).map((slot) => ({ day: slot.day, startTime: slot.start_time, endTime: slot.end_time })),
    latitude: numericOrNull(student.latitude),
    longitude: numericOrNull(student.longitude),
    locationText: student.location_text,
    preferredDistanceKm: numericOrNull(student.preferred_distance_km),
    preferredWeeklyHours: numericOrNull(student.preferred_weekly_hours),
    remotePreference: student.remote_preference as WorkArrangement | null,
  }, {
    skills: (job.job_skills ?? []).map((skill) => ({
      skillId: skill.skill_id,
      name: first(skill.skills)?.name ?? null,
      required: skill.required,
    })),
    experienceLevel: job.experience_level as ExperienceLevel,
    employmentType: job.employment_type as EmploymentType,
    schedule: (job.job_schedule ?? []).map((slot) => ({ day: slot.day, startTime: slot.start_time, endTime: slot.end_time })),
    latitude: numericOrNull(job.latitude),
    longitude: numericOrNull(job.longitude),
    locationText: job.location_text,
    weeklyHours: numericOrNull(job.weekly_hours),
    workArrangement: job.work_arrangement as WorkArrangement,
  });

  const { error } = await supabase.from("applications").insert({
    job_id: parsedId.data,
    student_id: user.id,
    cover_note: coverNote.data || null,
    status: "submitted",
    match_score: match.score,
    match_breakdown: {
      version: 1,
      calculated_at: new Date().toISOString(),
      criteria: match.breakdown,
      reasons: match.reasons,
      warnings: match.warnings,
    },
  });
  if (error) {
    const reason = error.code === "23505" ? "duplicate" : "application";
    redirect(`/jobs/${jobId}?error=${reason}`);
  }
  revalidatePath("/student/applications");
  redirect("/student/applications?applied=1");
}

export async function saveJob(jobId: string) {
  const parsedId = z.uuid().safeParse(jobId);
  if (!parsedId.success) return;
  const { supabase, user } = await requireProfile("student");
  await supabase.from("saved_jobs").upsert(
    { student_id: user.id, job_id: parsedId.data },
    { onConflict: "student_id,job_id" },
  );
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/student/saved-jobs");
  redirect(`/jobs/${jobId}?saved=1`);
}

function first<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function numericOrNull(value: number | string | null): number | null {
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
