import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  applicationId: z.uuid(),
  status: z.enum(["under_review", "shortlisted", "interview", "accepted", "rejected"]),
});

export async function POST(request: NextRequest) {
  const returnUrl = new URL("/employer/applications", request.url);
  const formData = await request.formData();
  const parsed = schema.safeParse({
    applicationId: formData.get("applicationId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    returnUrl.searchParams.set("error", "invalid");
    return NextResponse.redirect(returnUrl, 303);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/employer/applications");
    return NextResponse.redirect(loginUrl, 303);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "employer") {
    returnUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(returnUrl, 303);
  }

  const { data: application } = await supabase
    .from("applications")
    .select("id, jobs!inner(employer_id)")
    .eq("id", parsed.data.applicationId)
    .eq("jobs.employer_id", user.id)
    .maybeSingle();
  if (!application) {
    returnUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(returnUrl, 303);
  }

  const { error } = await supabase
    .from("applications")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.applicationId);
  if (error) {
    returnUrl.searchParams.set("error", "update");
    return NextResponse.redirect(returnUrl, 303);
  }

  revalidatePath("/employer/applications");
  revalidatePath("/employer/dashboard");
  revalidatePath("/student/applications");
  returnUrl.searchParams.set("updated", parsed.data.status);
  return NextResponse.redirect(returnUrl, 303);
}
