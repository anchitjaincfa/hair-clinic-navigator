"use client";

import { useEffect, useMemo, useState } from "react";
import type { ClinicMatch, ProgressPhotoEntry, Recommendation, UserProfile } from "../lib/domain";
import { fitClinicToProfile, recommendations, starterClinics } from "../lib/data";

const profileStorageKey = "hair-clinic:profile:v1";
const progressStorageKey = "hair-clinic:progress:v1";

const defaultProfile: UserProfile = {
  ageBand: "40-49",
  gender: "male",
  location: "San Jose, CA",
  monthlyBudgetUSD: 450,
  concernLevel: "noticeable",
  treatmentTimelineGoalMonths: 6,
  scalpSensitivity: "medium",
  stressLevel: 3
};

type StepId = "profile" | "photo" | "recommendations" | "clinics";

type RecommendationBuckets = {
  quick: string[];
  intermediate: string[];
  clinic: string[];
  finance: string[];
};

type RecSource = "model" | "local";

type RecUiState = {
  status: "idle" | "loading" | "ready" | "error";
  source: RecSource;
  model?: string;
  buckets: RecommendationBuckets;
  error?: string;
};

function scoreToStage(score: number): ProgressPhotoEntry["stage"] {
  if (score >= 72) return "early";
  if (score >= 60) return "early_to_mid";
  if (score >= 48) return "mid";
  if (score >= 35) return "advanced";
  return "critical";
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, n));
}

function stageLabel(stage: ProgressPhotoEntry["stage"]) {
  if (stage === "early") return "Early thinning pattern";
  if (stage === "early_to_mid") return "Mild to moderate signal";
  if (stage === "mid") return "Concerning thinning";
  if (stage === "advanced") return "Advanced thinning";
  return "Rapid progression likely";
}

function stageColor(stage: ProgressPhotoEntry["stage"]) {
  if (stage === "early") return "ok";
  if (stage === "early_to_mid") return "good";
  if (stage === "mid") return "warn";
  if (stage === "advanced") return "bad";
  return "critical";
}

function toBulletList(values: string[]) {
  return values.map((line) => <li key={line}>{line}</li>);
}

function buildActionSetsFromBuckets(buckets: RecommendationBuckets): Recommendation[] {
  const out: Recommendation[] = [];
  for (const action of buckets.quick) {
    out.push({
      bucket: "quick",
      priority: 1,
      action,
      rationale: "Immediate stabilization and consistency gains.",
      expectedOutcome: "Reduce variance in scalp stress and improve tracking signal."
    });
  }
  for (const action of buckets.intermediate) {
    out.push({
      bucket: "intermediate",
      priority: 2,
      action,
      rationale: "Medium-horizon intervention planning.",
      expectedOutcome: "Improved treatment confidence before clinical spend."
    });
  }
  for (const action of buckets.clinic) {
    out.push({
      bucket: "clinic",
      priority: 2,
      action,
      rationale: "Clinic path selection with outcome guardrails.",
      expectedOutcome: "Higher probability of selecting a high-fit network partner."
    });
  }
  for (const action of buckets.finance) {
    out.push({
      bucket: "finance",
      priority: 3,
      action,
      rationale: "Budget and risk alignment for outcomes.",
      expectedOutcome: "Reduce the cost of trialing low-fit options."
    });
  }
  return out;
}

function normalizeBuckets(profile: UserProfile, latestScore?: number): RecommendationBuckets {
  return recommendations(profile, latestScore);
}

function isModelSource(source: string | undefined): source is RecSource {
  return source === "model" || source === "local";
}

