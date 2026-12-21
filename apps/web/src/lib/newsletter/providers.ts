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
  failoverFrom?: NewsletterResolvedProvider;
  attemptedProviders?: NewsletterResolvedProvider[];
}

export interface SendEmailOptions {
  preferredOverride?: NewsletterResolvedProvider | null;
}

interface ProviderAttemptResult {
  ok: boolean;
  provider: NewsletterResolvedProvider;
  id?: string;
  status?: number;
  error?: string;
  retryableFailover: boolean;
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

export function resolveProviderOrder(
  mode: NewsletterProviderMode,
  preferredOverride?: NewsletterResolvedProvider | null,
): NewsletterResolvedProvider[] {
  const { resendReady, brevoReady, envPreferred } = getNewsletterProviderAvailability();
  const ready = { resend: resendReady, brevo: brevoReady };

  if (mode === 'resend') return resendReady ? ['resend'] : [];
  if (mode === 'brevo') return brevoReady ? ['brevo'] : [];

  const first: NewsletterResolvedProvider =
    preferredOverride && ready[preferredOverride]
      ? preferredOverride
      : envPreferred && ready[envPreferred]
        ? envPreferred
        : resendReady
          ? 'resend'
          : 'brevo';
  const second: NewsletterResolvedProvider = first === 'resend' ? 'brevo' : 'resend';

  const order: NewsletterResolvedProvider[] = [];
  if (ready[first]) order.push(first);
  if (ready[second]) order.push(second);
  return order;
}

export function resolveActiveProvider(mode: NewsletterProviderMode): NewsletterResolvedProvider | null {
  return resolveProviderOrder(mode)[0] ?? null;
}

const FAILOVER_KEYWORDS = [
  'quota',
  'rate_limit',
  'rate limit',
  'daily',
  'monthly',
  'limit exceeded',
  'credit',
  'exceeded',
  'insufficient',
  'not_enough_credits',
  'too many requests',
  'suspended',
];

function isFailoverWorthyHttpError(status: number, bodyText: string): boolean {
  if (status === 429 || status === 402 || status >= 500) return true;
  if (status === 403 || status === 401) {
    const lower = bodyText.toLowerCase();
    return status === 401 || FAILOVER_KEYWORDS.some((kw) => lower.includes(kw));
  }
  const lower = bodyText.toLowerCase();
  return FAILOVER_KEYWORDS.some((kw) => lower.includes(kw));
}

function parseFromHeader(rawFrom: string, fallbackName: string): { email: string; name: string } {
  const trimmed = rawFrom.trim();
  const match = trimmed.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].replace(/^["']|["']$/g, '').trim() || fallbackName, email: match[2].trim() };
  }
  return { name: fallbackName, email: trimmed };
}

async function sendViaResend(
  message: OutboundEmailMessage,
  headers: Record<string, string>,
): Promise<ProviderAttemptResult> {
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
      return {
        ok: false,
        provider: 'resend',
        status: response.status,
        error: `Resend HTTP ${response.status}: ${body.slice(0, 180)}`,
        retryableFailover: isFailoverWorthyHttpError(response.status, body),
      };
    }
    const result = (await response.json().catch(() => ({}))) as { id?: string };
    return { ok: true, provider: 'resend', id: result.id, retryableFailover: false };
  } catch (cause) {
    return {
      ok: false,
      provider: 'resend',
      error: cause instanceof Error ? cause.message : 'Error de red con Resend.',
      retryableFailover: true,
    };
  }
}

async function sendViaBrevo(
  message: OutboundEmailMessage,
  headers: Record<string, string>,
): Promise<ProviderAttemptResult> {
  // Brevo v3 transactional SMTP API (note: Brevo does not expose an API flag to strip
  // open/click tracking; keep "Anonymous email tracking" enabled in Brevo dashboard).
  const apiKey = process.env.BREVO_API_KEY!.trim();
  const rawSender = (process.env.BREVO_SENDER_EMAIL || process.env.CONTACT_FROM_EMAIL || '').trim();
  const parsedSender = parseFromHeader(
    rawSender,
    process.env.BREVO_SENDER_NAME?.trim() || message.senderName || 'Las Aventuras de Curileta',
  );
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
      return {
        ok: false,
        provider: 'brevo',
        status: response.status,
        error: `Brevo HTTP ${response.status}: ${body.slice(0, 180)}`,
        retryableFailover: isFailoverWorthyHttpError(response.status, body),
      };
    }
    const result = (await response.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true, provider: 'brevo', id: result.messageId, retryableFailover: false };
  } catch (cause) {
    return {
      ok: false,
      provider: 'brevo',
      error: cause instanceof Error ? cause.message : 'Error de red con Brevo.',
      retryableFailover: true,
    };
  }
}

export async function sendNewsletterEmail(
  message: OutboundEmailMessage,
  mode: NewsletterProviderMode = 'auto',
  options?: SendEmailOptions,
): Promise<SendEmailResult> {
  const order = resolveProviderOrder(mode, options?.preferredOverride);
  if (order.length === 0) {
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

  const attemptedProviders: NewsletterResolvedProvider[] = [];
  let lastAttempt: ProviderAttemptResult | null = null;

  for (let index = 0; index < order.length; index += 1) {
    const provider = order[index];
    attemptedProviders.push(provider);
    const attempt = provider === 'resend'
      ? await sendViaResend(message, headers)
      : await sendViaBrevo(message, headers);

    if (attempt.ok) {
      return {
        ok: true,
        provider: attempt.provider,
        id: attempt.id,
        attemptedProviders,
        ...(index > 0 ? { failoverFrom: order[0] } : {}),
      };
    }

    lastAttempt = attempt;
    if (!attempt.retryableFailover) break;
  }

  return {
    ok: false,
    provider: lastAttempt?.provider ?? null,
    error: lastAttempt?.error || 'Error enviando correo.',
    attemptedProviders,
  };
}
