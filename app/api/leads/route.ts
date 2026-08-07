import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const clinic = typeof body?.clinic === "string" ? body.clinic : "";

  if (!email || !name) {
    return NextResponse.json({ error: "name and email are required" }, { status: 400 });
  }

  return NextResponse.json({
    leadId: `lead_${Date.now().toString(36)}`,
    accepted: true,
    message: "Lead captured in temporary MVP mode.",
    details: { email, name, clinic }
  });
}
