/**
 * Outbound Email Provider Adapter.
 * Strictly disabled until valid provider credentials are configured.
 * Never pretends that an email has been sent when unconfigured.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: string;
  status: "sent" | "disabled" | "failed";
  error?: string;
}

export function getEmailProviderStatus(): { configured: boolean; provider: string } {
  const provider = (process.env.EMAIL_PROVIDER || "disabled").trim().toLowerCase();
  if (provider === "resend" && process.env.RESEND_API_KEY && process.env.EMAIL_FROM_ADDRESS) {
    return { configured: true, provider: "resend" };
  }
  return { configured: false, provider: "disabled" };
}

export async function sendEmail(message: EmailMessage): Promise<EmailSendResult> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    return {
      sent: false,
      provider: "disabled",
      status: "disabled",
      error: "Email provider is not configured. In-app notification remains available.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM_ADDRESS,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return {
        sent: false,
        provider: "resend",
        status: "failed",
        error: `Email provider returned HTTP ${res.status}.`,
      };
    }

    return { sent: true, provider: "resend", status: "sent" };
  } catch {
    return {
      sent: false,
      provider: "resend",
      status: "failed",
      error: "Unable to reach email provider.",
    };
  }
}
