import type { NewsletterProviderMode, NewsletterResolvedProvider } from './types';

export interface OutboundEmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  senderName?: string;
  replyTo?: string;
  unsubscribeUrl?: string;
}

export interface SendEmailResult {
  ok: boolean;
  provider: NewsletterResolvedProvider | null;
  id?: string;
  error?: string;
}

export function getNewsletterProviderAvailability() {
  const resendReady = Boolean(process.env.RESEND_API_KEY?.trim() && process.env.CONTACT_FROM_EMAIL?.trim());
  const brevoReady = Boolean(
    process.env.BREVO_API_KEY?.trim()
    && (process.env.BREVO_SENDER_EMAIL?.trim() || process.env.CONTACT_FROM_EMAIL?.trim()),
  );
  const envPreferredRaw = (process.env.NEWSLETTER_PROVIDER || '').trim().toLowerCase();
  const envPreferred: NewsletterResolvedProvider | null =
    envPreferredRaw === 'brevo' ? 'brevo' : envPreferredRaw === 'resend' ? 'resend' : null;
  return { resendReady, brevoReady, envPreferred };
}

export function resolveActiveProvider(mode: NewsletterProviderMode): NewsletterResolvedProvider | null {
  const { resendReady, brevoReady, envPreferred } = getNewsletterProviderAvailability();
  if (mode === 'resend') return resendReady ? 'resend' : null;
  if (mode === 'brevo') return brevoReady ? 'brevo' : null;
  if (envPreferred === 'brevo' && brevoReady) return 'brevo';
  if (envPreferred === 'resend' && resendReady) return 'resend';
  if (resendReady) return 'resend';
  if (brevoReady) return 'brevo';
  return null;
}

function parseFromHeader(rawFrom: string, fallbackName: string): { email: string; name: string } {
  const trimmed = rawFrom.trim();
  const match = trimmed.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].replace(/^["']|["']$/g, '').trim() || fallbackName, email: match[2].trim() };
  }
  return { name: fallbackName, email: trimmed };
}

export async function sendNewsletterEmail(
  message: OutboundEmailMessage,
  mode: NewsletterProviderMode = 'auto',
): Promise<SendEmailResult> {
  const provider = resolveActiveProvider(mode);
  if (!provider) {
    return {
      ok: false,
      provider: null,
      error: 'Ningún proveedor de correo (Resend o Brevo) está configurado con sus claves en el entorno.',
    };
  }

  const headers: Record<string, string> = {};
  if (message.unsubscribeUrl) {
    headers['List-Unsubscribe'] = `<${message.unsubscribeUrl}>`;
    headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY!.trim();
    const rawFrom = process.env.CONTACT_FROM_EMAIL!.trim();
    const parsedFrom = parseFromHeader(rawFrom, message.senderName || 'Las Aventuras de Curileta');
    const fromHeader = `${parsedFrom.name} <${parsedFrom.email}>`;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromHeader,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
          ...(message.replyTo ? { reply_to: message.replyTo } : {}),
          ...(Object.keys(headers).length ? { headers } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        return { ok: false, provider, error: `Resend HTTP ${response.status}: ${body.slice(0, 180)}` };
      }
      const result = (await response.json().catch(() => ({}))) as { id?: string };
      return { ok: true, provider, id: result.id };
    } catch (cause) {
      return { ok: false, provider, error: cause instanceof Error ? cause.message : 'Error de red con Resend.' };
    }
  }

  // Brevo v3 transactional SMTP API (zero tracking pixels enabled)
  const apiKey = process.env.BREVO_API_KEY!.trim();
  const rawSender = (process.env.BREVO_SENDER_EMAIL || process.env.CONTACT_FROM_EMAIL || '').trim();
  const parsedSender = parseFromHeader(rawSender, process.env.BREVO_SENDER_NAME?.trim() || message.senderName || 'Las Aventuras de Curileta');
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: parsedSender.name, email: parsedSender.email },
        to: [{ email: message.to }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
        ...(message.replyTo ? { replyTo: { email: message.replyTo } } : {}),
        ...(Object.keys(headers).length ? { headers } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      return { ok: false, provider, error: `Brevo HTTP ${response.status}: ${body.slice(0, 180)}` };
    }
    const result = (await response.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true, provider, id: result.messageId };
  } catch (cause) {
    return { ok: false, provider, error: cause instanceof Error ? cause.message : 'Error de red con Brevo.' };
  }
}
