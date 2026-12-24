import { TARGET } from '@/lib/game';

interface TimerDisplayProps {
  time: number;
  running: boolean;
  hidden: boolean;
  phase: string;
}

export function TimerDisplay({ time, running, hidden, phase }: TimerDisplayProps) {
  const visible = !hidden;
  const over = time > TARGET;
  const under = time < TARGET;
  const progress = Math.min(time / TARGET, 1);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        className="absolute w-64 h-64 sm:w-80 sm:h-80 -rotate-90"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2" className="text-neutral-800" />
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 46}`}
          strokeDashoffset={`${2 * Math.PI * 46 * (1 - progress)}`}
          className={over ? 'text-rose-500' : running ? 'text-emerald-400' : 'text-neutral-600'}
          style={{ transition: 'stroke-dashoffset 80ms linear, stroke 300ms' }}
        />
      </svg>
      <div className="relative z-10 flex flex-col items-center">
        {visible ? (
          <span
            className={`font-mono font-bold tabular-nums text-6xl sm:text-7xl tracking-tight transition-colors duration-200 ${
              phase === 'result'
                ? over
                  ? 'text-rose-400'
                  : 'text-emerald-400'
                : running
                  ? 'text-white'
                  : 'text-neutral-500'
            }`}
          >
            {time.toFixed(2)}
          </span>
        ) : (
          <span className="font-mono font-bold text-6xl sm:text-7xl tracking-tight text-neutral-700">
            ??.??
          </span>
        )}
        <span className="mt-2 text-xs uppercase tracking-[0.3em] text-neutral-500">
          {phase === 'result' ? 'your time' : running ? 'release to stop' : 'target 10.00s'}
        </span>
      </div>
      {visible && running && (
        <div className="absolute -bottom-14 flex gap-1.5" aria-hidden="true">
          {[7.5, 9, 9.9].map((m) => (
            <span
              key={m}
              className={`h-1.5 w-1.5 rounded-full transition-colors duration-150 ${
                time >= m ? 'bg-emerald-400' : 'bg-neutral-800'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
