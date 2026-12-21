import { SITE_URL } from '@/lib/site-identity';
import { CAMPAIGN_KIND_LABELS, type NewsletterCampaignKind } from './types';

const HERO_BANNER_URL = `${SITE_URL}/images/hero/curileta-og-1200x630.jpg`;

const CHARACTER_PORTRAITS = {
  curileta: `${SITE_URL}/images/email/curileta.jpg`,
  pompon: `${SITE_URL}/images/email/pompon.jpg`,
  quetzal: `${SITE_URL}/images/email/quetzal.jpg`,
  zipiBot: `${SITE_URL}/images/email/zipi-bot.jpg`,
  bao: `${SITE_URL}/images/email/bao.jpg`,
  lulu: `${SITE_URL}/images/email/lulu.jpg`,
} as const;

const KIND_CHARACTER: Record<NewsletterCampaignKind, { src: string; name: string }> = {
  story: { src: CHARACTER_PORTRAITS.curileta, name: 'Curileta' },
  letter: { src: CHARACTER_PORTRAITS.pompon, name: 'Pompón' },
  postcard: { src: CHARACTER_PORTRAITS.quetzal, name: 'Quetzal' },
  update: { src: CHARACTER_PORTRAITS.zipiBot, name: 'Zipi-Bot' },
};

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
    .map((block) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.68;color:#20352c;">${escapeHtml(block).replaceAll('\n', '<br />')}</p>`)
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

function buildEmailShell(input: {
  locale: 'es' | 'en';
  preheader?: string;
  content: string;
}) {
  const preheader = input.preheader ? escapeHtml(input.preheader) : '';
  return `<!doctype html>
<html lang="${input.locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
</head>
<body style="margin:0;padding:24px 12px;background:#f3f5ed;font-family:Poppins,Manrope,system-ui,-apple-system,'Segoe UI',sans-serif;color:#20352c;">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}</div>` : ''}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dfe5d7;border-radius:24px;overflow:hidden;">
          ${input.content}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderCharacterCell(src: string, name: string, role: string) {
  return `<td width="33.33%" valign="top" align="center" style="padding:10px 6px 14px;">
    <img src="${escapeHtml(src)}" alt="${escapeHtml(name)}" width="74" height="74" style="display:block;width:74px;height:74px;border-radius:999px;border:3px solid #f0e8d2;object-fit:cover;" />
    <p style="margin:8px 0 2px;font-size:13px;font-weight:700;line-height:1.25;color:#1c493b;">${escapeHtml(name)}</p>
    <p style="margin:0;font-size:11px;line-height:1.35;color:#5c6b61;">${escapeHtml(role)}</p>
  </td>`;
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
  const preheader = isEn
    ? 'One quick click to receive Curileta stories, letters and postcards.'
    : 'Un solo clic para recibir las historias, cartas y postales de Curileta.';
  const title = isEn ? 'One quick step to join our journey' : 'Un último paso para unirte al viaje';
  const body = isEn
    ? 'An adult requested to receive occasional stories, letters from Pompón and travel postcards from Curileta and friends. Please confirm below to activate your email. If you did not request this, you can safely ignore this message.'
    : 'Una persona adulta solicitó recibir historias, cartas de Pompón y postales de viaje de Curileta y sus amigos. Confirma abajo para activar el envío. Si no hiciste esta solicitud, puedes ignorar este correo sin problema.';
  const buttonLabel = isEn ? 'Confirm subscription' : 'Confirmar suscripción';
  const footer = isEn
    ? 'Intended exclusively for adults, parents, guardians and educators (18+). No individual tracking or data selling.'
    : 'Dirigido exclusivamente a personas adultas, familias y docentes (18+). Sin rastreo individual ni venta de datos.';

  const html = buildEmailShell({
    locale: input.locale,
    preheader,
    content: `
      <tr>
        <td style="background:#1c493b;padding:24px 28px;color:#ffffff;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="64" valign="middle" style="padding-right:16px;">
                <img src="${CHARACTER_PORTRAITS.curileta}" alt="Curileta" width="58" height="58" style="display:block;width:58px;height:58px;border-radius:999px;border:2px solid #fcd34d;" />
              </td>
              <td valign="middle">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;">Las Aventuras de Curileta</p>
                <h1 style="margin:6px 0 0;font-size:22px;line-height:1.25;color:#ffffff;">${escapeHtml(title)}</h1>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <p style="margin:0 0 22px;font-size:16px;line-height:1.68;color:#20352c;">${escapeHtml(body)}</p>
          <p style="margin:0 0 24px;text-align:center;">
            <a href="${escapeHtml(input.confirmUrl)}" style="display:inline-block;background:#1c493b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 28px;border-radius:999px;">${escapeHtml(buttonLabel)}</a>
          </p>
          <p style="margin:0;padding:14px 16px;background:#f7f8f3;border:1px solid #e2e7dd;border-radius:14px;font-size:12px;line-height:1.6;color:#4f5f54;">${escapeHtml(footer)}</p>
          <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#5c6b61;text-align:center;">
            <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Cancel / unsubscribe' : 'Cancelar / darse de baja'}</a>
            · <a href="${SITE_URL}/${input.locale}/privacidad" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Privacy' : 'Privacidad'}</a>
          </p>
        </td>
      </tr>`,
  });

  const text = `${title}\n\n${body}\n\n${buttonLabel}: ${input.confirmUrl}\n\n${footer}\n${isEn ? 'Unsubscribe' : 'Baja'}: ${input.unsubscribeUrl}`;
  return { subject, html, text };
}

export function buildWelcomeEmail(input: {
  locale: 'es' | 'en';
  footerNote: string;
  unsubscribeUrl: string;
}) {
  const isEn = input.locale === 'en';
  const subject = isEn
    ? 'Welcome aboard! Curileta and friends are glad you joined'
    : '¡Bienvenidos a bordo! Curileta y sus amigos os saludan';
  const preheader = isEn
    ? 'Your family mailbox is ready for stories, letters from Pompón and travel postcards.'
    : 'Tu buzón familiar ya está listo para recibir historias, cartas de Pompón y postales de viaje.';
  const eyebrow = isEn ? 'Welcome letter · Curileta' : 'Carta de bienvenida · Curileta';
  const heading = isEn ? 'Your adventure begins here' : 'La aventura empieza aquí';
  const intro1 = isEn
    ? 'Hello from the map table. Curileta, Pompón and the whole crew are happy to have you with us.'
    : 'Hola desde la mesa de mapas. Curileta, Pompón y toda la pandilla se alegran mucho de teneros aquí.';
  const intro2 = isEn
    ? 'From time to time we will send a calm, ad free email designed to be read together as a family or in the classroom: short illustrated stories, letters from Pompón, world postcards and free printable activities.'
    : 'De vez en cuando recibiréis un correo tranquilo y sin anuncios, pensado para leer en familia o en el aula: historias breves ilustradas, cartas de Pompón, postales del mundo y actividades imprimibles gratis.';
  const crewTitle = isEn ? 'Meet who will write to you' : 'Quiénes os escribirán';
  const crew = isEn
    ? [
        { src: CHARACTER_PORTRAITS.curileta, name: 'Curileta', role: 'Stories & trails' },
        { src: CHARACTER_PORTRAITS.pompon, name: 'Pompón', role: 'Travel letters' },
        { src: CHARACTER_PORTRAITS.quetzal, name: 'Quetzal', role: 'World postcards' },
        { src: CHARACTER_PORTRAITS.zipiBot, name: 'Zipi-Bot', role: 'Words & ideas' },
        { src: CHARACTER_PORTRAITS.bao, name: 'Bao', role: 'Colors & calm' },
        { src: CHARACTER_PORTRAITS.lulu, name: 'Lulú', role: 'Memory & games' },
      ]
    : [
        { src: CHARACTER_PORTRAITS.curileta, name: 'Curileta', role: 'Historias y rutas' },
        { src: CHARACTER_PORTRAITS.pompon, name: 'Pompón', role: 'Cartas de viaje' },
        { src: CHARACTER_PORTRAITS.quetzal, name: 'Quetzal', role: 'Postales y atlas' },
        { src: CHARACTER_PORTRAITS.zipiBot, name: 'Zipi-Bot', role: 'Letras e inventos' },
        { src: CHARACTER_PORTRAITS.bao, name: 'Bao', role: 'Colores y calma' },
        { src: CHARACTER_PORTRAITS.lulu, name: 'Lulú', role: 'Memoria y amistad' },
      ];
  const perksTitle = isEn ? 'While our next letter arrives, you can explore:' : 'Mientras llega la próxima carta, ya podéis explorar:';
  const ctaLabel = isEn ? 'Play 12 free games' : 'Jugar a los 12 juegos gratis';
  const ctaUrl = `${SITE_URL}/${input.locale}/juegos`;

  const html = buildEmailShell({
    locale: input.locale,
    preheader,
    content: `
      <tr>
        <td style="background:#1c493b;padding:22px 28px 18px;color:#ffffff;text-align:center;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#fcd34d;">${escapeHtml(eyebrow)}</p>
          <h1 style="margin:8px 0 0;font-size:28px;line-height:1.2;color:#ffffff;">${escapeHtml(heading)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:0;background:#1c493b;">
          <img src="${HERO_BANNER_URL}" alt="${isEn ? 'Curileta looking at an illustrated world map at sunrise' : 'Curileta mirando un mapa del mundo ilustrado al amanecer'}" width="600" style="display:block;width:100%;max-width:600px;height:auto;" />
        </td>
      </tr>
      <tr>
        <td style="padding:28px 28px 16px;">
          <p style="margin:0 0 14px;font-size:16px;line-height:1.68;color:#20352c;">${escapeHtml(intro1)}</p>
          <p style="margin:0 0 8px;font-size:16px;line-height:1.68;color:#20352c;">${escapeHtml(intro2)}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:4px 20px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#faf9f4;border:1px solid #e6e3d3;border-radius:18px;">
            <tr>
              <td colspan="3" align="center" style="padding:18px 16px 6px;">
                <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9a6b15;">${escapeHtml(crewTitle)}</p>
              </td>
            </tr>
            <tr>
              ${renderCharacterCell(crew[0].src, crew[0].name, crew[0].role)}
              ${renderCharacterCell(crew[1].src, crew[1].name, crew[1].role)}
              ${renderCharacterCell(crew[2].src, crew[2].name, crew[2].role)}
            </tr>
            <tr>
              ${renderCharacterCell(crew[3].src, crew[3].name, crew[3].role)}
              ${renderCharacterCell(crew[4].src, crew[4].name, crew[4].role)}
              ${renderCharacterCell(crew[5].src, crew[5].name, crew[5].role)}
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px 28px;text-align:center;">
          <p style="margin:0 0 16px;font-size:14px;font-weight:600;line-height:1.5;color:#3d5247;">${escapeHtml(perksTitle)}</p>
          <p style="margin:0 0 18px;">
            <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#1c493b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 28px;border-radius:999px;">${escapeHtml(ctaLabel)}</a>
          </p>
          <p style="margin:0;font-size:13px;line-height:1.8;color:#4f5f54;">
            <a href="${SITE_URL}/${input.locale}/aprender" style="color:#1c493b;font-weight:600;text-decoration:underline;">${isEn ? 'Reading & travel guides' : 'Guías de lectura y viajes'}</a>
            &nbsp;·&nbsp;
            <a href="${SITE_URL}/${input.locale}/descargables" style="color:#1c493b;font-weight:600;text-decoration:underline;">${isEn ? 'Free printables' : 'Imprimibles gratis'}</a>
            &nbsp;·&nbsp;
            <a href="${SITE_URL}/${input.locale}/destinos" style="color:#1c493b;font-weight:600;text-decoration:underline;">${isEn ? 'World destinations' : 'Destinos del mundo'}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="background:#f1f3eb;padding:20px 28px;border-top:1px solid #e2e7dd;font-size:12px;line-height:1.6;color:#4f5f54;">
          <p style="margin:0 0 8px;">${escapeHtml(input.footerNote)}</p>
          <p style="margin:0;">
            <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#1c493b;font-weight:700;text-decoration:underline;">${isEn ? 'Unsubscribe in one click' : 'Darse de baja en un clic'}</a>
            · <a href="${SITE_URL}/${input.locale}/privacidad" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Privacy policy' : 'Política de privacidad'}</a>
            · <a href="${SITE_URL}/${input.locale}" style="color:#1c493b;text-decoration:underline;">curileta.com</a>
          </p>
          <p style="margin:8px 0 0;color:#647268;">${isEn ? 'Las Aventuras de Curileta · Valencia, Spain · For adults, parents and educators (18+). No individual tracking.' : 'Las Aventuras de Curileta · Valencia, España · Solo para personas adultas, familias y docentes (18+). Sin rastreo individual.'}</p>
        </td>
      </tr>`,
  });

  const text = `${heading}\n\n${intro1}\n\n${intro2}\n\n${crewTitle}:\n${crew.map((c) => `- ${c.name}: ${c.role}`).join('\n')}\n\n${ctaLabel}: ${ctaUrl}\n${isEn ? 'Guides' : 'Guías'}: ${SITE_URL}/${input.locale}/aprender\n${isEn ? 'Printables' : 'Imprimibles'}: ${SITE_URL}/${input.locale}/descargables\n\n---\n${input.footerNote}\n${isEn ? 'Unsubscribe' : 'Darse de baja'}: ${input.unsubscribeUrl}\n${SITE_URL}/${input.locale}/privacidad`;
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
  const host = KIND_CHARACTER[input.kind];
  const safeImage = safeHttps(input.imageUrl);
  const safeCtaUrl = safeHttps(input.ctaUrl);

  const html = buildEmailShell({
    locale: input.locale,
    preheader: input.preheader,
    content: `
      <tr>
        <td style="background:#1c493b;padding:24px 28px;color:#ffffff;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="60" valign="middle" style="padding-right:14px;">
                <img src="${host.src}" alt="${escapeHtml(host.name)}" width="54" height="54" style="display:block;width:54px;height:54px;border-radius:999px;border:2px solid #fcd34d;" />
              </td>
              <td valign="middle">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;">${escapeHtml(badge)} · ${escapeHtml(host.name)}</p>
                <h1 style="margin:6px 0 0;font-size:24px;line-height:1.25;color:#ffffff;">${escapeHtml(input.title)}</h1>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      ${safeImage ? `<tr><td style="padding:0;"><img src="${escapeHtml(safeImage)}" alt="${escapeHtml(input.title)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;" /></td></tr>` : ''}
      <tr>
        <td style="padding:28px;">
          ${formatParagraphs(input.body)}
          ${safeCtaUrl && input.ctaLabel ? `<p style="margin:24px 0 8px;text-align:center;"><a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;background:#1c493b;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 28px;border-radius:999px;">${escapeHtml(input.ctaLabel)}</a></p>` : ''}
        </td>
      </tr>
      <tr>
        <td style="background:#f1f3eb;padding:20px 28px;border-top:1px solid #e2e7dd;font-size:12px;line-height:1.6;color:#4f5f54;">
          <p style="margin:0 0 8px;">${escapeHtml(input.footerNote)}</p>
          <p style="margin:0;">
            <a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#1c493b;font-weight:700;text-decoration:underline;">${isEn ? 'Unsubscribe in one click' : 'Darse de baja en un clic'}</a>
            · <a href="${SITE_URL}/${input.locale}/privacidad" style="color:#1c493b;text-decoration:underline;">${isEn ? 'Privacy policy' : 'Política de privacidad'}</a>
            · <a href="${SITE_URL}/${input.locale}" style="color:#1c493b;text-decoration:underline;">curileta.com</a>
          </p>
          <p style="margin:8px 0 0;color:#647268;">${isEn ? 'Las Aventuras de Curileta · Valencia, Spain · For adults, parents and educators (18+). No individual tracking.' : 'Las Aventuras de Curileta · Valencia, España · Solo para personas adultas, familias y docentes (18+). Sin rastreo individual.'}</p>
        </td>
      </tr>`,
  });

  const text = `${badge}\n${input.title}\n\n${input.body}\n${safeCtaUrl && input.ctaLabel ? `\n${input.ctaLabel}: ${safeCtaUrl}\n` : ''}\n---\n${input.footerNote}\n${isEn ? 'Unsubscribe' : 'Darse de baja'}: ${input.unsubscribeUrl}\n${SITE_URL}/${input.locale}/privacidad`;
  return { subject: input.subject, html, text };
}
