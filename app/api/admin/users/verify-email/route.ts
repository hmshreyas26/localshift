import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient, hasSupabaseAdminEnv } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ userId: z.uuid() });

export async function POST(request: NextRequest) {
  const returnUrl = new URL("/admin/users", request.url);
  const formData = await request.formData();
  const parsed = schema.safeParse({ userId: formData.get("userId") });
  if (!parsed.success) return redirectWithError(returnUrl, "invalid");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", "/admin/users");
    return NextResponse.redirect(loginUrl, 303);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return redirectWithError(returnUrl, "unauthorized");
  if (!hasSupabaseAdminEnv()) return redirectWithError(returnUrl, "configuration");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(parsed.data.userId, { email_confirm: true });
  if (error) return redirectWithError(returnUrl, "verification");

  revalidatePath("/admin/users");
  returnUrl.searchParams.set("verified", "1");
  return NextResponse.redirect(returnUrl, 303);
}

function redirectWithError(url: URL, error: string) {
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}
