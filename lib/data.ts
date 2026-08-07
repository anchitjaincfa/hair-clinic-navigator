import { ClinicProfile, ClinicMatch, HairConcern, HairStage, UserProfile } from "./domain";

export const starterClinics: ClinicProfile[] = [
  {
    id: "beacon-medical-bay-area",
    name: "Astra Hair & Scalp Clinic",
    city: "San Jose",
    state: "CA",
    priceBand: "$$$",
    speciality: "Hair loss prevention and transplant pipeline optimization",
    verifiedOutcomes12M: 81,
    reviewScore: 4.8,
    completionRate: 92,
    avgLeadToConsultHours: 18,
    resultStoryCount: 1200,
    tags: ["DHT protocol", "AI scalp mapping", "telehealth follow-up"],
    telehealthReady: true,
    affiliateCommissionUSD: 220,
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/240px-No_image_available.svg.png",
    website: "https://example.com/clinic/astra"
  },
  {
    id: "ridge-derma-ny",
    name: "Ridge & Crown Medical Center",
    city: "New York",
    state: "NY",
    priceBand: "$$$$",
    speciality: "Transplant surgery and postoperative monitoring",
    verifiedOutcomes12M: 89,
    reviewScore: 4.9,
    completionRate: 95,
    avgLeadToConsultHours: 26,
    resultStoryCount: 980,
    tags: ["FUE specialist", "follicular unit extraction", "post-op concierge care"],
    telehealthReady: false,
    affiliateCommissionUSD: 280,
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/240px-No_image_available.svg.png",
    website: "https://example.com/clinic/ridge"
  },
  {
    id: "skyline-hair-clinic",
    name: "Northline Hair Clinic",
    city: "Denver",
    state: "CO",
    priceBand: "$$",
    speciality: "Hairline stabilization and dermatology-guided prevention",
    verifiedOutcomes12M: 72,
    reviewScore: 4.5,
    completionRate: 83,
    avgLeadToConsultHours: 15,
    resultStoryCount: 640,
    tags: ["medical-grade assessment", "nutritional pathway", "early-stage specialists"],
    telehealthReady: true,
    affiliateCommissionUSD: 150,
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/240px-No_image_available.svg.png",
    website: "https://example.com/clinic/skyline"
  },
  {
    id: "pacific-line-clinic",
    name: "Pacific Line Scalp Wellness",
    city: "Los Angeles",
    state: "CA",
    priceBand: "$$$",
    speciality: "Combination treatment planning with outcome audits",
    verifiedOutcomes12M: 76,
    reviewScore: 4.6,
    completionRate: 87,
    avgLeadToConsultHours: 22,
    resultStoryCount: 770,
    tags: ["outcome dashboard", "PRP", "financing options"],
    telehealthReady: true,
    affiliateCommissionUSD: 210,
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/240px-No_image_available.svg.png",
    website: "https://example.com/clinic/pacific"
  },
  {
    id: "heartland-hair-hub",
    name: "Heartland Hair Hub",
    city: "Chicago",
    state: "IL",
    priceBand: "$$",
    speciality: "Men's and women's thinning support clinic",
    verifiedOutcomes12M: 69,
    reviewScore: 4.3,
    completionRate: 80,
    avgLeadToConsultHours: 20,
    resultStoryCount: 410,
    tags: ["family plans", "quick teleconsult", "budget-first approach"],
    telehealthReady: true,
    affiliateCommissionUSD: 120,
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/240px-No_image_available.svg.png",
    website: "https://example.com/clinic/heartland"
  }
];

