export type HairStage = "early" | "early_to_mid" | "mid" | "advanced" | "critical";

export type HairConcern = "mild" | "noticeable" | "concerning" | "rapid";

export interface UserProfile {
  ageBand: "20-29" | "30-39" | "40-49" | "50+";
  gender: "male" | "female" | "nonbinary" | "prefer_not_to_say";
  location: string;
  monthlyBudgetUSD: number;
  concernLevel: HairConcern;
  treatmentTimelineGoalMonths: number;
  scalpSensitivity: "low" | "medium" | "high";
  stressLevel: 1 | 2 | 3 | 4 | 5;
}

export interface ProgressPhotoEntry {
  id: string;
  date: string;
  fileName: string;
  score: number;
  stage: HairStage;
  scalpDensityScore: number;
  contrastScore: number;
  confidence: number;
}

export interface ClinicProfile {
  id: string;
  name: string;
  city: string;
  state: string;
  priceBand: "$$" | "$$$" | "$$$$";
  speciality: string;
  verifiedOutcomes12M: number;
  reviewScore: number;
  completionRate: number;
  avgLeadToConsultHours: number;
  resultStoryCount: number;
  tags: string[];
  telehealthReady: boolean;
  affiliateCommissionUSD: number;
  logo: string;
  website: string;
}

export interface ClinicMatch {
  clinic: ClinicProfile;
  fitScore: number;
  reasons: string[];
}

export interface Recommendation {
  bucket: "quick" | "intermediate" | "clinic" | "finance";
  priority: 1 | 2 | 3;
  action: string;
  rationale: string;
  expectedOutcome: string;
}
