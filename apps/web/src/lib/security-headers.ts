export interface ContentSecurityPolicyOptions {
  nonce?: string;
  development?: boolean;
}

export function buildContentSecurityPolicy(options: ContentSecurityPolicyOptions = {}): string {
  const scriptSources = ["'self'"];
  if (options.nonce) {
    scriptSources.push(`'nonce-${options.nonce}'`, "'strict-dynamic'");
  }
  if (options.development) {
    scriptSources.push("'unsafe-eval'");
  }
  scriptSources.push(
    'https://www.youtube.com',
    'https://www.youtube-nocookie.com',
    'https://s.ytimg.com',
    'https://challenges.cloudflare.com',
    'https://www.googletagmanager.com',
    'https://va.vercel-scripts.com',
  );

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(' ')}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://cdn.sanity.io https://i.ytimg.com https://yt3.googleusercontent.com https://*.ggpht.com https://images.unsplash.com https://*.supabase.co https://*.supabase.in",
    "media-src 'self' blob: data: https://*.supabase.co https://*.supabase.in https://commondatastorage.googleapis.com",
    "connect-src 'self' https://*.supabase.co https://*.supabase.in https://www.google-analytics.com https://challenges.cloudflare.com",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
