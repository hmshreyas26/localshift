import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[.85fr_1.15fr]">
      <section className="flex flex-col bg-white px-5 py-7 sm:px-10 lg:px-16">
        <Logo />
        <div className="my-auto w-full max-w-md self-center py-12">{children}</div>
        <p className="text-center text-xs text-muted">By continuing, you agree to use LocalShift responsibly.</p>
      </section>
      <aside className="relative hidden overflow-hidden bg-brand-900 p-16 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute -right-28 -top-32 size-[32rem] rounded-full border-[90px] border-white/5" />
        <div className="absolute left-20 top-24 rounded-2xl bg-white/10 p-5 backdrop-blur"><p className="text-sm text-white/60">Student match</p><p className="mt-1 text-5xl font-black">92%</p></div>
        <div className="relative max-w-xl"><p className="text-sm font-bold uppercase tracking-[.2em] text-brand-200">Work that works around you</p><blockquote className="mt-5 font-[var(--font-manrope)] text-4xl font-extrabold leading-tight">“The useful part is not just seeing a score—it is understanding why the job fits.”</blockquote><div className="mt-8 flex flex-wrap gap-3 text-sm text-white/70"><span className="rounded-full bg-white/10 px-4 py-2">Skills</span><span className="rounded-full bg-white/10 px-4 py-2">Availability</span><span className="rounded-full bg-white/10 px-4 py-2">Location</span><span className="rounded-full bg-white/10 px-4 py-2">Working hours</span></div><Link href="/" className="mt-10 inline-block text-sm font-bold text-brand-200 hover:text-white">← Return home</Link></div>
      </aside>
    </main>
  );
}
