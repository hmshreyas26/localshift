"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/require-profile";

const studentSchema = z.object({
  university: z.string().trim().min(2).max(150),
  course: z.string().trim().min(2).max(150),
  studyLevel: z.string().trim().min(1).max(80),
  location: z.string().trim().min(2).max(150),
  distance: z.coerce.number().int().min(1).max(250),
  jobType: z.enum(["part_time", "temporary", "seasonal", "internship"]),
  arrangement: z.enum(["onsite", "hybrid", "remote"]),
  minimumSalary: z.coerce.number().min(0).max(10000),
  weeklyHours: z.coerce.number().int().min(1).max(40),
  experienceLevel: z.enum(["no_experience", "entry_level", "intermediate"]),
});

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export async function saveStudentProfile(formData: FormData) {
  const { supabase, user } = await requireProfile("student");
  const parsed = studentSchema.safeParse({
    university: formData.get("university"), course: formData.get("course"), studyLevel: formData.get("studyLevel"), location: formData.get("location"), distance: formData.get("distance"), jobType: formData.get("jobType"), arrangement: formData.get("arrangement"), minimumSalary: formData.get("minimumSalary"), weeklyHours: formData.get("weeklyHours"), experienceLevel: formData.get("experienceLevel"),
  });
  if (!parsed.success) redirect("/student/profile?error=validation");

  const { error } = await supabase.from("students").update({
    university: parsed.data.university,
    course: parsed.data.course,
    study_level: parsed.data.studyLevel,
    location_text: parsed.data.location,
    preferred_distance_km: parsed.data.distance,
    preferred_job_type: parsed.data.jobType,
    remote_preference: parsed.data.arrangement,
    minimum_salary: parsed.data.minimumSalary,
    preferred_weekly_hours: parsed.data.weeklyHours,
    experience_level: parsed.data.experienceLevel,
  }).eq("id", user.id);
  if (error) redirect("/student/profile?error=save");

  const skillIds = formData.getAll("skills").map(Number).filter(Number.isInteger);
  await supabase.from("student_skills").delete().eq("student_id", user.id);
  if (skillIds.length) {
    const { error: skillsError } = await supabase.from("student_skills").insert(skillIds.map((skill_id) => ({ student_id: user.id, skill_id })));
    if (skillsError) redirect("/student/profile?error=skills");
  }

  await supabase.from("student_availability").delete().eq("student_id", user.id);
  const availability = days.filter((day) => formData.get(`available_${day}`) === "on").map((day) => ({ student_id: user.id, day, start_time: String(formData.get(`${day}_start`) || "09:00"), end_time: String(formData.get(`${day}_end`) || "17:00") }));
  if (availability.length) {
    const { error: availabilityError } = await supabase.from("student_availability").insert(availability);
    if (availabilityError) redirect("/student/profile?error=availability");
  }

  await supabase.from("profiles").update({ onboarding_complete: skillIds.length > 0 && availability.length > 0 }).eq("id", user.id);
  redirect("/student/profile?saved=1");
}
