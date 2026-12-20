import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ success: false, message: "Email verification is disabled." }, { status: 410 });
}
