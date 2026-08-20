"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/require-profile";

export async function applyToJob(jobId: string, formData: FormData) {
  const parsedId = z.uuid().safeParse(jobId);
  const coverNote = z.string().trim().max(2000).safeParse(formData.get("coverNote") || "");
  if (!parsedId.success || !coverNote.success) redirect(`/jobs/${jobId}?error=application`);
  const { supabase, user } = await requireProfile("student");
  const { error } = await supabase.from("applications").insert({
    job_id: parsedId.data,
    student_id: user.id,
    cover_note: coverNote.data || null,
    status: "submitted",
    match_breakdown: {},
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
