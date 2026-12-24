let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  duration: number,
  opts: { type?: OscillatorType; gain?: number; delay?: number } = {},
): void {
  const ac = getCtx();
  if (!ac) return;
  const { type = 'sine', gain = 0.12, delay = 0 } = opts;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const t0 = ac.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const sound = {
  start(): void {
    tone(520, 0.09, { type: 'triangle' });
  },
  stop(): void {
    tone(700, 0.12, { type: 'triangle' });
  },
  result(stars: number): void {
    if (stars >= 3) {
      [660, 880, 1320].forEach((f, i) =>
        tone(f, 0.16, { delay: i * 0.11, gain: 0.1 }),
      );
    } else if (stars === 2) {
      [660, 880].forEach((f, i) => tone(f, 0.13, { delay: i * 0.12 }));
    } else {
      tone(330, 0.22, { type: 'sawtooth', gain: 0.07 });
    }
  },
};
