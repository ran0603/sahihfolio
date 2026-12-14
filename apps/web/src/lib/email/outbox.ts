import "server-only";

export type OutboxEmail = {
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
};

/**
 * Development and test transport for transactional email.
 *
 * When `EMAIL_OUTBOX_DIR` is set (never in production), emails are written to
 * that folder as JSON instead of being sent through Resend. The e2e suite
 * reads them to follow real links (result link, unsubscribe link, admin
 * magic link) without a mail provider.
 *
 * Returns true when the email was captured, so the caller skips sending.
 */
export async function writeToOutbox(email: OutboxEmail): Promise<boolean> {
  const dir = process.env.EMAIL_OUTBOX_DIR;

  if (!dir || process.env.NODE_ENV === "production") return false;

  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");

  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, `${Date.now()}-${crypto.randomUUID()}.json`),
    JSON.stringify({ ...email, sentAt: new Date().toISOString() }, null, 2),
  );

  return true;
}
