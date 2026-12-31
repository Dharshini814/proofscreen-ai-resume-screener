import { AlertTriangle, CheckCircle2, MinusCircle, ShieldCheck, XCircle } from 'lucide-react';
import type { QuestionDifficulty, RequirementImportance, RequirementStatus } from '../types/api';

export function ImportanceBadge({ importance }: { importance: RequirementImportance }) {
  if (importance === 'must_have') {
    return (
      <span className="inline-flex items-center rounded-md border border-accent/35 bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent-soft">
        Must-have
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-border-strong bg-surface-elevated px-2 py-0.5 text-xs font-medium text-slate-300">
      Nice-to-have
    </span>
  );
}

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  if (status === 'met') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Met
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
        <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Partial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-200">
      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Missing
    </span>
  );
}

export function QuoteVerificationBadge({
  verified,
  status,
  hasQuote,
}: {
  verified: boolean;
  status: RequirementStatus;
  hasQuote: boolean;
}) {
  if (status === 'missing' && !hasQuote) {
    return <span className="text-xs text-slate-400">No quote expected</span>;
  }
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Verified in resume
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
      Unverified quote — review manually
    </span>
  );
}

export function ScorePill({ score }: { score: number }) {
  const tone =
    score >= 80
      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
      : score >= 60
        ? 'border-accent/35 bg-accent/15 text-accent-soft'
        : score >= 40
          ? 'border-amber-400/30 bg-amber-400/15 text-amber-200'
          : 'border-rose-400/30 bg-rose-500/15 text-rose-200';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${tone}`}
    >
      {score.toFixed(1)}%
    </span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: QuestionDifficulty }) {
  const styles: Record<QuestionDifficulty, { label: string; className: string }> = {
    foundational: {
      label: 'Foundational',
      className: 'border-slate-500/40 bg-slate-500/15 text-slate-200',
    },
    intermediate: {
      label: 'Intermediate',
      className: 'border-accent/35 bg-accent/15 text-accent-soft',
    },
    deep_dive: {
      label: 'Deep dive',
      className: 'border-purple-400/35 bg-purple-500/15 text-purple-200',
    },
  };
  const { label, className } = styles[difficulty];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
