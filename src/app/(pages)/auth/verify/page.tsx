import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckEmailScreen } from "@/src/components/auth/verification-screens";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <CheckEmailScreen />
    </Suspense>
  );
}
