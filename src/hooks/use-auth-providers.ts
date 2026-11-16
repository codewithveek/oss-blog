"use client";
import { useQuery } from "@tanstack/react-query";
import { getProviders } from "next-auth/react";

/** Which sign-in methods are configured, so unconfigured ones stay hidden. */
export function useAuthProviders() {
  const { data, isPending } = useQuery({
    queryKey: ["auth-providers"],
    queryFn: () => getProviders(),
    staleTime: Infinity,
  });
  return { google: !!data?.google, isPending };
}
