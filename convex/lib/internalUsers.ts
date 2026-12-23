/** Interne und Test-Konten: gemeinsame Regel für Digest, Admin-Dashboard und `npm run report:users`. */

/** Kommaliste aus COOKLY_INTERNAL_EMAILS; Einträge wie "@domain" gelten für die ganze Domain. */
export const parseInternalEmails = (value: string | undefined): string[] =>
  (value ?? "").split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);

/** Konten ohne E-Mail sind Testkonten. */
export function isInternalUser(user: { email?: string }, internalEmails: string[]): boolean {
  if (!user.email) return true;
  const email = user.email.toLowerCase();
  return internalEmails.some((entry) => (entry.startsWith("@") ? email.endsWith(entry) : email === entry));
}
