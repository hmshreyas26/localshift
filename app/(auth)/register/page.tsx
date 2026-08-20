import Link from "next/link";
import { RegisterForm } from "@/components/auth/auth-form";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  return <><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">Join LocalShift</p><h1 className="mt-3 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">Create your account</h1><p className="mt-3 text-muted">Start with the right journey for you. It only takes a minute.</p><RegisterForm initialRole={role === "employer" ? "employer" : "student"} /><p className="mt-7 text-center text-sm text-muted">Already registered? <Link className="font-bold text-brand-700" href="/login">Log in</Link></p></>;
}
