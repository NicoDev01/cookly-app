import { FREE_LIMITS } from "../constants";

/**
 * Nutzer-Mails von Cookly. Hell, eine Spalte, Inline-CSS und Tabellen, weil Gmail <style>
 * entfernt und Outlook kein Flexbox kann. Texte nur hier ändern.
 */

export type LimitFeature = "link_imports" | "photo_scans";
export type EmailContent = { subject: string; html: string; text: string };

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]!));

/** Vorname für die Anrede; leer, wenn nur ein Platzhalter oder der Mail-Präfix bekannt ist. */
export function greetingName(name: string | undefined, email: string | undefined) {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  if (!first || first === "User" || first.length > 30) return "";
  if (email && first.toLowerCase() === email.split("@")[0]?.toLowerCase()) return "";
  return first;
}

function layout(paragraphs: string[], footer: string) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#2b2b2b">${p}</p>`).join("");
  return `<!doctype html><html lang="de"><body style="margin:0;padding:0;background:#f4f5f2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f2;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<tr><td style="font-size:22px;font-weight:700;color:#3d6b52;padding-bottom:20px">Cookly</td></tr>
<tr><td>${body}</td></tr>
<tr><td style="padding-top:12px;border-top:1px solid #ecece7;font-size:12px;line-height:1.5;color:#8a8a84">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const SERVICE_FOOTER = "Du bekommst diese Mail, weil du ein Cookly-Konto hast. Fragen? Antworte einfach auf diese Mail.";

export function welcomeEmail(name: string): EmailContent {
  const hello = name ? `Hallo ${escapeHtml(name)},` : "Hallo,";
  const textHello = name ? `Hallo ${name},` : "Hallo,";
  const lines = [
    "schön, dass du da bist! Mit Cookly sammelst du Rezepte aus Instagram, TikTok, Facebook, Websites und Fotos an einem Ort.",
    "So geht's am schnellsten: Bei einem Rezept-Video auf „Teilen“ tippen und Cookly wählen. Zutaten und Schritte landen automatisch in deinem Kochbuch.",
    `Kostenlos hast du ${FREE_LIMITS.LINK_IMPORTS} Imports aus Social Media und Web und ${FREE_LIMITS.PHOTO_SCANS} Foto-Scans.`,
    "Wenn etwas nicht klappt oder du eine Idee hast: Antworte einfach auf diese Mail, sie kommt direkt bei mir an.",
  ];
  return {
    subject: "Willkommen bei Cookly",
    html: layout([hello, ...lines.map(escapeHtml), "Viel Spaß beim Kochen<br>Nico von Cookly"], SERVICE_FOOTER),
    text: [textHello, "", ...lines.flatMap((line) => [line, ""]), "Viel Spaß beim Kochen", "Nico von Cookly", "", SERVICE_FOOTER].join("\n"),
  };
}

export function limitReachedEmail(name: string, feature: LimitFeature, limit: number): EmailContent {
  const what = feature === "link_imports" ? "Imports aus Social Media und Web" : "Foto-Scans";
  const hello = name ? `Hallo ${name},` : "Hallo,";
  const lines = [
    `du hast alle ${limit} kostenlosen ${what} genutzt. Deine gespeicherten Rezepte bleiben natürlich alle erhalten.`,
    "Mit Cookly Pro importierst du ohne Limit. Du findest Pro in der App unter Profil.",
    "Erzähl mir gern, wie du Cookly nutzt und was dir fehlt: Antworte einfach auf diese Mail.",
  ];
  return {
    subject: `Du hast alle ${limit} kostenlosen ${what} genutzt`,
    html: layout([escapeHtml(hello), ...lines.map(escapeHtml), "Danke, dass du Cookly so viel nutzt!<br>Nico von Cookly"], SERVICE_FOOTER),
    text: [hello, "", ...lines.flatMap((line) => [line, ""]), "Danke, dass du Cookly so viel nutzt!", "Nico von Cookly", "", SERVICE_FOOTER].join("\n"),
  };
}

export function passwordResetEmail(code: string): EmailContent {
  const footer = "Du hast keinen neuen Code angefordert? Dann ignoriere diese Mail, dein Passwort bleibt unverändert.";
  return {
    subject: `Dein Cookly-Code: ${code}`,
    html: layout([
      "Hallo,",
      "mit diesem Code setzt du dein Cookly-Passwort zurück:",
      `<span style="display:inline-block;font-size:28px;font-weight:700;letter-spacing:6px;color:#2b2b2b;background:#f4f5f2;border-radius:10px;padding:10px 16px">${escapeHtml(code)}</span>`,
      "Gib ihn in der App ein. Der Code ist 15 Minuten gültig.",
    ], footer),
    text: ["Hallo,", "", "mit diesem Code setzt du dein Cookly-Passwort zurück:", "", code, "", "Gib ihn in der App ein. Der Code ist 15 Minuten gültig.", "", footer].join("\n"),
  };
}
