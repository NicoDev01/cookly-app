/** Prüfung der Eingaben aus „Mein Account“ und „Feedback und Hilfe“ (components/profile). */
const NAME_MAX = 40;
const EMAIL_MAX = 254;
const MESSAGE_MAX = 4_000;

/** Leerraum zusammengefasst; `null`, wenn leer oder zu lang. */
export function cleanUserName(name: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  return clean && clean.length <= NAME_MAX ? clean : null;
}

/** `null`, wenn die Nachricht leer oder zu lang ist oder man auf die Adresse nicht antworten könnte. */
export function cleanFeedback(input: { message: string; email: string; client: string }) {
  const message = input.message.trim();
  const email = input.email.trim();
  if (!message || message.length > MESSAGE_MAX) return null;
  if (email.length > EMAIL_MAX || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return null;
  return { message, email, client: input.client.trim().slice(0, 60) };
}
