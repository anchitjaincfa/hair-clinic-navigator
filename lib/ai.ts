import type { UserProfile } from "./domain";
import { recommendations as deterministicRecommendations } from "./data";

export type RecommendationBuckets = {
  quick: string[];
  intermediate: string[];
  clinic: string[];
  finance: string[];
};

type AIRecommendationEnvelope = {
  recommendations: RecommendationBuckets;
  source: "model" | "local";
  model?: string;
  error?: string;
};

function toTextList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    .map((entry) => entry.trim())
    .slice(0, 6);
}

function normalizeBuckets(input: unknown): RecommendationBuckets | null {
  if (!input || typeof input !== "object") return null;

  const raw = input as Record<string, unknown>;

  const quick = toTextList(
    "quick" in raw ? raw.quick : (raw as Record<string, unknown>).quick
  );
  const intermediate = toTextList(
    "intermediate" in raw ? raw.intermediate : (raw as Record<string, unknown>).intermediate
  );
  const clinic = toTextList(
    "clinic" in raw ? raw.clinic : (raw as Record<string, unknown>).clinic
  );
  const finance = toTextList(
    "finance" in raw ? raw.finance : (raw as Record<string, unknown>).finance
  );

  if (quick.length === 0 && intermediate.length === 0 && clinic.length === 0 && finance.length === 0) {
    return null;
  }

  return { quick, intermediate, clinic, finance };
}

function getModelName() {
  return process.env.OPENAI_RECOMMEND_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";
}

async function runOpenAI(profile: UserProfile, latestScore?: number): Promise<AIRecommendationEnvelope> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      recommendations: deterministicRecommendations(profile, latestScore),
      source: "local"
    };
  }

  const model = getModelName();
  const latest = typeof latestScore === "number" ? latestScore : 60;
  const prompt = {
    profile: {
      ageBand: profile.ageBand,
      gender: profile.gender,
      location: profile.location,
      monthlyBudgetUSD: profile.monthlyBudgetUSD,
      concernLevel: profile.concernLevel,
      treatmentTimelineGoalMonths: profile.treatmentTimelineGoalMonths,
      scalpSensitivity: profile.scalpSensitivity,
      stressLevel: profile.stressLevel
    },
    latestScore: latest
  };

  const requestBody = {
    model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are a medical-support recommendations assistant. Return only strict JSON (no markdown) using keys quick, intermediate, clinic, finance. Each must be an array of short, actionable strings."
      },
      {
        role: "user",
        content:
          "Generate a personalized action plan from profile + latestPhotoScore. Keep suggestions practical and conservative.\n" +
          JSON.stringify(prompt)
      }
    ]
  };

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed (${response.status})`);
    }

    const payload = await response.json();
    const raw = payload?.choices?.[0]?.message?.content;
    if (typeof raw !== "string") {
      throw new Error("Invalid OpenAI response shape");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const fallback = raw.match(/\{[\s\S]*\}/);
      parsed = fallback ? JSON.parse(fallback[0] ?? "{}") : null;
    }

    const modelBuckets = normalizeBuckets(parsed);
    if (!modelBuckets) {
      throw new Error("Model response missing recommendation buckets");
    }

    const deterministic = deterministicRecommendations(profile, latestScore);
    const safeBuckets: RecommendationBuckets = {
      quick: modelBuckets.quick.length ? modelBuckets.quick : deterministic.quick,
      intermediate: modelBuckets.intermediate.length ? modelBuckets.intermediate : deterministic.intermediate,
      clinic: modelBuckets.clinic.length ? modelBuckets.clinic : deterministic.clinic,
      finance: modelBuckets.finance.length ? modelBuckets.finance : deterministic.finance
    };

    return {
      recommendations: safeBuckets,
      source: "model",
      model
    };
  } catch (err) {
    return {
      recommendations: deterministicRecommendations(profile, latestScore),
      source: "local",
      error: err instanceof Error ? err.message : "Failed to parse recommendations"
    };
  }
}

export async function getRecommendations(profile: UserProfile, latestScore?: number): Promise<AIRecommendationEnvelope> {
  const openAIResult = await runOpenAI(profile, latestScore);
  return openAIResult;
}
