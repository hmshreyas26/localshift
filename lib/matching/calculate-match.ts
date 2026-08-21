import type {
  AvailabilitySlot,
  CriterionResult,
  CriterionStatus,
  ExperienceLevel,
  JobMatchProfile,
  MatchBreakdown,
  MatchCriterion,
  MatchResult,
  StudentMatchProfile,
  WorkArrangement,
} from "./types";

export const MATCH_WEIGHTS: Record<MatchCriterion, number> = {
  skills: 30,
  experience: 10,
  jobType: 10,
  availability: 20,
  distance: 15,
  workingHours: 10,
  remotePreference: 5,
};

const NEUTRAL_SCORE = 0.5;

export function calculateMatch(student: StudentMatchProfile, job: JobMatchProfile): MatchResult {
  const breakdown: MatchBreakdown = {
    skills: scoreSkills(student, job),
    experience: scoreExperience(student, job),
    jobType: scoreJobType(student, job),
    availability: scoreAvailability(student, job),
    distance: scoreDistance(student, job),
    workingHours: scoreWorkingHours(student, job),
    remotePreference: scoreRemotePreference(student, job),
  };

  const criteria = Object.values(breakdown);
  const score = Math.round(criteria.reduce((total, criterion) => total + criterion.weightedScore, 0));
  const reasons = criteria
    .filter((criterion) => criterion.status === "match" || criterion.status === "partial")
    .sort((a, b) => b.weightedScore - a.weightedScore)
    .map((criterion) => criterion.explanation);
  const warnings = criteria
    .filter((criterion) => criterion.status === "mismatch")
    .sort((a, b) => b.weight - a.weight)
    .map((criterion) => criterion.explanation);

  return { score, breakdown, reasons, warnings };
}

function scoreSkills(student: StudentMatchProfile, job: JobMatchProfile) {
  const required = job.skills.filter((skill) => skill.required);
  if (!required.length) return result("skills", 1, "This role has no required skills.", "match", { required: 0, matched: 0 });

  const studentSkills = new Set(student.skillIds.map(normalizeId));
  const matched = required.filter((skill) => studentSkills.has(normalizeId(skill.skillId)));
  const score = matched.length / required.length;
  const names = matched.map((skill) => skill.name).filter(Boolean).slice(0, 3).join(", ");
  const explanation = `${matched.length} of ${required.length} required skills match${names ? ` (${names})` : ""}.`;
  return result("skills", score, explanation, statusFor(score), { required: required.length, matched: matched.length });
}

function scoreExperience(student: StudentMatchProfile, job: JobMatchProfile) {
  if (!student.experienceLevel) {
    return result("experience", NEUTRAL_SCORE, "Experience compatibility is neutral because the student experience level is not set.", "neutral", { required: job.experienceLevel, student: null });
  }

  const ranks: Record<ExperienceLevel, number> = { no_experience: 0, entry_level: 1, intermediate: 2 };
  const gap = ranks[job.experienceLevel] - ranks[student.experienceLevel];
  const score = gap <= 0 ? 1 : gap === 1 ? 0.5 : 0;
  const explanation = score === 1
    ? "The student experience level meets this role's requirement."
    : score === 0.5
      ? "The role asks for slightly more experience than the student currently lists."
      : "The role asks for substantially more experience than the student currently lists.";
  return result("experience", score, explanation, statusFor(score), { required: job.experienceLevel, student: student.experienceLevel });
}

function scoreJobType(student: StudentMatchProfile, job: JobMatchProfile) {
  if (!student.preferredJobType) {
    return result("jobType", NEUTRAL_SCORE, "Job-type compatibility is neutral because no preference is set.", "neutral", { preferred: null, offered: job.employmentType });
  }
  const score = student.preferredJobType === job.employmentType ? 1 : 0;
  const explanation = score === 1 ? "The job type matches the student's preference." : "The job type does not match the student's stated preference.";
  return result("jobType", score, explanation, statusFor(score), { preferred: student.preferredJobType, offered: job.employmentType });
}

