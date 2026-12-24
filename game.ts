export type ModeName = 'classic' | 'blind';

export type Phase = 'idle' | 'holding' | 'result';

export interface Run {
  time: number;
  delta: number;
  stars: number;
  at: number;
}

export interface ModeStats {
  bestDelta: number | null;
  bestTime: number | null;
  streak: number;
  lastRuns: Run[];
}

export type AllStats = Record<ModeName, ModeStats>;

export const TARGET = 10;

export function starsFor(absDelta: number): number {
  if (absDelta < 0.1) return 3;
  if (absDelta < 0.25) return 2;
  if (absDelta < 0.5) return 1;
  return 0;
}

export function formatTime(seconds: number): string {
  return seconds.toFixed(2);
}

export function formatDelta(delta: number): string {
  const abs = Math.abs(delta).toFixed(3);
  if (Math.abs(delta) < 0.0005) return '0.000s';
  return `${delta > 0 ? '+' : '-'}${abs}s`;
}

export function deltaLabel(delta: number): string {
  if (Math.abs(delta) < 0.0005) return 'exact';
  return delta > 0 ? 'late' : 'early';
}

export function resultMessage(absDelta: number): string {
  if (absDelta < 0.005) return 'Nailed it';
  if (absDelta < 0.1) return 'Incredible';
  if (absDelta < 0.25) return 'Close call';
  if (absDelta < 0.5) return 'So close';
  if (absDelta < 1) return 'Almost there';
  return 'Keep going';
}

const STORAGE_KEY = 'exact10:stats:v1';

export function emptyStats(): ModeStats {
  return { bestDelta: null, bestTime: null, streak: 0, lastRuns: [] };
}

export function loadStats(): AllStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { classic: emptyStats(), blind: emptyStats() };
    const parsed = JSON.parse(raw) as Partial<AllStats>;
    return {
      classic: { ...emptyStats(), ...parsed.classic },
      blind: { ...emptyStats(), ...parsed.blind },
    };
  } catch {
    return { classic: emptyStats(), blind: emptyStats() };
  }
}

export function saveStats(stats: AllStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // storage unavailable — stats stay in memory for the session
  }
}

export function recordRun(stats: AllStats, mode: ModeName, run: Run): AllStats {
  const prev = stats[mode];
  const improved =
    prev.bestDelta === null || Math.abs(run.delta) < Math.abs(prev.bestDelta);
  const next: ModeStats = {
    bestDelta: improved ? run.delta : prev.bestDelta,
    bestTime: improved ? run.time : prev.bestTime,
    streak: run.stars === 3 ? prev.streak + 1 : 0,
    lastRuns: [run, ...prev.lastRuns].slice(0, 10),
  };
  return { ...stats, [mode]: next };
}

export function buildShareText(mode: ModeName, run: Run, streak: number): string {
  const stars = '★'.repeat(run.stars) + '☆'.repeat(3 - run.stars);
  const modeLabel = mode === 'blind' ? 'Blind' : 'Classic';
  return [
    `Exact 10 (${modeLabel})`,
    `Stopped at ${formatTime(run.time)}s · ${formatDelta(run.delta)} ${deltaLabel(run.delta)}`,
    `${stars}${run.stars === 3 ? ` · Streak ${streak}` : ''}`,
    'Can you stop at 10.00 exactly?',
  ].join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
