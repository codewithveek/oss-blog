import { NextRequest, NextResponse } from "next/server";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/auth/password";
import { createUser } from "@/src/lib/queries/create-user";
import { getUser } from "@/src/lib/queries/get-user";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!name || !email || !password) {
      return NextResponse.json(
        { data: null, message: "Name, email and password are required." },
        { status: 400 }
      );
    }
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { data: null, message: "Enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        {
          data: null,
          message: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`,
        },
        { status: 400 }
      );
    }

    if (await getUser(email)) {
      return NextResponse.json(
        { data: null, message: "An account with this email already exists. Log in instead." },
        { status: 409 }
      );
    }

    // The username starts from the email's local part; createUser makes it unique.
    const user = await createUser({
      name,
      email,
      password,
      username: email.split("@")[0],
    });
    return NextResponse.json({ data: user, message: "Account created" });
  } catch (error) {
    console.error("Signup failed:", error);
    return NextResponse.json(
      { data: null, message: "We couldn't create your account. Try again." },
      { status: 500 }
    );
  }
}
