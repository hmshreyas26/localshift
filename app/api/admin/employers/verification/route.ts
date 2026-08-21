import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  employerId: z.uuid(),
  status: z.enum(["pending", "verified", "rejected"]),
});

export async function POST(request: NextRequest) {
  const returnUrl = new URL("/admin/employers", request.url);
  const formData = await request.formData();
  const parsed = schema.safeParse({ employerId: formData.get("employerId"), status: formData.get("status") });
  if (!parsed.success) return redirectWithError(returnUrl, "invalid");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/admin/employers");
    return NextResponse.redirect(loginUrl, 303);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return redirectWithError(returnUrl, "unauthorized");

  const { data: employer } = await supabase.from("employers").select("id, verification_status").eq("id", parsed.data.employerId).maybeSingle();
  if (!employer) return redirectWithError(returnUrl, "missing");
  if (employer.verification_status === parsed.data.status) {
    returnUrl.searchParams.set("updated", parsed.data.status);
    return NextResponse.redirect(returnUrl, 303);
  }

  const { error } = await supabase
    .from("employers")
    .update({ verification_status: parsed.data.status })
    .eq("id", parsed.data.employerId);
  if (error) return redirectWithError(returnUrl, "update");

  revalidatePath("/admin/employers");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/users");
  revalidatePath("/employer/profile");
  revalidatePath("/employer/dashboard");
  returnUrl.searchParams.set("updated", parsed.data.status);
  return NextResponse.redirect(returnUrl, 303);
}

function redirectWithError(url: URL, error: string) {
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}
