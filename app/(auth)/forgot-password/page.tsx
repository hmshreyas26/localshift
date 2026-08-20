import Link from "next/link";
import { ResetForm } from "@/components/auth/auth-form";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return <><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">Account recovery</p><h1 className="mt-3 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">Reset your password</h1><p className="mt-3 text-muted">Enter your account email and we will send a secure reset link.</p><ResetForm /><p className="mt-7 text-center text-sm"><Link className="font-bold text-brand-700" href="/login">← Back to login</Link></p></>;
}
