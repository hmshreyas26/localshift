import { BriefcaseBusiness, CalendarDays, CircleDollarSign, MapPin, Sparkles } from "lucide-react";
import { createJob } from "@/app/employer/jobs/actions";

type Lookup = { id: number; name: string };

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export function JobForm({ industries, skills, canPublish }: { industries: Lookup[]; skills: Lookup[]; canPublish: boolean }) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 30);
  const defaultDeadline = tomorrow.toISOString().slice(0, 10);

  return (
    <form action={createJob} className="space-y-6">
      <FormSection icon={BriefcaseBusiness} title="Job information" description="Use clear, specific information students can compare.">
        {industries.length === 0 && <ReferenceDataWarning />}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field className="sm:col-span-2" label="Job title" name="title" placeholder="Retail Sales Assistant" />
          <label className="sm:col-span-2"><span className="field-label">Description</span><textarea className="field min-h-36 resize-y" name="description" minLength={50} required placeholder="Describe the role, team, and what a successful student will contribute." /></label>
          <label className="sm:col-span-2"><span className="field-label">Responsibilities</span><textarea className="field min-h-28 resize-y" name="responsibilities" placeholder="List the main day-to-day responsibilities." /></label>
          <Select label="Industry" name="industryId" options={industries.map((item) => [String(item.id), item.name])} />
          <Select label="Employment type" name="employmentType" options={[["part_time", "Part-time"], ["temporary", "Temporary"], ["seasonal", "Seasonal"], ["internship", "Internship"]]} />
          <Select label="Experience level" name="experienceLevel" options={[["no_experience", "No experience required"], ["entry_level", "Entry level"], ["intermediate", "Intermediate"]]} />
          <Select label="Work arrangement" name="arrangement" options={[["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]]} />
        </div>
      </FormSection>

      <FormSection icon={Sparkles} title="Required skills" description="Select the controlled skills used for search and matching.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => <label key={skill.id} className="cursor-pointer"><input className="peer sr-only" type="checkbox" name="skills" value={skill.id} /><span className="block rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-700">{skill.name}</span></label>)}
        </div>
      </FormSection>

      <FormSection icon={MapPin} title="Location and schedule" description="Structured hours allow practical availability matching.">
        <div className="grid gap-5 sm:grid-cols-2"><Field label="Job location" name="location" placeholder="Dublin 2" /><Field label="Shift label" name="shiftLabel" placeholder="Evening shift" /><Field label="Weekly hours" name="weeklyHours" type="number" min="1" max="40" defaultValue="20" /></div>
        <div className="mt-6 divide-y divide-black/5">{days.map((day) => <div key={day} className="grid items-center gap-3 py-3 sm:grid-cols-[140px_1fr_1fr]"><label className="flex items-center gap-3 text-sm font-semibold capitalize"><input className="size-4 accent-brand-600" type="checkbox" name={`works_${day}`} defaultChecked={["friday", "saturday"].includes(day)} />{day}</label><label className="flex items-center gap-2 text-xs text-muted">From <input className="field py-2" type="time" name={`${day}_start`} defaultValue="17:00" /></label><label className="flex items-center gap-2 text-xs text-muted">Until <input className="field py-2" type="time" name={`${day}_end`} defaultValue="22:00" /></label></div>)}</div>
      </FormSection>

      <FormSection icon={CircleDollarSign} title="Transparent compensation" description="Salary is required so students can make informed decisions.">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"><Field label="Minimum salary" name="salaryMin" type="number" min="0" step="0.01" placeholder="13.50" /><Field label="Maximum salary" name="salaryMax" type="number" min="0" step="0.01" placeholder="16.00" required={false} /><Select label="Pay period" name="payPeriod" options={[["hour", "Per hour"], ["day", "Per day"], ["week", "Per week"], ["month", "Per month"], ["year", "Per year"]]} /><div><span className="field-label">Currency</span><div className="field bg-canvas text-muted">EUR (€)</div></div></div>
      </FormSection>

      <FormSection icon={CalendarDays} title="Vacancy management" description="Set a real deadline and number of available positions.">
        <div className="grid gap-5 sm:grid-cols-2"><Field label="Application deadline" name="closingDate" type="date" min={new Date().toISOString().slice(0, 10)} defaultValue={defaultDeadline} /><Field label="Number of positions" name="positions" type="number" min="1" max="100" defaultValue="1" /></div>
      </FormSection>

      {!canPublish && <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900"><strong>Verification required to publish.</strong> You can complete and save this vacancy as a draft while an administrator reviews your employer profile.</div>}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row"><button className="secondary-button" name="intent" value="draft">Save as draft</button><button className="primary-button" name="intent" value="active" disabled={!canPublish}>Publish vacancy</button></div>
    </form>
  );
}

function FormSection({ icon: Icon, title, description, children }: { icon: typeof BriefcaseBusiness; title: string; description: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm"><div className="flex gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span><div><h2 className="text-lg font-extrabold">{title}</h2><p className="mt-1 text-sm text-muted">{description}</p></div></div><div className="mt-6">{children}</div></section>; }
function Field({ label, name, className, required = true, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) { return <label className={className}><span className="field-label">{label}</span><input className="field" name={name} required={required} {...props} /></label>; }
function Select({ label, name, options }: { label: string; name: string; options: string[][] }) { return <label><span className="field-label">{label}</span><select className="field" name={name} required defaultValue="">{options.length === 0 ? <option value="" disabled>No options configured</option> : <><option value="" disabled>Select {label.toLowerCase()}</option>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</>}</select></label>; }
function ReferenceDataWarning() { return <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Industries are not configured.</strong> Apply <code>supabase/seed.sql</code> to populate this dropdown.</p>; }
