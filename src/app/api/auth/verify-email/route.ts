import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "Email verification is disabled." }, { status: 410 });
}
