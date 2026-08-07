import { NextRequest, NextResponse } from "next/server";
import { recommendations } from "../../../lib/data";
import type { UserProfile } from "../../../lib/domain";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { profile?: UserProfile; latestScore?: number };
  const profile = body.profile;
  const latestScore = typeof body.latestScore === "number" ? body.latestScore : undefined;

  if (!profile) {
    return NextResponse.json({ error: "profile required" }, { status: 400 });
  }

  return NextResponse.json(recommendations(profile, latestScore));
}
