import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-black/5 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted">
            Helping students find local part-time work that fits their skills, schedule, and studies.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold text-ink">Explore</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-muted">
            <Link href="/jobs">Browse jobs</Link>
            <Link href="/register?role=student">Join as a student</Link>
            <Link href="/register?role=employer">Post a job</Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold text-ink">Platform</h2>
          <div className="mt-4 flex flex-col gap-3 text-sm text-muted">
            <Link href="/login">Log in</Link>
            <Link href="/forgot-password">Reset password</Link>
            <span>Built as a research artefact</span>
          </div>
        </div>
      </div>
      <p className="border-t border-black/5 py-5 text-center text-xs text-muted">© {new Date().getFullYear()} LocalShift</p>
    </footer>
  );
}
