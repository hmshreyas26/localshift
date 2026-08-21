import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  jobId: z.uuid(),
  status: z.enum(["active", "paused", "closed"]),
});

export async function POST(request: NextRequest) {
  const returnUrl = new URL("/admin/jobs", request.url);
  const formData = await request.formData();
  const parsed = schema.safeParse({ jobId: formData.get("jobId"), status: formData.get("status") });
  if (!parsed.success) return redirectWithError(returnUrl, "invalid");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/admin/jobs");
    return NextResponse.redirect(loginUrl, 303);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return redirectWithError(returnUrl, "unauthorized");

  const { data: job } = await supabase
    .from("jobs")
    .select("id, status, closing_date, employers!jobs_employer_id_fkey(verification_status)")
    .eq("id", parsed.data.jobId)
    .maybeSingle();
  if (!job) return redirectWithError(returnUrl, "missing");

  const employer = first(job.employers);
  if (parsed.data.status === "active") {
    const expired = new Date(`${job.closing_date}T23:59:59`).getTime() < Date.now();
    if (expired || employer?.verification_status !== "verified") return redirectWithError(returnUrl, "restore");
  }

  if (job.status === parsed.data.status) {
    returnUrl.searchParams.set("updated", parsed.data.status);
    return NextResponse.redirect(returnUrl, 303);
  }

  const { error: updateError } = await supabase.from("jobs").update({ status: parsed.data.status }).eq("id", parsed.data.jobId);
  if (updateError) return redirectWithError(returnUrl, "update");

  const action = parsed.data.status === "paused" ? "paused" : parsed.data.status === "closed" ? "closed" : "restored";
  const { error: historyError } = await supabase.from("job_moderation_history").insert({
    job_id: parsed.data.jobId,
    action,
    from_status: job.status,
    to_status: parsed.data.status,
    moderated_by: user.id,
    note: "Status changed from the administrator job moderation page.",
  });

  revalidatePath("/admin/jobs");
  revalidatePath("/admin/dashboard");
  revalidatePath("/employer/jobs");
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${parsed.data.jobId}`);
  if (historyError) return redirectWithError(returnUrl, "history");
  returnUrl.searchParams.set("updated", parsed.data.status);
  return NextResponse.redirect(returnUrl, 303);
}

function first<T>(value: T | T[] | null): T | null { return Array.isArray(value) ? value[0] ?? null : value; }

function redirectWithError(url: URL, error: string) {
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}
