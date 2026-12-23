// Sends email through Resend (https://resend.com). Needs RESEND_API_KEY and MAIL_FROM in backend/.env.
// Without a key, the link is printed in the server log during development only.
const RESEND_URL = "https://api.resend.com/emails";

export async function sendVerificationEmail({ to, name, link }) {
  const subject = "Confirm your Sangbe Tech email";
  const text = [
    `Hello ${name},`,
    "",
    "Thank you for creating a Sangbe Tech account. Confirm your email address by opening this link:",
    link,
    "",
    "The link works for 24 hours. If you did not create an account, you can ignore this email.",
    "",
    "Sangbe Tech, Abeka Fadama Junction, Accra",
  ].join("\n");

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email not configured] Verification link for ${to}: ${link}`);
    } else {
      console.error(`[email not configured] Set RESEND_API_KEY to send confirmation emails.`);
    }
    return { sent: false };
  }

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Sangbe Tech <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend rejected the email (${res.status}): ${detail.slice(0, 300)}`);
  }
  return { sent: true };
}

export async function sendPasswordResetEmail({ to, name, link }) {
  const subject = "Reset your Sangbe Tech password";
  const text = [
    `Hello ${name},`,
    "",
    "Someone asked to reset the password on your Sangbe Tech account. Open this link to choose a new password:",
    link,
    "",
    "The link works for 1 hour. If you did not ask for this, you can ignore this email — your password stays the same.",
    "",
    "Sangbe Tech, Abeka Fadama Junction, Accra",
  ].join("\n");

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[email not configured] Password reset link for ${to}: ${link}`);
    }
    return { sent: false };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Sangbe Tech <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend rejected the email (${res.status}): ${detail.slice(0, 300)}`);
  }
  return { sent: true };
}
