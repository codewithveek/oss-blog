"use client";
import type { TPermissions } from "@/src/types";
import { useAuth } from "./useAuth";

/**
 * Permission checks for the signed-in user, from their session. Only for
 * showing or hiding UI: the API enforces permissions independently.
 */
export function useCan() {
  const { user } = useAuth();
  const permissions = (user?.permissions ?? []) as TPermissions[];
  return {
    userId: user?.id,
    can: (permission: TPermissions) => permissions.includes(permission),
  };
}
