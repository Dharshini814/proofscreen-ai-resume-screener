import { Check, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

const STEPS = [
  { label: 'Validating PDF & extracting text', pct: 22 },
  { label: 'Masking detectable personal details (best-effort)', pct: 46 },
  { label: 'Analyzing requirements & generating interview prompts', pct: 76 },
  { label: 'Verifying quotes verbatim & calculating score', pct: 94 },
] as const;

export function ScreeningProgress() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setActiveIndex(1), 900),
      window.setTimeout(() => setActiveIndex(2), 1900),
      window.setTimeout(() => setActiveIndex(3), 5200),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const currentPct = STEPS[activeIndex]?.pct ?? 22;

  return (
    <div className="page-enter relative mx-auto max-w-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-blue-600/20 via-purple-600/15 to-fuchsia-600/15 blur-2xl"
      />

      <div
        role="status"
        aria-live="polite"
        className="surface-card relative overflow-hidden border-white/10 p-6 sm:p-8"
      >
        {/* Live laser scan sweep along the loading card */}
        <div aria-hidden="true" className="laser-scanner opacity-70" />

        <div className="relative z-10">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="btn-gradient flex h-10 w-10 items-center justify-center rounded-xl">
                <Sparkles className="h-5 w-5 animate-pulse text-white" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-white">Screening resume…</h2>
                <p className="text-xs text-slate-400">Usually completes in a few seconds.</p>
              </div>
            </div>
            <span className="font-mono text-sm font-bold text-purple-300 tabular-nums">
              {currentPct}%
            </span>
          </div>

          <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-fuchsia-400 transition-all duration-700 ease-out"
              style={{ width: `${currentPct}%` }}
            />
          </div>

          <ol className="space-y-3">
            {STEPS.map((step, index) => {
              const isDone = index < activeIndex;
              const isActive = index === activeIndex;
              return (
                <li key={step.label} className="flex items-center gap-3 text-sm">
                  <span
                    className={[
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs transition-all duration-300',
                      isDone
                        ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                        : isActive
                          ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                          : 'border-white/10 bg-black/40 text-slate-500',
                    ].join(' ')}
                  >
                    {isDone ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isActive ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span
                    className={
                      isDone
                        ? 'text-slate-300'
                        : isActive
                          ? 'font-medium text-white'
                          : 'text-slate-500'
                    }
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
