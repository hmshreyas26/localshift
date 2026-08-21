import { CheckCircle2 } from "lucide-react";
import { requireProfile } from "@/lib/auth/require-profile";
import { saveStudentProfile } from "./actions";

export const metadata = { title: "Student profile" };

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export default async function StudentProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const { supabase, user } = await requireProfile("student");
  const [{ data: student }, { data: skills }, { data: selectedSkills }, { data: availability }] = await Promise.all([
    supabase.from("students").select("*").eq("id", user.id).single(),
    supabase.from("skills").select("id, name").order("name"),
    supabase.from("student_skills").select("skill_id").eq("student_id", user.id),
    supabase.from("student_availability").select("day, start_time, end_time").eq("student_id", user.id),
  ]);
  const selected = new Set(selectedSkills?.map((item) => item.skill_id));
  const schedule = new Map(availability?.map((item) => [item.day, item]));

  return (
    <>
      <div>
        <p className="text-sm font-bold text-brand-600">Your matching profile</p>
        <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight">Skills, schedule, and preferences</h1>
        <p className="mt-2 max-w-2xl text-muted">These facts power the suitability score. Keep them accurate so each explanation remains useful.</p>
      </div>

      {saved ? <p className="mt-6 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700"><CheckCircle2 className="size-5" /> Profile saved successfully.</p> : null}
      {error ? <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">We could not save that section. Check every required field and time range.</p> : null}

      <form action={saveStudentProfile} className="mt-7 space-y-6">
        <section className="rounded-2xl border border-black/5 bg-white p-6">
          <h2 className="text-lg font-extrabold">Study and location</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="University" name="university" defaultValue={student?.university} />
            <Field label="Course or programme" name="course" defaultValue={student?.course} />
            <Select label="Study level" name="studyLevel" defaultValue={student?.study_level ?? "undergraduate"} options={[["undergraduate", "Undergraduate"], ["postgraduate", "Postgraduate"], ["doctoral", "Doctoral"], ["other", "Other"]]} />
            <Select label="Work experience level" name="experienceLevel" defaultValue={student?.experience_level ?? "no_experience"} options={[["no_experience", "No experience"], ["entry_level", "Entry level"], ["intermediate", "Intermediate"]]} />
            <Field label="Current location" name="location" defaultValue={student?.location_text} placeholder="Dublin 2" />
            <Field label="Preferred travel distance (km)" name="distance" type="number" min="1" max="250" defaultValue={student?.preferred_distance_km ?? 10} />
          </div>
        </section>

        <section className="rounded-2xl border border-black/5 bg-white p-6">
          <h2 className="text-lg font-extrabold">Skills</h2>
          <p className="mt-1 text-sm text-muted">Choose every skill you could confidently use at work.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {skills?.map((skill) => (
              <label key={skill.id} className="cursor-pointer">
                <input className="peer sr-only" type="checkbox" name="skills" value={skill.id} defaultChecked={selected.has(skill.id)} />
                <span className="block rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700">{skill.name}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-black/5 bg-white p-6">
          <h2 className="text-lg font-extrabold">Weekly availability</h2>
          <p className="mt-1 text-sm text-muted">Select available days and the widest realistic time window.</p>
          <div className="mt-5 divide-y divide-black/5">
            {days.map((day) => {
              const slot = schedule.get(day);
              return (
                <div key={day} className="grid items-center gap-3 py-3 sm:grid-cols-[140px_1fr_1fr]">
                  <label className="flex items-center gap-3 text-sm font-semibold capitalize"><input className="size-4 accent-brand-600" type="checkbox" name={`available_${day}`} defaultChecked={Boolean(slot)} />{day}</label>
                  <label className="flex items-center gap-2 text-xs text-muted">From <input className="field py-2" type="time" name={`${day}_start`} defaultValue={slot?.start_time?.slice(0, 5) ?? "17:00"} /></label>
                  <label className="flex items-center gap-2 text-xs text-muted">Until <input className="field py-2" type="time" name={`${day}_end`} defaultValue={slot?.end_time?.slice(0, 5) ?? "22:00"} /></label>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-black/5 bg-white p-6">
          <h2 className="text-lg font-extrabold">Job preferences</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Select label="Preferred job type" name="jobType" defaultValue={student?.preferred_job_type ?? "part_time"} options={[["part_time", "Part-time"], ["temporary", "Temporary"], ["seasonal", "Seasonal"], ["internship", "Internship"]]} />
            <Select label="Preferred work arrangement" name="arrangement" defaultValue={student?.remote_preference ?? "onsite"} options={[["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} />
            <Field label="Minimum hourly salary (€)" name="minimumSalary" type="number" min="0" step="0.5" defaultValue={student?.minimum_salary ?? 13.5} />
            <Field label="Preferred weekly hours" name="weeklyHours" type="number" min="1" max="40" defaultValue={student?.preferred_weekly_hours ?? 20} />
          </div>
        </section>

        <div className="flex justify-end"><button className="primary-button px-8">Save profile</button></div>
      </form>
    </>
  );
}

function Field({ label, name, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  return <label><span className="field-label">{label}</span><input className="field" name={name} required {...props} /></label>;
}

function Select({ label, name, options, defaultValue }: { label: string; name: string; options: string[][]; defaultValue: string }) {
  return <label><span className="field-label">{label}</span><select className="field" name={name} defaultValue={defaultValue}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>;
}
