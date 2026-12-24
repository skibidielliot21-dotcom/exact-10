import { useCallback, useEffect, useRef, useState } from 'react';
import { TimerDisplay } from '@/components/TimerDisplay';
import { StatsPanel } from '@/components/StatsPanel';
import { sound } from '@/lib/sound';
import {
  TARGET,
  buildShareText,
  copyText,
  deltaLabel,
  emptyStats,
  formatDelta,
  formatTime,
  loadStats,
  recordRun,
  resultMessage,
  saveStats,
  starsFor,
} from '@/lib/game';
import type { AllStats, ModeName, Phase, Run } from '@/lib/game';

const BLIND_HIDE_AT = 3;

export function GameScreen() {
  const [mode, setMode] = useState<ModeName>('classic');
  const [phase, setPhase] = useState<Phase>('idle');
  const [time, setTime] = useState(0);
  const [stats, setStats] = useState<AllStats>(() => loadStats());
  const [lastRun, setLastRun] = useState<Run | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const stopRef = useRef(0);
  const doneRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    setIsTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  }, []);

  const buzz = useCallback((ms: number | number[]) => {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {
        // vibration unavailable
      }
    }
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => stopLoop(), [stopLoop]);

  useEffect(() => {
    if (phase !== 'result') return;
    saveStats(stats);
  }, [phase, stats]);

  const finish = useCallback(() => {
    stopLoop();
    const elapsed = (stopRef.current - startRef.current) / 1000;
    const delta = elapsed - TARGET;
    const run: Run = {
      time: elapsed,
      delta,
      stars: starsFor(Math.abs(delta)),
      at: Date.now(),
    };
    setTime(elapsed);
    setLastRun(run);
    setPhase('result');
    setShareCopied(false);
    setStats((s) => {
      const next = recordRun(s, modeRef.current, run);
      saveStats(next);
      return next;
    });
    if (soundOn) sound.result(run.stars);
    buzz(run.stars >= 3 ? [40, 60, 40] : 30);
  }, [stopLoop, soundOn, buzz]);

  const tick = useCallback(() => {
    const elapsed = (performance.now() - startRef.current) / 1000;
    if (elapsed >= TARGET + 2) {
      stopRef.current = performance.now();
      finish();
      return;
    }
    setTime(elapsed);
    rafRef.current = requestAnimationFrame(tick);
  }, [finish]);

  const start = useCallback(() => {
    if (phase === 'holding') return;
    doneRef.current = false;
    setPhase('holding');
    setLastRun(null);
    setShareCopied(false);
    startRef.current = performance.now();
    setTime(0);
    if (soundOn) sound.start();
    buzz(15);
    rafRef.current = requestAnimationFrame(tick);
  }, [phase, soundOn, tick, buzz]);

  const stop = useCallback(() => {
    if (phase !== 'holding' || doneRef.current) return;
    doneRef.current = true;
    stopRef.current = performance.now();
    if (soundOn) sound.stop();
    finish();
  }, [phase, finish, soundOn]);

  const release = useCallback((e: React.PointerEvent | React.KeyboardEvent) => {
    e.preventDefault();
    stop();
  }, [stop]);

  const clearStats = useCallback(() => {
    setStats({ classic: emptyStats(), blind: emptyStats() });
    saveStats({ classic: emptyStats(), blind: emptyStats() });
  }, []);

  const handleShare = useCallback(async () => {
    if (!lastRun) return;
    const text = buildShareText(mode, lastRun, stats[mode].streak);
    const ok = await copyText(text);
    setShareCopied(ok);
    if (ok) window.setTimeout(() => setShareCopied(false), 2000);
  }, [lastRun, mode, stats]);

  const switchMode = useCallback(
    (m: ModeName) => {
      setMode(m);
      setPhase('idle');
      setTime(0);
      setLastRun(null);
      setShareCopied(false);
    },
    [],
  );

  const blindHidden = mode === 'blind' && phase === 'holding' && time >= BLIND_HIDE_AT;
  const modeStats = stats[mode];
  const isPerfect = lastRun !== null && Math.abs(lastRun.delta) < 0.005;
  const message = lastRun ? resultMessage(Math.abs(lastRun.delta)) : '';

  useEffect(() => {
    const isSpace = (e: KeyboardEvent) => e.code === 'Space' || e.key === ' ';
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isSpace(e)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (phase !== 'holding') start();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!isSpace(e)) return;
      e.preventDefault();
      if (phase === 'holding') stop();
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, start, stop]);

  const playAgain = useCallback(() => {
    setPhase('idle');
    setTime(0);
    setLastRun(null);
    start();
  }, [start]);

  return (
    <div className="min-h-dvh bg-neutral-950 text-neutral-100 flex flex-col items-center px-4 pt-6 pb-10 max-w-md mx-auto">
      {/* header */}
      <header className="w-full flex items-center justify-between mb-6">
        <h1 className="text-lg font-bold tracking-tight">
          Exact <span className="text-emerald-400">10</span>
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundOn((v) => !v)}
            className="p-2 rounded-lg text-neutral-500 hover:text-neutral-200 transition-colors"
            aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
          >
            {soundOn ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5 6 9H3v6h3l5 4V5Z M15.5 8.5a5 5 0 0 1 0 7 M18.5 5.5a9 9 0 0 1 0 13" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5 6 9H3v6h3l5 4V5Z M17 9l4 6 M21 9l-4 6" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* mode toggle */}
      <div className="w-full grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-900 border border-neutral-800 mb-8" role="tablist">
        {(['classic', 'blind'] as ModeName[]).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            disabled={phase === 'holding'}
            onClick={() => switchMode(m)}
            className={`py-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-40 ${
              mode === m
                ? 'bg-emerald-500/15 text-emerald-400 shadow-inner'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            {m === 'classic' ? 'Classic' : 'Blind'}
          </button>
        ))}
      </div>

      {/* timer */}
      <div className="relative flex items-center justify-center h-64 sm:h-80 w-full">
        <TimerDisplay time={time} running={phase === 'holding'} hidden={blindHidden} phase={phase} />
        {mode === 'blind' && phase === 'idle' && (
          <span className="absolute bottom-0 text-[11px] text-neutral-600">
            clock hides at {BLIND_HIDE_AT.toFixed(2)}s
          </span>
        )}
      </div>

      {/* result */}
      {phase === 'result' && lastRun && (
        <div className="w-full mt-2 mb-4 flex flex-col items-center gap-3 animate-[fadeIn_220ms_ease-out]">
          <div className="flex items-baseline gap-2">
            <span className={`font-mono text-2xl font-bold tabular-nums ${lastRun.delta > 0 ? 'text-rose-400' : 'text-sky-400'}`}>
              {formatDelta(lastRun.delta)}
            </span>
            <span className="text-sm text-neutral-500">{deltaLabel(lastRun.delta)}</span>
          </div>
          <div className="text-2xl tracking-[0.25em] text-amber-400" aria-label={`${lastRun.stars} of 3 stars`}>
            {'★'.repeat(lastRun.stars)}
            <span className="text-neutral-700">{'★'.repeat(3 - lastRun.stars)}</span>
          </div>
          {isPerfect && (
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400 animate-pulse">
              nailed it
            </span>
          )}
          {!isPerfect && message && (
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400">
              {message}
            </span>
          )}
          <div className="flex gap-2 mt-1">
            <button
              onClick={playAgain}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm hover:bg-emerald-400 active:scale-95 transition-all"
            >
              Play again
            </button>
            <button
              onClick={handleShare}
              className="px-5 py-2.5 rounded-xl border border-neutral-700 text-neutral-200 text-sm font-medium hover:border-neutral-500 active:scale-95 transition-all"
            >
              {shareCopied ? 'Copied!' : 'Share'}
            </button>
          </div>
        </div>
      )}

      {/* hold pad */}
      <button
        onPointerDown={(e) => {
          e.preventDefault();
          start();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={phase === 'holding' ? release : undefined}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full mt-2 py-5 rounded-2xl border font-semibold tracking-wide select-none touch-manipulation transition-colors duration-150 ${
          phase === 'holding'
            ? 'bg-emerald-500 text-neutral-950 border-emerald-400'
            : 'bg-neutral-900 text-neutral-200 border-neutral-800 hover:border-neutral-600 active:bg-neutral-800'
        }`}
        style={{ touchAction: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      >
        {phase === 'holding' ? 'Release to stop' : 'Hold to start'}
      </button>
      <p className="mt-3 text-[11px] text-neutral-600">
        {!isTouch && 'or hold the spacebar'}
      </p>

      {/* stats */}
      <div className="w-full mt-8 mb-safe">
        <StatsPanel mode={mode} stats={modeStats} onClear={clearStats} />
      </div>
    </div>
  );
}
