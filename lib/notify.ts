/**
 * Best-effort notifications. A failure here is logged but never loses a lead: the database row is the record.
 *   ENQUIRY_WEBHOOK_URL  forward every lead as JSON (Zapier/Make, CRM, Slack workflow)
 *   RESEND_API_KEY + MAIL_FROM  send emails (newsletter confirmation, team alerts to NOTIFY_EMAIL, comma-separated for several recipients)
 */
export async function forwardToWebhook(payload: Record<string, unknown>) {
  const hook = process.env.ENQUIRY_WEBHOOK_URL;
  if (!hook) return false;
  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, receivedAt: new Date().toISOString(), source: "propstep-website" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
    return true;
  } catch (err) {
    console.error("[notify] webhook failed:", err);
    return false;
  }
}

/**
 * Send a lead to the CRM's intake endpoint (CRM_URL + INTAKE_KEY; does nothing when either is unset).
 * Server to server, so the CRM never has to allow browser origins. `project` must match a project name in the CRM exactly.
 */
export async function forwardToCrm(lead: { name: string; phone: string; email?: string; message?: string; project?: string }) {
  const base = process.env.CRM_URL;
  const key = process.env.INTAKE_KEY;
  if (!base || !key) return false;
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/api/intake`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({ ...lead, website_url: "", source: "Website" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CRM responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return true;
  } catch (err) {
    console.error("[notify] CRM failed:", err);
    return false;
  }
}

export const mailEnabled = () => !!process.env.RESEND_API_KEY && !!process.env.MAIL_FROM;

export async function sendMail(to: string | string[], subject: string, html: string) {
  if (!mailEnabled()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}`);
    return true;
  } catch (err) {
    console.error("[notify] mail failed:", err);
    return false;
  }
}

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Alert the team about a new lead (email, if configured) */
export async function alertTeam(title: string, fields: Record<string, string | undefined>) {
  // NOTIFY_EMAIL may hold several addresses, comma-separated
  const to = (process.env.NOTIFY_EMAIL ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!to.length) return;
  const rows = Object.entries(fields)
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0"><b>${escapeHtml(k)}</b></td><td>${escapeHtml(v!)}</td></tr>`)
    .join("");
  await sendMail(to, title, `<table>${rows}</table>`);
}
