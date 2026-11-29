import { createHmac } from "node:crypto";
import { query } from "./data";

// Abuse control for the assessment funnel: each accepted submission triggers
// a paid vision call, so both per-IP and global ceilings are enforced in the
// shared database (works across serverless instances).
//
// Privacy: raw IPs are never stored. Each event keeps only an HMAC of the IP
// (keyed off ADMIN_TOKEN), which supports counting without identifying.

const PER_IP_PER_HOUR = 3;
const PER_IP_PER_DAY = 8;
// Global cost ceiling: at ~$0.02/assessment this caps AI spend near $1.50/day.
const GLOBAL_PER_DAY = Number(process.env.ASSESSMENT_DAILY_CAP || 75);

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function ipBucket(ip: string): string {
  const key = process.env.ADMIN_TOKEN || "dev-rate-salt";
  return createHmac("sha256", key).update(ip).digest("hex").slice(0, 32);
}

/** Client IP on Vercel/proxies: first hop of x-forwarded-for. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}

export type RateDecision =
  | { allowed: true }
  | { allowed: false; reason: "ip_hourly" | "ip_daily" | "global_daily" };

/**
 * Checks limits and, when allowed, records the event in the same call.
 * Fails open: a rate-limit infrastructure error must not take down the funnel.
 */
export async function admitAssessment(ip: string): Promise<RateDecision> {
  const now = Date.now();
  const bucket = ipBucket(ip);
  try {
    const [ipCounts] = await query<{ hourly: number; daily: number }>(
      `SELECT
         COUNT(*) FILTER (WHERE created_at > $1) AS hourly,
         COUNT(*) AS daily
       FROM rate_events WHERE bucket = $2 AND created_at > $3`,
      [now - HOUR, bucket, now - DAY],
    );
    if (Number(ipCounts?.hourly ?? 0) >= PER_IP_PER_HOUR) {
      return { allowed: false, reason: "ip_hourly" };
    }
    if (Number(ipCounts?.daily ?? 0) >= PER_IP_PER_DAY) {
      return { allowed: false, reason: "ip_daily" };
    }
    const [global] = await query<{ n: number }>(
      `SELECT COUNT(*) AS n FROM assessments WHERE created_at > $1`,
      [now - DAY],
    );
    if (Number(global?.n ?? 0) >= GLOBAL_PER_DAY) {
      return { allowed: false, reason: "global_daily" };
    }
    await query(`INSERT INTO rate_events (bucket, created_at) VALUES ($1, $2)`, [bucket, now]);
    // Opportunistic cleanup; cheap because of the created_at index.
    if (Math.random() < 0.05) {
      await query(`DELETE FROM rate_events WHERE created_at < $1`, [now - 2 * DAY]);
    }
    return { allowed: true };
  } catch (e) {
    console.error("rate-limit check failed (failing open):", e);
    return { allowed: true };
  }
}

export const RATE_MESSAGES: Record<Exclude<RateDecision, { allowed: true }>["reason"], string> = {
  ip_hourly: "Too many assessments from this connection — please try again in an hour.",
  ip_daily: "Daily assessment limit reached for this connection — please try again tomorrow.",
  global_daily:
    "We've hit today's assessment capacity. Please come back tomorrow — your spot isn't lost.",
};
