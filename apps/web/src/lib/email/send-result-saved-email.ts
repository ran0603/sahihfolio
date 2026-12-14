import { Resend } from "resend";
import { resultSavedEmail } from "./result-saved-email";
import { writeToOutbox } from "./outbox";

type ResultSavedEmailInput = {
  to: string;
  resultPublicId: string;
  unsubscribeToken: string;
};

export async function sendResultSavedEmail({
  to,
  resultPublicId,
  unsubscribeToken,
}: ResultSavedEmailInput) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resultUrl = `${appUrl}/results/${resultPublicId}`;
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${unsubscribeToken}`;

  const { subject, html, text } = resultSavedEmail({
    resultUrl,
    unsubscribeUrl,
  });

  const from = process.env.EMAIL_FROM!;

  if (await writeToOutbox({ to, from, subject, html, text })) {
    return { id: "email-outbox" };
  }

  if (process.env.NODE_ENV === "test" || !process.env.RESEND_API_KEY) {
    return { id: "email-skipped" };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    text,
  });

  if (error) throw error;

  return { success: true };
}
