import Link from "next/link";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { logout } from "@/app/(auth)/actions";
import type { AppRole } from "@/lib/auth/require-profile";

const navigation = {
  student: [
    ["Dashboard", "/student/dashboard", LayoutDashboard],
    ["Find jobs", "/jobs", Search],
    ["Saved jobs", "/student/saved-jobs", Bookmark],
    ["Applications", "/student/applications", FileText],
    ["My profile", "/student/profile", UserRound],
  ],
  employer: [
    ["Dashboard", "/employer/dashboard", LayoutDashboard],
    ["Manage jobs", "/employer/jobs", BriefcaseBusiness],
    ["Applications", "/employer/applications", UsersRound],
    ["Company profile", "/employer/profile", Building2],
  ],
  admin: [
    ["Dashboard", "/admin/dashboard", LayoutDashboard],
    ["Employers", "/admin/employers", ShieldCheck],
    ["Jobs", "/admin/jobs", BriefcaseBusiness],
    ["Users", "/admin/users", UsersRound],
  ],
} as const;

export function DashboardShell({ children, role, name }: { children: React.ReactNode; role: AppRole; name: string }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="hidden border-r border-black/5 bg-white lg:flex lg:flex-col">
        <div className="px-6 py-6"><Logo /></div>
        <nav className="flex-1 space-y-1 px-3" aria-label={`${role} navigation`}>
          {navigation[role].map(([label, href, Icon]) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-muted transition hover:bg-brand-50 hover:text-brand-700"><Icon className="size-5" />{label}</Link>
          ))}
        </nav>
        <div className="border-t border-black/5 p-4"><div className="mb-3 flex items-center gap-3 px-2"><span className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">{name.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-bold">{name}</p><p className="capitalize text-xs text-muted">{role}</p></div></div><form action={logout}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-red-50 hover:text-red-700"><LogOut className="size-4" />Log out</button></form></div>
      </aside>
      <div className="min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-black/5 bg-white px-5 lg:hidden"><Logo /><button className="rounded-lg p-2" aria-label="Open navigation"><Menu /></button></header>
        <main className="mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
