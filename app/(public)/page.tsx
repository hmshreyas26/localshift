import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  MapPin,
  Search,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";

const categories = [
  { name: "Retail & Sales", count: "124 roles", icon: BriefcaseBusiness },
  { name: "Hospitality", count: "86 roles", icon: UsersRound },
  { name: "Admin & Support", count: "59 roles", icon: BadgeCheck },
  { name: "Digital & Creative", count: "42 roles", icon: Sparkles },
];

const jobs = [
  { title: "Retail Sales Assistant", company: "Morrow & Co.", place: "Dublin 2", pay: "€14–€16/hour", type: "Part-time", match: 92 },
  { title: "Weekend Barista", company: "Fieldwork Coffee", place: "Dublin 8", pay: "€13.50/hour", type: "Weekend", match: 86 },
  { title: "Student IT Support", company: "Northstar Labs", place: "Hybrid", pay: "€16–€19/hour", type: "Part-time", match: 81 },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-canvas px-5 pb-20 pt-16 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="absolute -right-40 -top-40 size-[34rem] rounded-full border-[80px] border-white/50" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-bold text-brand-700 shadow-sm">
              <Sparkles className="size-3.5" /> Jobs selected around your student life
            </div>
            <h1 className="max-w-3xl font-[var(--font-manrope)] text-5xl font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-6xl lg:text-7xl">
              Find work that fits <span className="text-brand-600">your life.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
              Discover transparent local part-time roles matched to your skills, availability, and travel preferences—all in one place.
            </p>
            <form action="/jobs" className="mt-9 grid max-w-2xl gap-3 rounded-2xl bg-white p-3 shadow-card sm:grid-cols-[1fr_1fr_auto]">
              <label className="flex items-center gap-3 rounded-xl px-3 py-2">
                <Search className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
                <span className="sr-only">Job title or keyword</span>
                <input name="q" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Job title or skill" />
              </label>
              <label className="flex items-center gap-3 border-t border-black/5 px-3 py-2 sm:border-l sm:border-t-0">
                <MapPin className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
                <span className="sr-only">Location</span>
                <input name="location" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" placeholder="Dublin, Ireland" />
              </label>
              <button className="primary-button gap-2" type="submit">Find jobs <ArrowRight className="size-4" /></button>
            </form>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <span className="flex items-center gap-2"><Check className="size-4 text-brand-600" /> Clear salary details</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-brand-600" /> Explainable matches</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-brand-600" /> Verified employers</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="rounded-[2rem] border border-white bg-white/80 p-4 shadow-card backdrop-blur sm:p-7">
              <div className="mb-5 flex items-center justify-between">
                <div><p className="text-xs font-bold uppercase tracking-[.18em] text-brand-600">Top matches</p><h2 className="mt-1 text-xl font-extrabold">Made for your schedule</h2></div>
                <span className="rounded-xl bg-brand-50 p-2 text-brand-700"><Sparkles className="size-5" /></span>
              </div>
              <div className="space-y-3">
                {jobs.map((job, index) => (
                  <article key={job.title} className={`rounded-2xl border bg-white p-4 transition ${index === 0 ? "border-brand-200 shadow-sm" : "border-black/5"}`}>
                    <div className="flex gap-4">
                      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-canvas font-black text-brand-700">{job.company[0]}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div><h3 className="truncate font-bold text-ink">{job.title}</h3><p className="mt-0.5 text-sm text-muted">{job.company}</p></div>
                          <span className="text-sm font-extrabold text-brand-600">{job.match}%</span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted"><span>{job.place}</span><span>•</span><span>{job.pay}</span><StatusBadge variant="green">{job.type}</StatusBadge></div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">Browse by category</p><h2 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight sm:text-4xl">There is more than one way to earn.</h2></div>
            <Link href="/jobs" className="flex items-center gap-2 text-sm font-bold text-brand-700">View all jobs <ArrowRight className="size-4" /></Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(({ name, count, icon: Icon }) => (
              <Link href={`/jobs?category=${encodeURIComponent(name)}`} key={name} className="group rounded-2xl border border-black/5 bg-canvas p-6 transition hover:-translate-y-1 hover:border-brand-200 hover:bg-brand-50">
                <span className="grid size-11 place-items-center rounded-xl bg-white text-brand-600 shadow-sm"><Icon className="size-5" /></span>
                <h3 className="mt-7 font-bold text-ink">{name}</h3><p className="mt-1 text-sm text-muted">{count}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-[.16em] text-brand-600">How it works</p><h2 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight sm:text-4xl">From profile to payday, without the guesswork.</h2></div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              ["01", "Tell us what fits", "Add your skills, weekly availability, preferred hours, and travel distance."],
              ["02", "Understand every match", "See a clear suitability score and the practical reasons behind each recommendation."],
              ["03", "Apply and stay informed", "Apply once you are confident, then follow every status change from your dashboard."],
            ].map(([number, title, copy]) => (
              <article key={number} className="relative rounded-2xl bg-white p-8 shadow-card"><span className="font-[var(--font-manrope)] text-5xl font-black text-brand-100">{number}</span><h3 className="mt-6 text-xl font-extrabold">{title}</h3><p className="mt-3 leading-7 text-muted">{copy}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section id="employers" className="px-5 pb-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[2rem] bg-brand-900 px-7 py-12 text-white sm:px-12 lg:grid-cols-[1fr_.75fr] lg:px-16 lg:py-16">
          <div><StatusBadge variant="amber">For local employers</StatusBadge><h2 className="mt-5 max-w-2xl font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight sm:text-5xl">Meet students who can genuinely make your shifts.</h2><p className="mt-5 max-w-xl leading-7 text-white/70">Create structured, transparent vacancies and review candidates with relevant skills and compatible availability.</p><Link href="/register?role=employer" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-extrabold text-brand-900 transition hover:bg-amber-300">Create employer account <ArrowRight className="size-4" /></Link></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {["Verified employer profiles", "Structured vacancy forms", "Suitability scores with reasons", "Simple applicant status workflow"].map((item) => <div key={item} className="flex items-center gap-3 rounded-xl bg-white/8 px-4 py-3 text-sm font-semibold"><span className="grid size-7 place-items-center rounded-full bg-white/10"><Check className="size-4 text-brand-200" /></span>{item}</div>)}
          </div>
        </div>
      </section>
    </>
  );
}
