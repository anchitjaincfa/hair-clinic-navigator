import { NextRequest, NextResponse } from "next/server";
import type { UserProfile } from "../../../lib/domain";
import { getRecommendations } from "../../../lib/ai";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { profile?: UserProfile; latestScore?: number };
  const profile = body.profile;
  const latestScore = typeof body.latestScore === "number" ? body.latestScore : undefined;

  if (!profile) {
    return NextResponse.json({ error: "profile required" }, { status: 400 });
  }

  const payload = await getRecommendations(profile, latestScore);
  return NextResponse.json(payload);
}
