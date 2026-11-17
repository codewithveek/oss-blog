import "server-only";
import type { PostInsert } from "@/src/types";
import { getSession } from "./next-auth";

type Status = NonNullable<PostInsert["status"]> | "all";
const STATUSES: Status[] = ["draft", "published", "deleted", "all"];

/**
 * Which posts a list request may see. Only dashboard users can ask for
 * other statuses or the dashboard view (which includes private posts);
 * everyone else always gets published, public posts.
 */
export async function getPostListAccess(searchParams: URLSearchParams) {
  const session = await getSession();
  const isStaff = session?.user?.permissions?.includes("dashboard:access") === true;
  if (!isStaff) return { access: "public" as const, status: "published" as Status };

  const requested = searchParams.get("status") as Status | null;
  return {
    access: searchParams.get("access") === "dashboard" ? ("dashboard" as const) : ("public" as const),
    status: requested && STATUSES.includes(requested) ? requested : ("published" as Status),
  };
}

/** Page and page size from the query string, within sane bounds. */
export function getPaging(searchParams: URLSearchParams, defaultLimit = 20) {
  return {
    page: Math.max(Number(searchParams.get("page")) || 1, 1),
    limit: Math.min(Math.max(Number(searchParams.get("limit")) || defaultLimit, 1), 100),
  };
}
