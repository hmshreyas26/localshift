import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JobForm } from "@/components/jobs/job-form";
import { requireProfile } from "@/lib/auth/require-profile";

export const metadata = { title: "Post a job" };

export default async function CreateJobPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase, user } = await requireProfile("employer");
  const [{ data: employer }, { data: industries }, { data: skills }] = await Promise.all([
    supabase.from("employers").select("verification_status").eq("id", user.id).single(),
    supabase.from("industries").select("id, name").order("name"),
    supabase.from("skills").select("id, name").order("name"),
  ]);
  return <><Link href="/employer/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-muted hover:text-brand-700"><ArrowLeft className="size-4" /> Manage jobs</Link><div className="mb-8 mt-5"><p className="text-sm font-bold text-brand-600">Structured vacancy</p><h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Post a student-friendly job</h1><p className="mt-2 max-w-2xl text-muted">Clear schedules, pay, skills, and expectations improve student decisions and matching quality.</p></div>{error && <p className="mb-6 rounded-xl bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">{error === "verification" ? "Your employer profile must be verified before publishing. Save this vacancy as a draft." : "Check the vacancy fields and try again."}</p>}<JobForm industries={industries ?? []} skills={skills ?? []} canPublish={employer?.verification_status === "verified"} /></>;
}
