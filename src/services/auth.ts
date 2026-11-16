import axios from "axios";

/** Server message from a failed request, or a fallback. */
export function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function registerAccount(input: {
  name: string;
  email: string;
  password: string;
}) {
  try {
    await axios.post("/api/auth/signup", input);
  } catch (error) {
    throw new Error(getErrorMessage(error, "We couldn't create your account."));
  }
}

export async function sendVerificationEmail(email: string) {
  try {
    await axios.post("/api/auth/send-verification", { email });
  } catch (error) {
    throw new Error(getErrorMessage(error, "We couldn't send the email. Try again."));
  }
}

export async function verifyEmailToken(token: string) {
  const { data } = await axios.post<{ success?: boolean }>(
    "/api/auth/verify-email",
    { token },
    { validateStatus: () => true }
  );
  return data?.success === true;
}
