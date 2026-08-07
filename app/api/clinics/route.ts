import { NextRequest, NextResponse } from "next/server";
import { fitClinicToProfile, starterClinics } from "../../../lib/data";
import type { UserProfile } from "../../../lib/domain";

export async function GET() {
  return NextResponse.json(starterClinics);
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { profile?: UserProfile; latestScore?: number };
  const { profile, latestScore } = body;

  if (!profile) {
    return NextResponse.json({ error: "profile required" }, { status: 400 });
  }

  const ranked = fitClinicToProfile(profile, typeof latestScore === "number" ? latestScore : 60);
  return NextResponse.json(ranked);
}
