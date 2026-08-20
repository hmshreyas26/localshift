import Link from "next/link";
import { Logo } from "./logo";
import { logout } from "@/app/(auth)/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  let account: { role: string; full_name: string } | null = null;
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
      account = data;
    }
  }
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex" aria-label="Main navigation">
          <Link className="transition hover:text-brand-700" href="/jobs">Find jobs</Link>
          <Link className="transition hover:text-brand-700" href="/#how-it-works">How it works</Link>
          <Link className="transition hover:text-brand-700" href="/#employers">For employers</Link>
        </nav>
        {account ? <div className="flex items-center gap-2"><Link className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700" href={`/${account.role}/dashboard`}>{account.full_name.split(" ")[0]} · Dashboard</Link><form action={logout}><button className="hidden rounded-xl px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas sm:block">Log out</button></form></div> : <div className="flex items-center gap-2"><Link className="hidden rounded-xl px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas sm:block" href="/login">Log in</Link><Link className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700" href="/register">Get started</Link></div>}
      </div>
    </header>
  );
}
