"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BriefcaseBusiness, GraduationCap, LoaderCircle } from "lucide-react";
import { login, register, requestPasswordReset, type AuthState } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, null);
  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
      <Field label="Password" name="password" type="password" autoComplete="current-password" placeholder="At least 8 characters" />
      <div className="flex justify-end"><Link href="/forgot-password" className="text-sm font-bold text-brand-700">Forgot password?</Link></div>
      <FormNotice state={state} />
      <SubmitButton pending={pending}>Log in</SubmitButton>
    </form>
  );
}

export function RegisterForm({ initialRole = "student" }: { initialRole?: "student" | "employer" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, null);
  return (
    <form action={action} className="mt-8 space-y-5">
      <fieldset><legend className="field-label">I want to</legend><div className="grid grid-cols-2 gap-3">{[
        { role: "student", label: "Find work", icon: GraduationCap },
        { role: "employer", label: "Hire students", icon: BriefcaseBusiness },
      ].map(({ role, label, icon: Icon }) => <label key={role} className="cursor-pointer"><input className="peer sr-only" type="radio" name="role" value={role} defaultChecked={role === initialRole} /><span className="flex items-center gap-2 rounded-xl border border-black/10 p-3 text-sm font-semibold peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700"><Icon className="size-4" />{label}</span></label>)}</div></fieldset>
      <Field label="Full name" name="fullName" autoComplete="name" placeholder="Your full name" />
      <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} />
      <FormNotice state={state} />
      <SubmitButton pending={pending}>Create account</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, null);
  return <form action={action} className="mt-8 space-y-5"><Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" /><FormNotice state={state} /><SubmitButton pending={pending}>Send reset link</SubmitButton></form>;
}

function Field({ label, name, type = "text", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  return <label><span className="field-label">{label}</span><input className="field" name={name} type={type} required {...props} /></label>;
}

function FormNotice({ state }: { state: AuthState }) {
  if (!state) return null;
  return <p role="status" className={cn("rounded-xl px-4 py-3 text-sm", state.error ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-700")}>{state.error ?? state.message}</p>;
}

function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return <button className="primary-button w-full gap-2" disabled={pending}>{pending && <LoaderCircle className="size-4 animate-spin" />}{pending ? "Please wait…" : children}</button>;
}
