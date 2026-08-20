import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "student" | "employer" | "admin";

export async function requireProfile(expectedRole?: AppRole) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, onboarding_complete")
    .eq("id", user.id)
    .single();

  if (error || !profile) redirect("/login?error=profile");
  if (expectedRole && profile.role !== expectedRole) {
    redirect(`/${profile.role}/dashboard`);
  }

  return { supabase, user, profile };
}
