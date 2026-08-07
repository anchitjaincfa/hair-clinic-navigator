# NerdWallet for Hair Clinics

This project is a starter MVP built from the Ideabrowser concept:
**the NerdWallet of hair clinics**.

## What it does

- Collects a user profile (`/` step 1).
- Accepts up to 10 recent hairline photos and computes a lightweight score using client-side image sampling (`/` step 2).
- Generates action recommendations based on profile + photo checkpoint (`/` step 3).
- Ranks verified clinics by fit score and exposes trust metrics/commission economics (`/` step 4).
- Includes API endpoints for backend integration (`/api/recommendations`, `/api/clinics`, `/api/leads`).
- Includes a basic operations dashboard at `/admin`.

## Repository structure

- `app/` Next.js App Router routes.
- `components/` workspace UI component.
- `lib/` business rules, clinic data, match scoring and recommendations engine.
- `app/api/*` sample endpoints for future service integrations.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Notes

- This MVP stores progress checkpoints locally in browser storage for fast local testing.
- No PHI or medical diagnosis is provided; this is a decision-support prototype.
- Image analysis is intentionally deterministic and heuristic-based.

## Deployment

Push to `main` on this private repo and connect to Vercel for CI/CD.
