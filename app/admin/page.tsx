import { starterClinics } from "../../lib/data";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const averageOutcomes = Math.round(
    starterClinics.reduce((acc, clinic) => acc + clinic.verifiedOutcomes12M, 0) / starterClinics.length
  );
  const averageReview = (
    starterClinics.reduce((acc, clinic) => acc + clinic.reviewScore, 0) / starterClinics.length
  ).toFixed(1);

  return (
    <div className="page-shell">
      <main className="panel" style={{ marginTop: "1rem" }}>
        <h1>Operations dashboard</h1>
        <p>Private partner-console preview for your internal team.</p>
        <div className="recommendation-grid">
          <article className="recommendation-card">
            <h2>Network reach</h2>
            <p>{starterClinics.length} verified clinics online</p>
          </article>
          <article className="recommendation-card">
            <h2>12M outcomes mean</h2>
            <p>{averageOutcomes}% average success benchmark</p>
          </article>
          <article className="recommendation-card">
            <h2>Review average</h2>
            <p>{averageReview}/5 across all clinics</p>
          </article>
        </div>
        <h2 style={{ marginTop: "1rem" }}>Clinic roster</h2>
        <ol>
          {starterClinics.map((clinic) => (
            <li key={clinic.id}>
              <strong>{clinic.name}</strong> · {clinic.city} · {clinic.priceBand} · {clinic.verifiedOutcomes12M}% outcomes
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
