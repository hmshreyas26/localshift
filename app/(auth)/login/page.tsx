import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-form";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">Welcome back</p><h1 className="mt-3 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">Log in to LocalShift</h1><p className="mt-3 text-muted">Continue your job search or manage your vacancies.</p><LoginForm next={next} /><p className="mt-7 text-center text-sm text-muted">New here? <Link className="font-bold text-brand-700" href="/register">Create an account</Link></p></>;
}
