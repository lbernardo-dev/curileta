import { SITE_URL } from '@/lib/site-identity';
import { CAMPAIGN_KIND_LABELS, type NewsletterCampaignKind } from './types';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[char];
  });
}

function formatParagraphs(body: string): string {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#20352c;">${escapeHtml(block).replaceAll('\n', '<br />')}</p>`)
    .join('');
}

function safeHttps(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function buildConfirmationEmail(input: {
  locale: 'es' | 'en';
  confirmUrl: string;
  unsubscribeUrl: string;
}) {
  const isEn = input.locale === 'en';
  const subject = isEn
    ? 'Confirm your Curileta stories subscription'
    : 'Confirma tu suscripción a las historias de Curileta';
  const title = isEn ? 'One quick step to join' : 'Un último paso para confirmar';
  const body = isEn
    ? 'An adult requested to receive occasional stories, letters and postcards from Curileta and friends. Please confirm below to activate your email. If you did not request this, simply ignore this message.'
    : 'Una persona adulta solicitó recibir historias, cartas y postales de Curileta y sus amigos. Confirma abajo para activar el envío. Si no hiciste esta solicitud, simplemente ignora este correo.';
  const buttonLabel = isEn ? 'Confirm subscription' : 'Confirmar suscripción';
  const footer = isEn
    ? 'Intended exclusively for adults, parents, guardians and educators. No tracking pixels are used.'
    : 'Dirigido exclusivamente a personas adultas, familias y docentes. No usamos píxeles de seguimiento.';

  const html = `<!doctype html>
<html lang="${input.locale}">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px 12px;background:#f7f8f3;font-family:Poppins,Manrope,system-ui,-apple-system,sans-serif;color:#20352c;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e7dd;border-radius:20px;overflow:hidden;">
    <tr><td style="background:#1c493b;padding:24px 28px;color:#ffffff;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;">Las Aventuras de Curileta</p>
      <h1 style="margin:8px 0 0;font-size:24px;line-height:1.25;">${escapeHtml(title)}</h1>
    </td></tr>
    <tr><td style="padding:28px;">
      <p style="margin:0 0 22px;font-size:16px;line-height:1.65;color:#20352c;">${escapeHtml(body)}</p>
      <p style="margin:0 0 24px;">
        <a href="${escapeHtml(input.confirmUrl)}" style="display:inline-block;background:#1c493b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 24px;border-radius:999px;">${escapeHtml(buttonLabel)}</a>
      </p>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#5c6b61;">${escapeHtml(footer)}</p>
      <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#5c6b61;">
        <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Cancel / unsubscribe' : 'Cancelar / darse de baja'}</a>
        · <a href="${SITE_URL}/${input.locale}/privacidad" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Privacy' : 'Privacidad'}</a>
      </p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `${title}\n\n${body}\n\n${buttonLabel}: ${input.confirmUrl}\n\n${footer}\n${isEn ? 'Unsubscribe' : 'Baja'}: ${input.unsubscribeUrl}`;
  return { subject, html, text };
}

export function buildCampaignEmail(input: {
  locale: 'es' | 'en';
  kind: NewsletterCampaignKind;
  subject: string;
  preheader?: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  imageUrl?: string;
  footerNote: string;
  unsubscribeUrl: string;
}) {
  const isEn = input.locale === 'en';
  const badge = CAMPAIGN_KIND_LABELS[input.kind][input.locale];
  const safeImage = safeHttps(input.imageUrl);
  const safeCtaUrl = safeHttps(input.ctaUrl);
  const preheader = input.preheader ? escapeHtml(input.preheader) : '';

  const html = `<!doctype html>
<html lang="${input.locale}">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px 12px;background:#f7f8f3;font-family:Poppins,Manrope,system-ui,-apple-system,sans-serif;color:#20352c;">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>` : ''}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e7dd;border-radius:20px;overflow:hidden;">
    <tr><td style="background:#1c493b;padding:24px 28px;color:#ffffff;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;">${escapeHtml(badge)} · Curileta</p>
      <h1 style="margin:8px 0 0;font-size:26px;line-height:1.25;">${escapeHtml(input.title)}</h1>
    </td></tr>
    ${safeImage ? `<tr><td style="padding:0;"><img src="${escapeHtml(safeImage)}" alt="${escapeHtml(input.title)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;" /></td></tr>` : ''}
    <tr><td style="padding:28px;">
      ${formatParagraphs(input.body)}
      ${safeCtaUrl && input.ctaLabel ? `<p style="margin:24px 0 8px;"><a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;background:#1c493b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:12px 24px;border-radius:999px;">${escapeHtml(input.ctaLabel)}</a></p>` : ''}
    </td></tr>
    <tr><td style="background:#f1f3eb;padding:20px 28px;border-top:1px solid #e2e7dd;font-size:12px;line-height:1.6;color:#4f5f54;">
      <p style="margin:0 0 8px;">${escapeHtml(input.footerNote)}</p>
      <p style="margin:0;">
        <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#1c493b;font-weight:700;text-decoration:underline;">${isEn ? 'Unsubscribe in one click' : 'Darse de baja en un clic'}</a>
        · <a href="${SITE_URL}/${input.locale}/privacidad" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Privacy policy' : 'Política de privacidad'}</a>
        · <a href="${SITE_URL}/${input.locale}" style="color:#1c493b;text-decoration:underline;">curileta.com</a>
      </p>
      <p style="margin:8px 0 0;color:#647268;">${isEn ? 'Las Aventuras de Curileta · Valencia, Spain · For adults, parents and educators only. No tracking pixels.' : 'Las Aventuras de Curileta · Valencia, España · Solo para personas adultas, familias y docentes. Sin píxeles de seguimiento.'}</p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `${badge}\n${input.title}\n\n${input.body}\n${safeCtaUrl && input.ctaLabel ? `\n${input.ctaLabel}: ${safeCtaUrl}\n` : ''}\n---\n${input.footerNote}\n${isEn ? 'Unsubscribe' : 'Darse de baja'}: ${input.unsubscribeUrl}\n${SITE_URL}/${input.locale}/privacidad`;
  return { subject: input.subject, html, text };
}
