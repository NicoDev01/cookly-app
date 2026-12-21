/** Versand über die Resend-API (Domain cookly-app.com, Antworten landen per ImprovMX in Gmail). */
export const COOKLY_FROM = "Cookly <hallo@cookly-app.com>";
export const COOKLY_REPLY_TO = "hallo@cookly-app.com";

export type ResendMail = {
  to: string[];
  subject: string;
  html: string;
  text: string;
  from?: string;
  replyTo?: string;
  /** Resend verwirft für 24 h jede weitere Mail mit demselben Schlüssel (Schutz bei Wiederholung). */
  idempotencyKey?: string;
};

export async function sendResendEmail(mail: ResendMail) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      ...(mail.idempotencyKey ? { "idempotency-key": mail.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: mail.from ?? COOKLY_FROM,
      to: mail.to,
      reply_to: mail.replyTo ?? COOKLY_REPLY_TO,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return (await response.json().catch(() => ({}))) as { id?: string };
}
