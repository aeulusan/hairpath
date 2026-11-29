// Outbound email via Resend's REST API (no SDK needed). Without a
// RESEND_API_KEY the system degrades gracefully: sends are skipped and the
// caller falls back to manual handling — the app never breaks on email.

export interface SendResult {
  sent: boolean;
  skipped?: "no_api_key" | "error";
  error?: string;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, skipped: "no_api_key" };
  const from = process.env.EMAIL_FROM || "HairPath <intro@hairpath.io>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        reply_to: params.replyTo,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("email send failed:", res.status, body.slice(0, 200));
      return { sent: false, skipped: "error", error: `HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("email send failed:", message);
    return { sent: false, skipped: "error", error: message };
  }
}
