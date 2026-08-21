export type EmploymentType = "part_time" | "temporary" | "seasonal" | "internship";
export type ExperienceLevel = "no_experience" | "entry_level" | "intermediate";
export type WorkArrangement = "onsite" | "hybrid" | "remote";

export type MatchCriterion =
  | "skills"
  | "experience"
  | "jobType"
  | "availability"
  | "distance"
  | "workingHours"
  | "remotePreference";

export type AvailabilitySlot = {
  day: string;
  startTime: string;
  endTime: string;
};

export type StudentMatchProfile = {
  skillIds: Array<string | number>;
  experienceLevel?: ExperienceLevel | null;
  preferredJobType?: EmploymentType | null;
  availability: AvailabilitySlot[];
  latitude?: number | null;
  longitude?: number | null;
  locationText?: string | null;
  preferredDistanceKm?: number | null;
  preferredWeeklyHours?: number | null;
  remotePreference?: WorkArrangement | null;
};

export type JobSkill = {
  skillId: string | number;
  name?: string | null;
  required: boolean;
};

export type JobMatchProfile = {
  skills: JobSkill[];
  experienceLevel: ExperienceLevel;
  employmentType: EmploymentType;
  schedule: AvailabilitySlot[];
  latitude?: number | null;
  longitude?: number | null;
  locationText?: string | null;
  weeklyHours?: number | null;
  workArrangement: WorkArrangement;
};

export type CriterionStatus = "match" | "partial" | "mismatch" | "neutral";

export type CriterionResult = {
  score: number;
  weight: number;
  weightedScore: number;
  status: CriterionStatus;
  explanation: string;
  facts?: Record<string, string | number | boolean | null>;
};

export type MatchBreakdown = Record<MatchCriterion, CriterionResult>;

export type MatchResult = {
  score: number;
  breakdown: MatchBreakdown;
  reasons: string[];
  warnings: string[];
};
