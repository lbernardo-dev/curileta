import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit.server';
import {
  isValidDifficulty,
  isValidGameKey,
  parseScoreSubmission,
  type ScoreDifficulty,
  type ScoreGameKey,
} from '@/features/games/scorePayload';

export const runtime = 'nodejs';

const SCORE_COLUMNS = 'id, game_key, nickname, score, level, difficulty, stars, created_at';
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

type SupabaseAdmin = ReturnType<typeof createSupabaseAdminClient>;

async function fetchTopScores(
  supabase: SupabaseAdmin,
  gameKey?: ScoreGameKey,
  difficulty?: ScoreDifficulty,
) {
  let query = supabase
    .from('game_scores')
    .select(SCORE_COLUMNS)
    .order('score', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(gameKey ? 10 : 30);

  if (gameKey) query = query.eq('game_key', gameKey);
  if (difficulty) query = query.eq('difficulty', difficulty);

  return query;
}

export async function GET(request: NextRequest) {
  const gameKeyParam = request.nextUrl.searchParams.get('gameKey') || '';
  const difficultyParam = request.nextUrl.searchParams.get('difficulty') || '';

  let gameKey: ScoreGameKey | undefined;
  if (gameKeyParam) {
    if (!isValidGameKey(gameKeyParam)) {
      return NextResponse.json({ error: 'Juego no válido.' }, { status: 400, headers: NO_STORE_HEADERS });
    }
    gameKey = gameKeyParam;
  }

  let difficulty: ScoreDifficulty | undefined;
  if (difficultyParam) {
    if (!isValidDifficulty(difficultyParam)) {
      return NextResponse.json({ error: 'Dificultad no válida.' }, { status: 400, headers: NO_STORE_HEADERS });
    }
    difficulty = difficultyParam;
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await fetchTopScores(supabase, gameKey, difficulty);
    if (error) {
      return NextResponse.json({ scores: [], storageAvailable: false }, { headers: NO_STORE_HEADERS });
    }
    return NextResponse.json({ scores: data || [], storageAvailable: true }, { headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json({ scores: [], storageAvailable: false }, { headers: NO_STORE_HEADERS });
  }
}

export async function POST(request: NextRequest) {
  const rateLimit = await consumeRateLimit({
    scope: 'games:scores:post',
    identifier: getClientIpFromHeaders(request.headers),
    limit: 30,
    windowSeconds: 60,
    fallback: 'memory',
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Espera unos segundos antes de guardar otra puntuación.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, rateLimit.retryAfterSeconds)),
          'Cache-Control': 'private, no-store',
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = parseScoreSubmission(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: NO_STORE_HEADERS });
  }
  const submission = parsed.value;

  try {
    const supabase = createSupabaseAdminClient();

    if (submission.clientScoreId) {
      const { data: existing, error: lookupError } = await supabase
        .from('game_scores')
        .select('id')
        .eq('client_score_id', submission.clientScoreId)
        .maybeSingle();

      if (lookupError) {
        return NextResponse.json(
          { saved: false, storageAvailable: false, error: 'No se pudo guardar en el ranking.' },
          { status: 503, headers: NO_STORE_HEADERS },
        );
      }
      if (existing) {
        const topScores = await fetchTopScores(supabase, submission.gameKey, submission.difficulty);
        return NextResponse.json({
          saved: true,
          storageAvailable: true,
          idempotent: true,
          scores: topScores.data || [],
        });
      }
    }

    const { error: insertError } = await supabase.from('game_scores').insert({
      game_key: submission.gameKey,
      nickname: submission.nickname,
      score: submission.score,
      level: submission.level,
      difficulty: submission.difficulty,
      stars: submission.stars,
      player_id: submission.playerId,
      client_score_id: submission.clientScoreId,
    });

    if (insertError) {
      if (insertError.code === '23505' && submission.clientScoreId) {
        const { data: existing } = await supabase
          .from('game_scores')
          .select('id')
          .eq('client_score_id', submission.clientScoreId)
          .maybeSingle();
        if (existing) {
          const topScores = await fetchTopScores(supabase, submission.gameKey, submission.difficulty);
          return NextResponse.json({
            saved: true,
            storageAvailable: true,
            idempotent: true,
            scores: topScores.data || [],
          });
        }
      }
      return NextResponse.json(
        { saved: false, storageAvailable: false, error: 'No se pudo guardar en el ranking.' },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const topScores = await fetchTopScores(supabase, submission.gameKey, submission.difficulty);
    return NextResponse.json({
      saved: true,
      storageAvailable: true,
      scores: topScores.data || [],
    });
  } catch {
    return NextResponse.json(
      { saved: false, storageAvailable: false, error: 'No se pudo guardar en el ranking.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
