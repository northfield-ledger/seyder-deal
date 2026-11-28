/** Envoi d'e-mail via Resend. Sans RESEND_API_KEY, ne fait rien. */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || !to) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text, reply_to: replyTo }),
    });
  } catch (e) {
    console.error('mail error', e);
  }
}
