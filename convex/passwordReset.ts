import Resend from "@auth/core/providers/resend";

import { passwordResetEmail } from "./lib/emailTemplates";
import { sendResendEmail } from "./lib/resend";

const CODE_LENGTH = 8;

/** Achtstelliger Zahlencode für „Passwort vergessen“ (Muster aus der Convex-Auth-Doku). */
export const ResendOTPPasswordReset = Resend({
  id: "resend-otp-password-reset",
  apiKey: process.env.RESEND_API_KEY,
  maxAge: 15 * 60,
  async generateVerificationToken() {
    const values = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
    return Array.from(values, (value) => String(value % 10)).join("");
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await sendResendEmail({ to: [email], ...passwordResetEmail(token) });
  },
});
