import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { locales, defaultLocale } from '@curileta/i18n';
import { ADMIN_GATE_COOKIE, verifyAdminGateCookieValue } from '@/lib/admin-gate-token';
import { buildContentSecurityPolicy } from '@/lib/security-headers';

async function isStealthGateEnabled(): Promise<boolean> {
  if (process.env.ADMIN_GATE_ENABLED === 'true') return true;
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  if (!supabaseUrl || !serviceKey) return false;
  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/admin_security_settings?setting_key=eq.primary&select=gate_enabled&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(1500),
      },
    );
    if (!res.ok) return false;
    const rows = (await res.json()) as Array<{ gate_enabled?: boolean }>;
    return Boolean(rows?.[0]?.gate_enabled);
  } catch {
    return false;
  }
}

function isStaticAssetPath(pathname: string): boolean {
  return (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  );
}

function withStrictCsp(response: NextResponse, strictCsp: string): NextResponse {
  response.headers.set('Content-Security-Policy', strictCsp);
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isStaticAssetPath(pathname)) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api')) {
    // API routes never render HTML; keep a hardened baseline policy on JSON responses too.
    const apiResponse = NextResponse.next();
    apiResponse.headers.set('Content-Security-Policy', buildContentSecurityPolicy());
    return apiResponse;
  }

  const nonce = btoa(crypto.randomUUID());
  const strictCsp = buildContentSecurityPolicy({
    nonce,
    development: process.env.NODE_ENV === 'development',
  });

  const buildRequestHeaders = (source: Headers) => {
    const headers = new Headers(source);
    headers.set('x-nonce', nonce);
    headers.set('Content-Security-Policy', strictCsp);
    return headers;
  };

  let strictRequestHeaders = buildRequestHeaders(request.headers);

  if (pathname === '/install' || pathname.startsWith('/puerta')) {
    const res = NextResponse.next({ request: { headers: strictRequestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'private, no-store');
    return withStrictCsp(res, strictCsp);
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const gateCookie = request.cookies.get(ADMIN_GATE_COOKIE)?.value;
    const hasValidGate = await verifyAdminGateCookieValue(gateCookie);
    if (!hasValidGate && (await isStealthGateEnabled())) {
      const notFoundRes = NextResponse.rewrite(new URL('/not-found', request.url), {
        status: 404,
        request: { headers: strictRequestHeaders },
      });
      notFoundRes.headers.set('X-Robots-Tag', 'noindex, nofollow');
      notFoundRes.headers.set('Cache-Control', 'private, no-store');
      return withStrictCsp(notFoundRes, strictCsp);
    }

    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    let response = NextResponse.next({ request: { headers: strictRequestHeaders } });

    if (url && key) {
      const supabase = createServerClient(url, key, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            strictRequestHeaders = buildRequestHeaders(request.headers);
            response = NextResponse.next({ request: { headers: strictRequestHeaders } });
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      });

      await supabase.auth.getUser();
    }

    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    response.headers.set('Cache-Control', 'private, no-store');
    return withStrictCsp(response, strictCsp);
  }

  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  const redirectPath = pathname === '/' ? '' : pathname;
  const requestHeaders = buildRequestHeaders(request.headers);
  requestHeaders.set('x-pathname', pathname);
  requestHeaders.set(
    'x-locale',
    locales.find((locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`) || defaultLocale
  );
  const response = pathnameHasLocale
    ? NextResponse.next({ request: { headers: requestHeaders } })
    : NextResponse.redirect(new URL(`/${defaultLocale}${redirectPath}`, request.url), 308);

  const geoCountry =
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    request.headers.get('cloudfront-viewer-country') ||
    request.headers.get('x-country-code');

  const normalizedGeo = geoCountry?.trim().toUpperCase();
  const isValidGeo =
    normalizedGeo &&
    /^[A-Z]{2}$/.test(normalizedGeo) &&
    normalizedGeo !== 'XX' &&
    normalizedGeo !== 'T1';

  if (isValidGeo && !request.cookies.has('curileta-geo-country')) {
    response.cookies.set('curileta-geo-country', normalizedGeo, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'lax',
    });
  }

  return withStrictCsp(response, strictCsp);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|favicon.svg).*)'],
};