const concernToStageMap: Record<HairConcern, HairStage> = {
  mild: "early",
  noticeable: "early_to_mid",
  concerning: "mid",
  rapid: "advanced"
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function fitClinicToProfile(profile: UserProfile, score: number): ClinicMatch[] {
  const base = concernToStageMap[profile.concernLevel];

  const ranked = starterClinics.map((clinic) => {
    let fit = 0;
    const reasons: string[] = [];

    if (profile.monthlyBudgetUSD >= 300 && clinic.priceBand !== "$$$$") {
      fit += 12;
      reasons.push("Budget aligns with mid-tier and above pricing.");
    }
    if (profile.monthlyBudgetUSD >= 800 && clinic.priceBand === "$$$$") {
      fit += 8;
      reasons.push("Higher budget allows access to premium outcomes.");
    }

    if (base === "advanced" && clinic.speciality.includes("transplant")) {
      fit += 20;
      reasons.push("Specialized transplant expertise for advanced progression.");
    }
    if ((base === "early" || base === "early_to_mid") && clinic.speciality.includes("prevention")) {
      fit += 14;
      reasons.push("Good for prevention-first strategy and early intervention.");
    }

    if (clinic.verifiedOutcomes12M >= 80) {
      fit += 15;
      reasons.push("Strong 12-month outcome track record.");
    }
    if (clinic.completionRate >= 90) {
      fit += 10;
      reasons.push("High consult-to-treatment follow-through.");
    }

    if (clinic.reviewScore >= 4.7) {
      fit += 8;
      reasons.push("Consistently high patient satisfaction.");
    }

    if (clinic.telehealthReady) {
      fit += 5;
      reasons.push("Telehealth-ready follow-up is available.");
    }

    if (score < 45 && clinic.priceBand === "$$") {
      fit += 10;
      reasons.push("Lower upfront cost is useful for faster onboarding.");
    }

    if (profile.scalpSensitivity === "high" && clinic.speciality.includes("monitoring")) {
      fit += 6;
      reasons.push("Monitoring-first approach fits sensitive scalp cases.");
    }

    if (fit < 35) {
      reasons.push("Complementary option if travel distance is still acceptable.");
    }

    return {
      clinic,
      fitScore: Math.round(clamp01(fit / 120) * 100),
      reasons
    };
  });

  return ranked.sort((a, b) => b.fitScore - a.fitScore);
}

export function recommendations(profile: UserProfile, latestScore?: number): {
  quick: string[];
  intermediate: string[];
  clinic: string[];
  finance: string[];
} {
  const score = latestScore ?? 60;
  const concernSeverity = concernToStageMap[profile.concernLevel];
  const quick: string[] = [];
  const intermediate: string[] = [];
  const clinic: string[] = [];
  const finance: string[] = [];

  if (score >= 70) {
    quick.push("Keep baseline care + consistency cadence for 6-8 weeks.");
    quick.push("Photo check monthly and reduce variables (sleep, stress, nutrition).");
    intermediate.push("Add scalp mapping every 30 days and validate progress trend.");
  } else if (score >= 45) {
    quick.push("Replace harsh regimens with clinically reviewed routine.");
    quick.push("Build a 12-week adherence plan and track every 14 days.");
    intermediate.push("Book a dermatology consult for baseline treatment mapping.");
  } else {
    quick.push("Prioritize professional assessment in the next 2 weeks.");
    quick.push("Avoid DIY interventions and stop low-signal treatments.");
    intermediate.push("Capture precise side/angle photos before consult.");
  }

  if (concernSeverity === "advanced" || concernSeverity === "critical") {
    clinic.push("Use result-oriented comparison: prioritize clinics with >80 score and fast consult speed.");
    clinic.push("Ask each clinic for 12-month before/after outcomes and case mix.");
    finance.push("Negotiate treatment plans and verify financing with fixed milestone pricing.");
  } else {
    clinic.push("Match with prevention-first clinics and request monitoring protocol.");
    finance.push("Use telehealth-led clinics first; escalate to procedural only with evidence.");
  }

  if (profile.treatmentTimelineGoalMonths <= 3) {
    quick.push("Use a 90-day execution lane with check-ins every 2 weeks.");
    clinic.push("Prioritize clinics with rapid-first consult turnaround.");
  }

  if (profile.stressLevel >= 4) {
    finance.push("Bundle care spend around measurable milestones to reduce churn risk.");
    intermediate.push("Use conservative budget thresholds until clinical clarity arrives.");
  }

  return { quick, intermediate, clinic, finance };
}
