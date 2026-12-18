export type GameKey =
  | 'labyrinth'
  | 'tracing'
  | 'words'
  | 'colors-numbers'
  | 'geography'
  | 'arcade'
  | 'memory'
  | 'music'
  | 'pattern'
  | 'shadows'
  | 'catch'
  | 'math-visual';

export interface GameProgressEntry {
  unlockedLevel: number;
  bestScore: number;
  starsByLevel: Record<number, number>;
}

export interface GamesProgressState {
  nickname: string;
  games: Record<GameKey, GameProgressEntry>;
}

const STORAGE_KEY = 'curileta-games-progress-v1';

const defaultEntry = (): GameProgressEntry => ({
  unlockedLevel: 1,
  bestScore: 0,
  starsByLevel: {},
});

export function createInitialProgress(): GamesProgressState {
  return {
    nickname: '',
    games: {
      labyrinth: defaultEntry(),
      tracing: defaultEntry(),
      words: defaultEntry(),
      'colors-numbers': defaultEntry(),
      geography: defaultEntry(),
      arcade: defaultEntry(),
      memory: defaultEntry(),
      music: defaultEntry(),
      pattern: defaultEntry(),
      shadows: defaultEntry(),
      catch: defaultEntry(),
      'math-visual': defaultEntry(),
    },
  };
}

export function loadGamesProgress(): GamesProgressState {
  const initial = createInitialProgress();
  if (typeof window === 'undefined') return initial;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<GamesProgressState>;
    return {
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, 24) : '',
      games: {
        labyrinth: { ...defaultEntry(), ...parsed.games?.labyrinth },
        tracing: { ...defaultEntry(), ...parsed.games?.tracing },
        words: { ...defaultEntry(), ...parsed.games?.words },
        'colors-numbers': { ...defaultEntry(), ...parsed.games?.['colors-numbers'] },
        geography: { ...defaultEntry(), ...parsed.games?.geography },
        arcade: { ...defaultEntry(), ...parsed.games?.arcade },
        memory: { ...defaultEntry(), ...parsed.games?.memory },
        music: { ...defaultEntry(), ...parsed.games?.music },
        pattern: { ...defaultEntry(), ...parsed.games?.pattern },
        shadows: { ...defaultEntry(), ...parsed.games?.shadows },
        catch: { ...defaultEntry(), ...parsed.games?.catch },
        'math-visual': { ...defaultEntry(), ...parsed.games?.['math-visual'] },
      },
    };
  } catch {
    return initial;
  }
}

export function saveGamesProgress(state: GamesProgressState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors.
  }
}
