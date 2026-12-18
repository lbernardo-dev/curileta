import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const VALID_GAMES = new Set([
  'labyrinth',
  'tracing',
  'words',
  'colors-numbers',
  'geography',
  'arcade',
  'memory',
  'music',
  'pattern',
  'shadows',
  'catch',
  'math-visual',
]);
const ipRateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string) {
  const now = Date.now();
  const entry = ipRateMap.get(ip);
  if (!entry || entry.resetAt < now) {
    ipRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return 'Explorador';
  const cleaned = raw.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ _-]/g, '').trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'Explorador';
}

export async function GET(request: NextRequest) {
  const gameKey = request.nextUrl.searchParams.get('gameKey') || '';
  if (gameKey && !VALID_GAMES.has(gameKey)) {
    return NextResponse.json({ error: 'Juego no válido.' }, { status: 400 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from('game_scores')
      .select('id, game_key, nickname, score, level, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(gameKey ? 10 : 30);

    if (gameKey) {
      query = query.eq('game_key', gameKey);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ scores: [], storageAvailable: false }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({ scores: data || [], storageAvailable: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ scores: [], storageAvailable: false }, { headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Espera unos segundos antes de guardar otra puntuación.' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });
  }

  const gameKey = typeof body.gameKey === 'string' ? body.gameKey : '';
  const score = typeof body.score === 'number' && Number.isInteger(body.score) ? body.score : -1;
  const level = typeof body.level === 'number' && Number.isInteger(body.level) ? body.level : 1;
  const nickname = sanitizeNickname(body.nickname);

  if (!VALID_GAMES.has(gameKey) || score < 0 || score > 100_000 || level < 1 || level > 50) {
    return NextResponse.json({ error: 'Puntuación o juego no válido.' }, { status: 400 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from('game_scores').insert({
      game_key: gameKey,
      nickname,
      score,
      level,
    });

    if (error) {
      return NextResponse.json({ saved: false, storageAvailable: false }, { status: 200 });
    }

    const { data: topScores } = await supabase
      .from('game_scores')
      .select('id, game_key, nickname, score, level, created_at')
      .eq('game_key', gameKey)
      .order('score', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(10);

    return NextResponse.json({ saved: true, storageAvailable: true, scores: topScores || [] });
  } catch {
    return NextResponse.json({ saved: false, storageAvailable: false }, { status: 200 });
  }
}
