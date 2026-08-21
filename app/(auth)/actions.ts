"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string } | null;

const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  next: z.string().optional(),
});

const registerSchema = loginSchema.extend({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  role: z.enum(["student", "employer"]),
});

function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the information and try again.";
}

function friendlyEmailError(error: { message: string; status?: number }) {
  if (error.status === 429 || error.message.toLowerCase().includes("rate limit")) {
    return "Too many authentication emails were requested. Wait before trying again, or log in if your account was already created.";
  }
  return error.message;
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { error: error.message };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user!.id)
    .single();

  const safeNext = parsed.data.next?.startsWith("/") ? parsed.data.next : null;
  redirect(safeNext ?? `/${profile?.role ?? "student"}/dashboard`);
}

export async function register(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: { full_name: parsed.data.fullName, role: parsed.data.role },
    },
  });

  if (error) return { error: friendlyEmailError(error) };
  if (!data.session) return { message: "Check your email to confirm your account, then log in." };
  redirect(`/${parsed.data.role}/dashboard`);
}

export async function requestPasswordReset(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${siteUrl}/auth/callback?next=/student/dashboard`,
  });
  if (error) return { error: friendlyEmailError(error) };
  return { message: "If that account exists, a password reset link is on its way." };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
