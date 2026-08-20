"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/require-profile";

const optionalMoney = z.preprocess(
  (value) => (value === "" || value === null ? null : value),
  z.coerce.number().min(0).nullable(),
);

const jobSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(50).max(10000),
  responsibilities: z.string().trim().max(5000).optional(),
  industryId: z.coerce.number().int().positive(),
  employmentType: z.enum(["part_time", "temporary", "seasonal", "internship"]),
  experienceLevel: z.enum(["no_experience", "entry_level", "intermediate"]),
  location: z.string().trim().min(2).max(150),
  arrangement: z.enum(["onsite", "hybrid", "remote"]),
  salaryMin: z.coerce.number().min(0),
  salaryMax: optionalMoney,
  payPeriod: z.enum(["hour", "day", "week", "month", "year"]),
  shiftLabel: z.string().trim().max(80).optional(),
  weeklyHours: z.coerce.number().int().min(1).max(40),
  closingDate: z.iso.date(),
  positions: z.coerce.number().int().min(1).max(100),
  intent: z.enum(["draft", "active"]),
});

const weekdays = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
] as const;

export async function createJob(formData: FormData) {
  const { supabase, user } = await requireProfile("employer");
  const parsed = jobSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    responsibilities: formData.get("responsibilities") || undefined,
    industryId: formData.get("industryId"),
    employmentType: formData.get("employmentType"),
    experienceLevel: formData.get("experienceLevel"),
    location: formData.get("location"),
    arrangement: formData.get("arrangement"),
    salaryMin: formData.get("salaryMin"),
    salaryMax: formData.get("salaryMax"),
    payPeriod: formData.get("payPeriod"),
    shiftLabel: formData.get("shiftLabel") || undefined,
    weeklyHours: formData.get("weeklyHours"),
    closingDate: formData.get("closingDate"),
    positions: formData.get("positions"),
    intent: formData.get("intent"),
  });

  if (!parsed.success || (parsed.data.salaryMax !== null && parsed.data.salaryMax < parsed.data.salaryMin)) {
    redirect("/employer/jobs/create?error=validation");
  }

  const { data: employer, error: employerError } = await supabase
    .from("employers")
    .select("company_name, verification_status")
    .eq("id", user.id)
    .single();

  if (employerError || !employer?.company_name) {
    redirect("/employer/profile?error=complete-before-job");
  }
  if (parsed.data.intent === "active" && employer.verification_status !== "verified") {
    redirect("/employer/jobs/create?error=verification");
  }

  // Create as a draft first so skill and schedule rows are ready before publishing.
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .insert({
      employer_id: user.id,
      company_name_snapshot: employer.company_name,
      title: parsed.data.title,
      description: parsed.data.description,
      responsibilities: parsed.data.responsibilities || null,
      industry_id: parsed.data.industryId,
      employment_type: parsed.data.employmentType,
      experience_level: parsed.data.experienceLevel,
      location_text: parsed.data.location,
      work_arrangement: parsed.data.arrangement,
      salary_min: parsed.data.salaryMin,
      salary_max: parsed.data.salaryMax,
      pay_period: parsed.data.payPeriod,
      shift_label: parsed.data.shiftLabel || null,
      weekly_hours: parsed.data.weeklyHours,
      closing_date: parsed.data.closingDate,
      positions: parsed.data.positions,
      status: "draft",
    })
    .select("id")
    .single();

  if (jobError || !job) redirect("/employer/jobs/create?error=database");

  const skillIds = [...new Set(formData.getAll("skills").map(Number).filter(Number.isInteger))];
  if (skillIds.length) {
    const { error } = await supabase.from("job_skills").insert(
      skillIds.map((skill_id) => ({ job_id: job.id, skill_id, required: true })),
    );
    if (error) redirect(`/employer/jobs?created=draft&warning=skills`);
  }

  const schedule = weekdays
    .filter((day) => formData.get(`works_${day}`) === "on")
    .map((day) => ({
      job_id: job.id,
      day,
      start_time: String(formData.get(`${day}_start`) || "17:00"),
      end_time: String(formData.get(`${day}_end`) || "22:00"),
    }));

  if (schedule.length) {
    const { error } = await supabase.from("job_schedule").insert(schedule);
    if (error) redirect(`/employer/jobs?created=draft&warning=schedule`);
  }

  if (parsed.data.intent === "active") {
    const { error } = await supabase.from("jobs").update({ status: "active" }).eq("id", job.id);
    if (error) redirect(`/employer/jobs?created=draft&warning=publish`);
  }

  revalidatePath("/employer/jobs");
  revalidatePath("/jobs");
  redirect(`/employer/jobs?created=${parsed.data.intent}`);
}

export async function setJobStatus(jobId: string, status: "active" | "paused" | "closed") {
  const id = z.uuid().safeParse(jobId);
  if (!id.success) return;
  const { supabase, user } = await requireProfile("employer");
  await supabase.from("jobs").update({ status }).eq("id", id.data).eq("employer_id", user.id);
  revalidatePath("/employer/jobs");
  revalidatePath("/jobs");
}