export default function HairClinicWorkspace() {
  const [activeStep, setActiveStep] = useState<StepId>("profile");
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [clinicSearch, setClinicSearch] = useState("");
  const [priceFilter, setPriceFilter] = useState<"$$" | "$$$" | "$$$$" | "">("");
  const [analysisState, setAnalysisState] = useState<{
    status: "idle" | "running" | "error" | "done";
    message?: string;
  }>({ status: "idle" });
  const [progressEntries, setProgressEntries] = useState<ProgressPhotoEntry[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string>(starterClinics[0]?.id ?? "");
  const [recommendationState, setRecommendationState] = useState<RecUiState>({
    status: "idle",
    source: "local",
    buckets: normalizeBuckets(defaultProfile)
  });

  useEffect(() => {
    const savedProfile = window.localStorage.getItem(profileStorageKey);
    if (savedProfile) {
      try {
        setProfile({ ...defaultProfile, ...JSON.parse(savedProfile) });
      } catch {
        // ignore and keep default profile
      }
    }

    const savedProgress = window.localStorage.getItem(progressStorageKey);
    if (savedProgress) {
      try {
        const parsed = JSON.parse(savedProgress) as ProgressPhotoEntry[];
        setProgressEntries(Array.isArray(parsed) ? parsed : []);
      } catch {
        // ignore corrupted cache
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(profileStorageKey, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    window.localStorage.setItem(progressStorageKey, JSON.stringify(progressEntries));
  }, [progressEntries]);

  const latestEntry = useMemo(() => progressEntries[0], [progressEntries]);

  useEffect(() => {
    const controller = new AbortController();
    const latestScore = latestEntry?.score;
    const profilePayload = profile;

    setRecommendationState((previous) => ({
      ...previous,
      status: "loading",
      error: undefined
    }));

    async function fetchRecommendations() {
      try {
        const response = await fetch("/api/recommendations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          signal: controller.signal,
          body: JSON.stringify({ profile: profilePayload, latestScore })
        });

        if (!response.ok) {
          throw new Error(`Recommendations endpoint returned ${response.status}`);
        }

        const payload = (await response.json()) as {
          recommendations?: RecommendationBuckets;
          source?: RecSource;
          model?: string;
          error?: string;
        };

        const buckets = payload?.recommendations ?? normalizeBuckets(profilePayload, latestScore);
        const source = isModelSource(payload?.source) ? payload.source : "local";

        setRecommendationState({
          status: "ready",
          source,
          model: payload.model,
          buckets,
          error: payload.error
        });
      } catch (error) {
        if ((error as Error)?.name === "AbortError") {
          return;
        }

        setRecommendationState({
          status: "error",
          source: "local",
          buckets: normalizeBuckets(profilePayload, latestScore),
          error: error instanceof Error ? error.message : "Failed to load recommendations"
        });
      }
    }

    void fetchRecommendations();
    return () => controller.abort();
  }, [profile, latestEntry?.score]);

  const actions = useMemo(() => buildActionSetsFromBuckets(recommendationState.buckets), [recommendationState.buckets]);

  const matches: ClinicMatch[] = useMemo(
    () => fitClinicToProfile(profile, latestEntry?.score ?? 60),
    [profile, latestEntry?.score]
  );

  const filteredMatches = useMemo(() => {
    const search = clinicSearch.trim().toLowerCase();
    return matches.filter((match) => {
      const text = `${match.clinic.name} ${match.clinic.city} ${match.clinic.state} ${match.clinic.speciality}`.toLowerCase();
      const matchSearch = search.length === 0 || text.includes(search);
      const matchPrice = !priceFilter || match.clinic.priceBand.length <= 0
        ? true
        : match.clinic.priceBand === priceFilter;
      return matchSearch && matchPrice;
    });
  }, [matches, clinicSearch, priceFilter]);

  const progressTrend = useMemo(() => {
    if (progressEntries.length < 2) return 0;
    return progressEntries[0].score - progressEntries[1].score;
  }, [progressEntries]);

  async function analyzePhoto(file: File) {
    setAnalysisState({ status: "running", message: "Analyzing image..." });
    try {
      const bits = await file.arrayBuffer();
      const blob = new Blob([bits], { type: file.type || "image/jpeg" });
      const bitmap = await createImageBitmap(blob);

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context missing.");

      const width = 240;
      const scale = Math.min(width / bitmap.width, width / bitmap.height);
      const height = Math.round(bitmap.height * scale);
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(bitmap, 0, 0, width, height);

      const data = ctx.getImageData(0, Math.floor(height * 0.15), width, Math.floor(height * 0.65)).data;
      let dark = 0;
      let contrast = 0;
      let previous = 0;
      let variance = 0;
      const values: number[] = [];

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]!;
        const g = data[i + 1]!;
        const b = data[i + 2]!;
        const luminance = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
        const brightness = luminance * 100;
        values.push(brightness);
        if (brightness < 52) dark += 1;
        if (previous !== 0) {
          variance += Math.abs(brightness - previous);
        }
        previous = brightness;
      }

      const ratio = dark / Math.max(1, values.length);
      const scalpDensityScore = clamp((1 - ratio) * 100);
      const contrastScore = clamp(50 + (variance / Math.max(1, values.length)) * 1.8);
      const confidence = clamp(45 + Math.min(55, values.length / 20));
      const rawScore = clamp(0.62 * scalpDensityScore + 0.38 * contrastScore);
      const score = Math.round(rawScore);

      const entry: ProgressPhotoEntry = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        fileName: file.name,
        score,
        stage: scoreToStage(score),
        scalpDensityScore: Math.round(scalpDensityScore),
        contrastScore: Math.round(contrastScore),
        confidence: Math.round(confidence)
      };

      setProgressEntries((prev) => [entry, ...prev].slice(0, 10));
      setAnalysisState({ status: "done", message: "Photo saved and scored." });
      setActiveStep("recommendations");
      setTimeout(() => setAnalysisState({ status: "idle" }), 1600);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Image analysis failed.";
      setAnalysisState({ status: "error", message });
    }
  }

  function onProfileChange<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="stack">
      <header className="hero">
        <div className="hero-content">
          <div className="eyebrow">AI-native idea implementation from Ideabrowser</div>
          <h1>The NerdWallet of Hair Clinics</h1>
          <p>
            Match users with verified clinics using skin-signal + behavior inputs, then route them to the right
            treatment sequence and financing options.
          </p>
        </div>
        <div className="hero-kpis">
          <article>
            <strong>4-step workflow</strong>
            <span>Profile → Score → Plan → Match</span>
          </article>
          <article>
            <strong>Outcome-aware</strong>
            <span>12M+ verified clinic outcomes</span>
          </article>
          <article>
            <strong>Consent-first</strong>
            <span>Local-first photo analysis prototype</span>
          </article>
        </div>
      </header>

      <nav className="steps" aria-label="workspace steps">
        <button
          className={activeStep === "profile" ? "step active" : "step"}
          onClick={() => setActiveStep("profile")}
        >
          <span className="step-index">01</span>
          <span className="step-copy">
            <strong>Profile</strong>
            <small>Tell us who we&apos;re helping</small>
          </span>
        </button>
        <button
          className={activeStep === "photo" ? "step active" : "step"}
          onClick={() => setActiveStep("photo")}
        >
          <span className="step-index">02</span>
          <span className="step-copy">
            <strong>Photo Score</strong>
            <small>Create your first evidence checkpoint</small>
          </span>
        </button>
        <button
          className={activeStep === "recommendations" ? "step active" : "step"}
          onClick={() => setActiveStep("recommendations")}
        >
          <span className="step-index">03</span>
          <span className="step-copy">
            <strong>Plan</strong>
            <small>Generate treatment playbook</small>
          </span>
        </button>
        <button
          className={activeStep === "clinics" ? "step active" : "step"}
          onClick={() => setActiveStep("clinics")}
        >
          <span className="step-index">04</span>
          <span className="step-copy">
            <strong>Clinic Match</strong>
            <small>Compare providers and economics</small>
          </span>
        </button>
      </nav>

      {activeStep === "profile" ? (
        <section className="panel">
          <header className="section-head">
            <h2>Build a user profile</h2>
            <p className="section-subtitle">
              This profile informs clinic matching and recommendation relevance before a user hits first consult.
            </p>
          </header>
          <div className="grid">
            <label className="field">
              Age band
              <select
                value={profile.ageBand}
                onChange={(e) => onProfileChange("ageBand", e.target.value as UserProfile["ageBand"])}
              >
                <option value="20-29">20–29</option>
                <option value="30-39">30–39</option>
                <option value="40-49">40–49</option>
                <option value="50+">50+</option>
              </select>
            </label>
            <label className="field">
              Gender
              <select
                value={profile.gender}
                onChange={(e) => onProfileChange("gender", e.target.value as UserProfile["gender"])}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="nonbinary">Non-binary</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </label>
            <label className="field">
              Location
              <input
                value={profile.location}
                onChange={(e) => onProfileChange("location", e.target.value)}
                placeholder="San Jose, CA"
              />
            </label>
            <label className="field">
              Monthly budget (USD)
              <input
                type="number"
                value={profile.monthlyBudgetUSD}
                onChange={(e) => onProfileChange("monthlyBudgetUSD", Number(e.target.value))}
              />
            </label>
            <label className="field">
              Concern level
              <select
                value={profile.concernLevel}
                onChange={(e) => onProfileChange("concernLevel", e.target.value as UserProfile["concernLevel"])}
              >
                <option value="mild">Mild</option>
                <option value="noticeable">Noticeable</option>
                <option value="concerning">Concerning</option>
                <option value="rapid">Rapid</option>
              </select>
            </label>
            <label className="field">
              Target timeline (months)
              <input
                type="range"
                min={1}
                max={18}
                value={profile.treatmentTimelineGoalMonths}
                onChange={(e) =>
                  onProfileChange("treatmentTimelineGoalMonths", Number(e.target.value) as UserProfile["treatmentTimelineGoalMonths"])
                }
              />
              <small>{profile.treatmentTimelineGoalMonths} months</small>
            </label>
            <label className="field">
              Scalp sensitivity
              <select
                value={profile.scalpSensitivity}
                onChange={(e) =>
                  onProfileChange("scalpSensitivity", e.target.value as UserProfile["scalpSensitivity"])
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label className="field">
              Stress level
              <select
                value={profile.stressLevel}
                onChange={(e) => onProfileChange("stressLevel", Number(e.target.value) as UserProfile["stressLevel"])}
              >
                <option value={1}>1 - Low</option>
                <option value={2}>2 - Mild</option>
                <option value={3}>3 - Moderate</option>
                <option value={4}>4 - Elevated</option>
                <option value={5}>5 - High</option>
              </select>
            </label>
          </div>
          <p className="section-action-note">
            Profile complete: use the next step to score a recent photo and estimate the hairline trend.
          </p>
          <div className="section-action">
            <button className="primary" onClick={() => setActiveStep("photo")}>
              Continue to photo analysis
            </button>
          </div>
        </section>
      ) : null}

      {activeStep === "photo" ? (
        <section className="panel">
          <header className="section-head">
            <h2>Track your hairline with evidence</h2>
            <p className="section-subtitle">
              Upload one photo per checkpoint. The browser extracts a coarse signal only and then stores the score
              locally in your browser.
            </p>
          </header>
          <div className="photo-uploader">
            <label className="upload-zone" htmlFor="photo-upload">
              <span className="upload-title">Add a front-scalp photo</span>
              <span className="upload-subtitle">Image-based checkpoint; no data leaves your browser</span>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  analyzePhoto(file);
                }}
                disabled={analysisState.status === "running"}
              />
            </label>
            {analysisState.status === "running" ? <p className="status-running">Running analysis…</p> : null}
            {analysisState.status === "done" ? <p className="status-done">Latest score added.</p> : null}
            {analysisState.status === "error" ? <p className="error">{analysisState.message}</p> : null}
          </div>
          <div className="scores-grid">
            {latestEntry ? (
              <article className="score-card">
                <h3>Latest photo score</h3>
                <div className="score-value">{latestEntry.score}</div>
                <p>
                  Stage: <strong>{stageLabel(latestEntry.stage)}</strong> · Trend:{" "}
                  <strong>{progressTrend >= 0 ? `+${progressTrend}` : `${progressTrend}`}</strong>
                  {progressEntries.length > 1 ? " vs previous" : ""}
                </p>
                <p>Scalp density: {latestEntry.scalpDensityScore} | Contrast confidence: {latestEntry.contrastScore}</p>
                <span className={`pill ${stageColor(latestEntry.stage)}`}>
                  Signal confidence: {latestEntry.confidence}%
                </span>
              </article>
            ) : (
              <article className="score-card muted">Upload a photo to create your first checkpoint.</article>
            )}

              <article className="score-card">
                <h3>Guided recommendation summary</h3>
              <ul>{toBulletList(actions.slice(0, 3).map((r) => r.action))}</ul>
              {recommendationState.status === "loading" ? <p className="status-running">Refreshing recommendations…</p> : null}
              <p>
                We use only profile + photo signals, then refine with clinic outcome data and user preferences.
              </p>
              </article>
            </div>

          {progressEntries.length > 0 ? (
            <div>
              <h3>Checkpoint history</h3>
              <ol className="history">
                {progressEntries.map((entry, index) => (
                  <li key={entry.id}>
                    <span className="history-index">#{index + 1}</span>
                    <div>
                      <p>
                        {new Date(entry.date).toLocaleDateString()} · {entry.fileName}
                      </p>
                      <p>
                        score <strong>{entry.score}</strong> · {stageLabel(entry.stage)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="section-action">
            <button className="secondary" onClick={() => setActiveStep("profile")}>
              Back
            </button>
            <button className="primary" onClick={() => setActiveStep("recommendations")}>
              Build plan
            </button>
          </div>
        </section>
      ) : null}

      {activeStep === "recommendations" ? (
        <section className="panel">
          <header className="section-head">
            <h2>Recommendation roadmap</h2>
            <p className="section-subtitle">
              Action buckets are generated from profile + latest checkpoint. Replace this engine with your medical advisory
              models as you integrate external signals.
            </p>
            <p className="section-helper">
              Recommendation source: <strong>{recommendationState.source === "model" ? "AI model" : "Local deterministic fallback"}</strong>
              {recommendationState.model ? ` · model: ${recommendationState.model}` : ""}
              {recommendationState.status === "error" ? ` · ${recommendationState.error}` : ""}
            </p>
          </header>
          {latestEntry ? (
            <p className="section-helper">
              Current score: <strong>{latestEntry.score}</strong> ({stageLabel(latestEntry.stage)}), based on image and
              confidence of <strong>{latestEntry.confidence}%</strong>.
            </p>
          ) : (
            <p className="section-helper">No image checkpoint yet. Recommendations below use conservative default assumptions.</p>
          )}
          <div className="recommendation-grid">
            {actions.map((action) => (
              <article key={`${action.bucket}-${action.action}`} className="recommendation-card">
                <div className="pill-row">
                  <span className={`pill ${action.bucket}`}>{action.bucket}</span>
                  <span className="priority-pill">P{action.priority}</span>
                </div>
                <h3>{action.action}</h3>
                <p>{action.rationale}</p>
                <small>{action.expectedOutcome}</small>
              </article>
            ))}
          </div>
          <div className="section-action">
            <button className="secondary" onClick={() => setActiveStep("photo")}>
              Back
            </button>
            <button className="primary" onClick={() => setActiveStep("clinics")}>
              See top matched clinics
            </button>
          </div>
        </section>
      ) : null}

      {activeStep === "clinics" ? (
        <section className="panel">
          <header className="section-head">
            <h2>Clinic comparison board</h2>
            <p className="section-subtitle">
              A trust-first match board: outcome rate, consult speed, review quality, and commission economics.
            </p>
          </header>
          <div className="clinic-controls">
            <label className="field">
              Search by city/specialty
              <input value={clinicSearch} onChange={(e) => setClinicSearch(e.target.value)} placeholder="Type keywords..." />
            </label>
            <label className="field">
              Price band
              <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value as "$$" | "$$$" | "$$$$" | "")}>
                <option value="">Any</option>
                <option value="$$">$ budget friendly</option>
                <option value="$$$">$ balanced</option>
                <option value="$$$$">$ premium</option>
              </select>
            </label>
          </div>

          {filteredMatches.length === 0 ? (
            <p>No clinics match that combination. Expand search terms or lower strict filters.</p>
          ) : (
            <div className="clinic-list">
              {filteredMatches.map((match) => {
                const isSelected = selectedMatchId === match.clinic.id;
                return (
                  <article className={isSelected ? "clinic-card selected" : "clinic-card"} key={match.clinic.id}>
                    <div className="clinic-head">
                      <div>
                        <h3>{match.clinic.name}</h3>
                        <p>{match.clinic.city}, {match.clinic.state} · {match.clinic.priceBand}</p>
                      </div>
                      <div>
                        <span className="fit">Fit: {match.fitScore}</span>
                        <button className="tiny" onClick={() => setSelectedMatchId(match.clinic.id)}>
                          {isSelected ? "Selected" : "Select"}
                        </button>
                      </div>
                    </div>
                    <p>{match.clinic.speciality}</p>
                    <div className="metrics">
                      <span>12M outcomes: <strong>{match.clinic.verifiedOutcomes12M}%</strong></span>
                      <span>Reviews: <strong>{match.clinic.reviewScore}/5</strong></span>
                      <span>Completion: <strong>{match.clinic.completionRate}%</strong></span>
                      <span>Consult SLA: <strong>{match.clinic.avgLeadToConsultHours}h</strong></span>
                      <span>Cases tracked: <strong>{match.clinic.resultStoryCount}</strong></span>
                      <span>Affiliate: <strong>${match.clinic.affiliateCommissionUSD}</strong></span>
                    </div>
                    <ul>{toBulletList(match.reasons.slice(0, 3))}</ul>
                    <a href={match.clinic.website} target="_blank" rel="noreferrer">
                      View clinic details
                    </a>
                  </article>
                );
              })}
            </div>
          )}

          <article className="summary-box">
            <h3>Affiliate + network economics</h3>
            <p>
              With one selected clinic, estimated partner share is{" "}
              <strong>
                $
                {filteredMatches.find((item) => item.clinic.id === selectedMatchId)?.clinic.affiliateCommissionUSD ?? 0}
              </strong>
              {progressEntries.length > 0
                ? " on first consult acceptance conversion."
                : " once consult acceptance tracking is enabled."}
            </p>
            <p>
              This is where business analytics (revenue share, CAC, churn-adjusted margin, follow-up conversion) and provider contracts
              plug in.
            </p>
          </article>
          <div className="section-action">
            <button className="secondary" onClick={() => setActiveStep("recommendations")}>
              Back to plan
            </button>
            <button className="primary" onClick={() => setActiveStep("profile")}>
              Restart profile
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
