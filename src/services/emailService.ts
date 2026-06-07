import { Resend } from 'resend';
import { logWithContext } from '../utils/logger';

let resendClient: Resend | null = null;

function getResendClient(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY not configured');
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export interface ReminderEmailPayload {
  to: string;
  task: string;
  assignee: string;
  dueDate: string;
}

export async function sendReminderEmail(
  payload: ReminderEmailPayload,
  traceId?: string
): Promise<{ id: string }> {
  const from = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
  const body = `Reminder: ${payload.task} | Assigned To: ${payload.assignee} | Due Date: ${payload.dueDate}`;

  const resend = getResendClient();
  const result = await resend.emails.send({
    from,
    to: payload.to,
    subject: `Action Item Reminder: ${payload.task}`,
    text: body,
  });

  if (result.error) {
    logWithContext('error', 'Failed to send reminder email', {
      traceId,
      errorDetails: result.error,
    });
    throw new Error(`Email send failed: ${result.error.message}`);
  }

  logWithContext('info', 'Reminder email sent', { traceId });
  return { id: result.data?.id || 'unknown' };
}
