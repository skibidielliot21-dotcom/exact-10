import { formatDelta, formatTime } from '@/lib/game';
import type { ModeName, ModeStats } from '@/lib/game';

interface StatsPanelProps {
  mode: ModeName;
  stats: ModeStats;
  onClear: () => void;
}

export function StatsPanel({ mode, stats, onClear }: StatsPanelProps) {
  return (
    <section className="w-full space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Best" value={stats.bestTime !== null ? `${formatTime(stats.bestTime)}s` : '—'} />
        <StatCard
          label="Closest"
          value={stats.bestDelta !== null ? formatDelta(stats.bestDelta) : '—'}
          highlight={stats.bestDelta !== null && Math.abs(stats.bestDelta) < 0.1}
        />
        <StatCard label="Streak" value={`${stats.streak}`} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            {mode === 'blind' ? 'Blind · last 10 runs' : 'Classic · last 10 runs'}
          </h2>
          <button
            onClick={onClear}
            className="text-xs text-neutral-600 hover:text-rose-400 transition-colors px-2 py-1 rounded active:scale-95"
          >
            Reset
          </button>
        </div>
        {stats.lastRuns.length === 0 ? (
          <p className="text-sm text-neutral-600 py-3 text-center">
            No runs yet — hold to play your first round.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-800/60 rounded-xl overflow-hidden border border-neutral-800">
            {stats.lastRuns.map((run, i) => (
              <li
                key={`${run.at}-${i}`}
                className="flex items-center justify-between px-4 py-2.5 bg-neutral-900/40"
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono tabular-nums text-sm text-neutral-400 w-6">
                    {i + 1}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-base ${
                      Math.abs(run.delta) < 0.1 ? 'text-emerald-400' : 'text-neutral-200'
                    }`}
                  >
                    {formatTime(run.time)}s
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span
                    className={`font-mono text-sm tabular-nums ${
                      run.delta > 0 ? 'text-rose-400/90' : 'text-sky-400/90'
                    }`}
                  >
                    {formatDelta(run.delta)}
                  </span>
                  <span className="text-amber-400 text-sm tracking-wider" aria-label={`${run.stars} of 3 stars`}>
                    {'★'.repeat(run.stars)}
                    <span className="text-neutral-700">{'★'.repeat(3 - run.stars)}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-center text-[11px] text-neutral-600 pb-2">
        {mode === 'blind'
          ? 'Blind mode: the clock disappears at 3.00s. Feel the last seven seconds.'
          : 'Classic mode: watch the clock and stop as close to 10.00s as you can.'}
      </p>
    </section>
  );
}

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-3 py-3 text-center ${
        highlight ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-neutral-800 bg-neutral-900/40'
      }`}
    >
      <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 mb-1">{label}</div>
      <div
        className={`font-mono tabular-nums text-lg font-semibold ${
          highlight ? 'text-emerald-400' : 'text-neutral-100'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

