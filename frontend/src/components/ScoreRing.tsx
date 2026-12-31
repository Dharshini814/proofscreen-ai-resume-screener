import { useEffect, useId, useState } from 'react';

interface ScoreRingProps {
  score: number;
  verdict: string;
  size?: number;
}

export function ScoreRing({ score, verdict, size = 168 }: ScoreRingProps) {
  const gradientId = useId();
  const clamped = Math.max(0, Math.min(100, score));
  const [displayValue, setDisplayValue] = useState(0);
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    // Animate SVG arc smoothly on mount or when score changes.
    const rafStart = window.requestAnimationFrame(() => {
      setAnimatedPct(clamped);
    });

    const durationMs = 850;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      // Cubic ease-out for calm, snappy deceleration.
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(clamped * eased);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafStart);
      window.cancelAnimationFrame(frameId);
    };
  }, [clamped]);

  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedPct / 100) * circumference;

  return (
    <div
      className="relative flex flex-col items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Match score ${clamped.toFixed(1)} percent: ${verdict}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-purple-500/15 blur-2xl"
      />

      <svg
        width={size}
        height={size}
        className="-rotate-90 drop-shadow-[0_0_12px_rgba(139,92,246,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="52%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-4xl font-black tracking-tight text-white tabular-nums">
          {Math.round(displayValue)}
          <span className="text-lg font-semibold text-slate-300">%</span>
        </span>
        <span className="mt-1 text-xs font-semibold text-accent-soft">{verdict}</span>
      </div>
    </div>
  );
}
