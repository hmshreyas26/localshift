import Link from "next/link";
import { Building2, Search, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { requireProfile, type AppRole } from "@/lib/auth/require-profile";
import { createAdminClient, hasSupabaseAdminEnv } from "@/lib/supabase/admin";

type SearchParams = { q?: string; role?: string; verified?: string; error?: string };

export const metadata = { title: "User management" };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = await searchParams;
  const { supabase } = await requireProfile("admin");
  const role = isRole(filters.role) ? filters.role : null;
  const keyword = filters.q?.replace(/[,().%_]/g, " ").trim();
  const adminApiConfigured = hasSupabaseAdminEnv();

  let usersQuery = supabase
    .from("profiles")
    .select("id, email, full_name, role, onboarding_complete, created_at, students!students_id_fkey(university, course, location_text), employers!employers_id_fkey(company_name, verification_status)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (role) usersQuery = usersQuery.eq("role", role);
  if (keyword) usersQuery = usersQuery.or(`full_name.ilike.%${keyword}%,email.ilike.%${keyword}%`);

  const [
    { data: users, error },
    { count: totalUsers },
    { count: students },
    { count: employers },
    { count: administrators },
  ] = await Promise.all([
    usersQuery,
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "employer"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "admin"),
  ]);

  const authStatus = new Map<string, boolean>();
  let authStatusError = false;
  if (adminApiConfigured) {
    const { data, error: adminError } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
    authStatusError = Boolean(adminError);
    data?.users.forEach((user) => authStatus.set(user.id, Boolean(user.email_confirmed_at)));
  }

  return (
    <>
      <div>
        <p className="text-sm font-bold text-brand-600">Platform administration</p>
        <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Users</h1>
        <p className="mt-2 text-muted">Review registered students, employers, and administrator accounts.</p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="All users" value={totalUsers ?? 0} helper="Registered accounts" icon={UsersRound} />
        <StatCard label="Students" value={students ?? 0} helper="Job seekers" icon={UserRound} />
        <StatCard label="Employers" value={employers ?? 0} helper="Hiring accounts" icon={Building2} />
        <StatCard label="Administrators" value={administrators ?? 0} helper="Platform managers" icon={ShieldCheck} />
      </div>

      <form className="mt-8 grid gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:grid-cols-[1fr_190px_auto]">
        <label>
          <span className="sr-only">Search users</span>
          <div className="relative">
            <Search className="absolute left-4 top-3.5 size-5 text-muted" />
            <input className="field pl-12" name="q" defaultValue={filters.q} placeholder="Search name or email" />
          </div>
        </label>
        <label>
          <span className="sr-only">Filter by role</span>
          <select className="field" name="role" defaultValue={role ?? ""}>
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="employer">Employers</option>
            <option value="admin">Administrators</option>
          </select>
        </label>
        <button className="primary-button">Filter users</button>
      </form>

      {filters.verified ? <Notice tone="success">The user email was verified successfully.</Notice> : null}
      {filters.error ? <Notice tone="error">The email could not be verified. Check the Admin API configuration and try again.</Notice> : null}
      {!adminApiConfigured ? <Notice tone="warning">Email verification actions require a server-only Supabase secret key.</Notice> : null}
      {authStatusError ? <Notice tone="error">Authentication status could not be loaded from the Supabase Admin API.</Notice> : null}

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted"><strong className="text-ink">{users?.length ?? 0}</strong> accounts shown</p>
        {keyword || role ? <Link href="/admin/users" className="text-sm font-bold text-brand-700">Clear filters</Link> : null}
      </div>

      {error ? (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">Users could not be loaded. Please check the database connection and policies.</p>
      ) : null}

      <div className="mt-4 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        {users?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="border-b border-black/5 bg-canvas text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-4 font-bold">User</th>
                  <th className="px-5 py-4 font-bold">Role</th>
                  <th className="px-5 py-4 font-bold">Profile</th>
                  <th className="px-5 py-4 font-bold">Email</th>
                  <th className="px-5 py-4 font-bold">Details</th>
                  <th className="px-5 py-4 font-bold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {users.map((user) => {
                  const student = first(user.students);
                  const employer = first(user.employers);
                  const emailConfirmed = authStatus.get(user.id);
                  return (
                    <tr key={user.id} className="align-top hover:bg-brand-50/30">
                      <td className="px-5 py-5">
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">{user.full_name.slice(0, 1).toUpperCase()}</span>
                          <div className="min-w-0">
                            <p className="font-extrabold text-ink">{user.full_name}</p>
                            <p className="mt-1 text-sm text-muted">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-5"><StatusBadge variant={roleVariant(user.role)}>{label(user.role)}</StatusBadge></td>
                      <td className="px-5 py-5"><StatusBadge variant={user.onboarding_complete ? "green" : "amber"}>{user.onboarding_complete ? "Complete" : "Incomplete"}</StatusBadge></td>
                      <td className="px-5 py-5">
                        {emailConfirmed === true ? <StatusBadge variant="green">Verified</StatusBadge> : emailConfirmed === false ? (
                          <div className="space-y-2">
                            <StatusBadge variant="amber">Waiting</StatusBadge>
                            <form action="/api/admin/users/verify-email" method="post">
                              <input type="hidden" name="userId" value={user.id} />
                              <button className="text-xs font-bold text-brand-700 hover:underline">Verify email</button>
                            </form>
                          </div>
                        ) : <span className="text-sm text-muted">Unavailable</span>}
                      </td>
                      <td className="px-5 py-5 text-sm text-muted">{roleDetails(user.role, student, employer)}</td>
                      <td className="whitespace-nowrap px-5 py-5 text-sm text-muted">{formatDate(user.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <UsersRound className="mx-auto size-8 text-brand-600" />
            <h2 className="mt-4 text-lg font-extrabold">No users found</h2>
            <p className="mt-2 text-sm text-muted">Try clearing or changing the search filters.</p>
            <Link className="secondary-button mt-6" href="/admin/users">Clear filters</Link>
          </div>
        )}
      </div>
    </>
  );
}

function isRole(value: string | undefined): value is AppRole {
  return value === "student" || value === "employer" || value === "admin";
}

function first<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function label(value: string) {
  return value.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}

function roleVariant(role: string): "blue" | "amber" | "green" {
  if (role === "admin") return "green";
  if (role === "employer") return "amber";
  return "blue";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IE", { dateStyle: "medium" }).format(new Date(value));
}

function roleDetails(
  role: string,
  student: { university: string | null; course: string | null; location_text: string | null } | null,
  employer: { company_name: string | null; verification_status: string } | null,
) {
  if (role === "student") return student?.university || student?.course || student?.location_text || "No student details yet";
  if (role === "employer") return employer?.company_name ? `${employer.company_name} · ${label(employer.verification_status)}` : "No company details yet";
  return "Platform administrator";
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "success" | "warning" | "error" }) {
  const colors = tone === "success" ? "bg-brand-50 text-brand-700" : tone === "warning" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700";
  return <p className={`mt-5 rounded-xl px-4 py-3 text-sm font-semibold ${colors}`}>{children}</p>;
}