function scoreAvailability(student: StudentMatchProfile, job: JobMatchProfile) {
  if (!job.schedule.length) return result("availability", 1, "The employer has not specified fixed schedule constraints.", "match", { scheduledMinutes: 0, coveredMinutes: 0 });
  if (!student.availability.length) return result("availability", 0, "The student has no availability that can be compared with the job schedule.", "mismatch", { scheduledMinutes: totalMinutes(job.schedule), coveredMinutes: 0 });

  let scheduledMinutes = 0;
  let coveredMinutes = 0;
  for (const jobSlot of job.schedule) {
    const interval = toInterval(jobSlot);
    if (!interval) continue;
    scheduledMinutes += interval.end - interval.start;
    const matching = student.availability.filter((slot) => normalizeDay(slot.day) === normalizeDay(jobSlot.day));
    coveredMinutes += coveredBy(interval, matching);
  }

  if (!scheduledMinutes) return result("availability", NEUTRAL_SCORE, "Schedule compatibility is neutral because the supplied times are incomplete.", "neutral", { scheduledMinutes: 0, coveredMinutes: 0 });
  const score = clamp(coveredMinutes / scheduledMinutes);
  const percentage = Math.round(score * 100);
  const explanation = `${percentage}% of the scheduled job time fits the student's availability.`;
  return result("availability", score, explanation, statusFor(score), { scheduledMinutes, coveredMinutes });
}

function scoreDistance(student: StudentMatchProfile, job: JobMatchProfile) {
  if (job.workArrangement === "remote") return result("distance", 1, "This remote role has no travel-distance requirement.", "match", { distanceKm: 0, preferredDistanceKm: student.preferredDistanceKm ?? null });

  const sameTextLocation = student.locationText && job.locationText && normalizeText(student.locationText) === normalizeText(job.locationText);
  if (!hasCoordinates(student) || !hasCoordinates(job) || !student.preferredDistanceKm) {
    if (sameTextLocation) return result("distance", 1, "The student and job list the same location.", "match", { distanceKm: null, preferredDistanceKm: student.preferredDistanceKm ?? null });
    return result("distance", NEUTRAL_SCORE, "Travel compatibility is neutral because coordinates or a preferred distance are missing.", "neutral", { distanceKm: null, preferredDistanceKm: student.preferredDistanceKm ?? null });
  }

  const distanceKm = haversineKm(student.latitude, student.longitude, job.latitude, job.longitude);
  const preferred = student.preferredDistanceKm;
  const score = distanceKm <= preferred ? 1 : clamp(1 - (distanceKm - preferred) / preferred);
  const explanation = distanceKm <= preferred
    ? `The job is ${round(distanceKm, 1)} km away, within the preferred ${preferred} km distance.`
    : `The job is ${round(distanceKm, 1)} km away, beyond the preferred ${preferred} km distance.`;
  return result("distance", score, explanation, statusFor(score), { distanceKm: round(distanceKm, 2), preferredDistanceKm: preferred });
}

function scoreWorkingHours(student: StudentMatchProfile, job: JobMatchProfile) {
  const jobHours = job.weeklyHours ?? (job.schedule.length ? totalMinutes(job.schedule) / 60 : null);
  if (!student.preferredWeeklyHours || !jobHours) {
    return result("workingHours", NEUTRAL_SCORE, "Weekly-hours compatibility is neutral because one side has not specified hours.", "neutral", { preferredHours: student.preferredWeeklyHours ?? null, jobHours: jobHours ? round(jobHours, 1) : null });
  }

  const score = clamp(1 - Math.abs(student.preferredWeeklyHours - jobHours) / Math.max(student.preferredWeeklyHours, jobHours));
  const explanation = score >= 0.85
    ? `The ${round(jobHours, 1)} weekly hours closely match the student's preference.`
    : `The ${round(jobHours, 1)} weekly hours differ from the student's preferred ${student.preferredWeeklyHours} hours.`;
  return result("workingHours", score, explanation, statusFor(score), { preferredHours: student.preferredWeeklyHours, jobHours: round(jobHours, 1) });
}

