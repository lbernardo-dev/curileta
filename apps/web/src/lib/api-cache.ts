export const PUBLIC_API_CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=600';
export const PUBLIC_API_SHORT_CACHE_CONTROL = 'public, s-maxage=60, stale-while-revalidate=300';
export const PRIVATE_API_NO_STORE = 'private, no-store';

export function publicJsonHeaders(options?: { short?: boolean }): Record<string, string> {
  return {
    'Cache-Control': options?.short ? PUBLIC_API_SHORT_CACHE_CONTROL : PUBLIC_API_CACHE_CONTROL,
  };
}

export function noStoreJsonHeaders(): Record<string, string> {
  return { 'Cache-Control': PRIVATE_API_NO_STORE };
}
