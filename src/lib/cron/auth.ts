import { timingSafeEqual } from "node:crypto";

/**
 * Scheduled jobs are called with `Authorization: Bearer <CRON_SECRET>`.
 * Vercel Cron sends that header on its own; any other scheduler
 * (cron-job.org, GitHub Actions, a server crontab) can send it too.
 * Without a configured secret every call is refused.
 */
export function isAuthorizedCronRequest(
  authorization: string | null,
  secret: string | undefined = process.env.CRON_SECRET
) {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(authorization);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