function scoreRemotePreference(student: StudentMatchProfile, job: JobMatchProfile) {
  if (!student.remotePreference) {
    return result("remotePreference", NEUTRAL_SCORE, "Work-arrangement compatibility is neutral because no preference is set.", "neutral", { preferred: null, offered: job.workArrangement });
  }

  const matrix: Record<WorkArrangement, Record<WorkArrangement, number>> = {
    onsite: { onsite: 1, hybrid: 0.75, remote: 0.25 },
    hybrid: { onsite: 0.75, hybrid: 1, remote: 0.75 },
    remote: { onsite: 0.25, hybrid: 0.75, remote: 1 },
  };
  const score = matrix[student.remotePreference][job.workArrangement];
  const explanation = score === 1 ? "The work arrangement exactly matches the student's preference." : score >= 0.5 ? "The work arrangement is reasonably compatible with the student's preference." : "The work arrangement conflicts with the student's preference.";
  return result("remotePreference", score, explanation, statusFor(score), { preferred: student.remotePreference, offered: job.workArrangement });
}

function result(criterion: MatchCriterion, score: number, explanation: string, status: CriterionStatus, facts?: CriterionResult["facts"]): CriterionResult {
  const normalized = round(clamp(score), 4);
  const weight = MATCH_WEIGHTS[criterion];
  return { score: normalized, weight, weightedScore: round(normalized * weight, 2), status, explanation, facts };
}

function statusFor(score: number): CriterionStatus {
  if (score >= 0.85) return "match";
  if (score >= 0.5) return "partial";
  return "mismatch";
}

function normalizeId(value: string | number) { return String(value).trim().toLowerCase(); }
function normalizeText(value: string) { return value.trim().toLowerCase().replace(/\s+/g, " "); }
function normalizeDay(value: string) { return value.trim().toLowerCase(); }
function clamp(value: number) { return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)); }
function round(value: number, digits: number) { const factor = 10 ** digits; return Math.round(value * factor) / factor; }

function toMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function toInterval(slot: AvailabilitySlot) {
  const start = toMinutes(slot.startTime);
  const end = toMinutes(slot.endTime);
  return start === null || end === null || start >= end ? null : { start, end };
}

function totalMinutes(slots: AvailabilitySlot[]) {
  return slots.reduce((total, slot) => { const interval = toInterval(slot); return total + (interval ? interval.end - interval.start : 0); }, 0);
}

function coveredBy(target: { start: number; end: number }, slots: AvailabilitySlot[]) {
  const overlaps = slots
    .map(toInterval)
    .filter((interval): interval is { start: number; end: number } => Boolean(interval))
    .map((interval) => ({ start: Math.max(target.start, interval.start), end: Math.min(target.end, interval.end) }))
    .filter((interval) => interval.start < interval.end)
    .sort((a, b) => a.start - b.start);
  if (!overlaps.length) return 0;

  let covered = 0;
  let current = overlaps[0];
  for (const interval of overlaps.slice(1)) {
    if (interval.start <= current.end) current.end = Math.max(current.end, interval.end);
    else { covered += current.end - current.start; current = interval; }
  }
  return covered + current.end - current.start;
}

function hasCoordinates(value: { latitude?: number | null; longitude?: number | null }): value is { latitude: number; longitude: number } {
  return Number.isFinite(value.latitude) && Number.isFinite(value.longitude);
}

export function haversineKm(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number) {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = toRadians(latitudeB - latitudeA);
  const longitudeDelta = toRadians(longitudeB - longitudeA);
  const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(toRadians(latitudeA)) * Math.cos(toRadians(latitudeB)) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
