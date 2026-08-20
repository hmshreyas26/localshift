import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ jobId: z.uuid() });

export async function POST(request: NextRequest) {
  const returnUrl = new URL("/student/saved-jobs", request.url);
  const formData = await request.formData();
  const parsed = schema.safeParse({ jobId: formData.get("jobId") });

  if (!parsed.success) {
    returnUrl.searchParams.set("error", "invalid");
    return NextResponse.redirect(returnUrl, 303);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/student/saved-jobs");
    return NextResponse.redirect(loginUrl, 303);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "student") {
    returnUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(returnUrl, 303);
  }

  const { error } = await supabase
    .from("saved_jobs")
    .delete()
    .eq("student_id", user.id)
    .eq("job_id", parsed.data.jobId);

  if (error) {
    returnUrl.searchParams.set("error", "delete");
    return NextResponse.redirect(returnUrl, 303);
  }

  revalidatePath("/student/saved-jobs");
  revalidatePath("/student/dashboard");
  revalidatePath(`/jobs/${parsed.data.jobId}`);
  returnUrl.searchParams.set("removed", "1");
  return NextResponse.redirect(returnUrl, 303);
}
