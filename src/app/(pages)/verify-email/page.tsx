import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyEmailScreen } from "@/src/components/auth/verification-screens";

export const metadata: Metadata = { title: "Verify your email", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <VerifyEmailScreen />
    </Suspense>
  );
}
