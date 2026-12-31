import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useScreeningQuery } from '../api/queries';
import { EvidenceTable } from '../components/EvidenceTable';
import { InterviewQuestions } from '../components/InterviewQuestions';
import { NoticeBanner } from '../components/NoticeBanner';
import { ResumeModal } from '../components/ResumeModal';
import { ScoreRing } from '../components/ScoreRing';
import { SpotlightCard } from '../components/SpotlightCard';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatRedactionSummary(summary: Record<string, number>): string {
  const entries = Object.entries(summary).filter(([, count]) => count > 0);
  if (entries.length === 0) return 'No common personal identifiers detected';
  return entries.map(([key, count]) => `${key.replace('_', ' ')}: ${count}`).join(' · ');
}

export function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useScreeningQuery(id);
  const [showResume, setShowResume] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <p className="text-sm">Loading screening result…</p>
      </div>
    );
  }

  if (error || !data) {
    const message =
      error instanceof ApiError ? error.message : 'Unable to load this screening result.';
    return (
      <div className="mx-auto max-w-xl space-y-4 py-12">
        <NoticeBanner variant="error" title="Result unavailable">
          {message}
        </NoticeBanner>
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to history
        </Link>
      </div>
    );
  }

  const { breakdown } = data;

  return (
    <div className="page-enter space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/history"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            History
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {data.job.title}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {data.resume.filename} · Screened {formatDate(data.created_at)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => setShowResume(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-slate-100 transition-colors hover:border-purple-400/50 hover:bg-surface-elevated hover:text-white sm:px-4 sm:py-2 sm:text-sm"
          >
            <FileText className="h-4 w-4 text-purple-300" aria-hidden="true" />
            View Resume
          </button>
          <Link
            to="/ranking"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-slate-100 transition-colors hover:bg-surface-elevated hover:text-white sm:px-4 sm:py-2 sm:text-sm"
          >
            <Trophy className="h-4 w-4 text-accent-soft" aria-hidden="true" />
            View Ranking
          </Link>
          <Link
            to="/screen"
            className="brand-gradient-bg col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white sm:col-span-1 sm:py-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Screening
          </Link>
        </div>
      </div>

      {/* Warning banner if any quotes were unverified */}
      {data.unverified_quote_count > 0 ? (
        <NoticeBanner variant="warning" title="Manual quote review recommended">
          <strong>{data.unverified_quote_count}</strong>{' '}
          {data.unverified_quote_count === 1 ? 'quote' : 'quotes'} could not be matched verbatim in
          the redacted resume text and {data.unverified_quote_count === 1 ? 'is' : 'are'} flagged
          below. Verify manually before making hiring decisions.
        </NoticeBanner>
      ) : null}

      {/* Score hero + explainable formula breakdown */}
      <section className="surface-card grid gap-8 p-6 lg:grid-cols-[auto,1fr] lg:items-center lg:p-8">
        <div className="flex justify-center">
          <ScoreRing score={data.score} verdict={data.verdict} />
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-soft">
              AI Match Score · {data.verdict}
            </p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-[15px]">
              {data.summary_reasoning}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-border bg-canvas/70 px-4 py-3">
              <p className="text-xs text-slate-400">Requirement coverage</p>
              <p className="mt-1 text-base font-bold text-white tabular-nums">
                {breakdown.earned_points} / {breakdown.max_points} pts
              </p>
              <p className="text-[11px] text-slate-400">Weighted by priority</p>
            </div>

            <div className="rounded-xl border border-border bg-canvas/70 px-4 py-3">
              <p className="text-xs text-slate-400">Requirements met</p>
              <p className="mt-1 text-base font-bold text-emerald-300 tabular-nums">
                {breakdown.met_count} / {breakdown.total_requirements}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums">
                {breakdown.partial_count} partial · {breakdown.missing_count} missing
              </p>
            </div>

            <div className="rounded-xl border border-border bg-canvas/70 px-4 py-3">
              <p className="text-xs text-slate-400">Quote verification</p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  breakdown.unverified_quote_count === 0 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {breakdown.unverified_quote_count === 0
                  ? 'All verified'
                  : `${breakdown.unverified_quote_count} flagged`}
              </p>
              <p className="text-[11px] text-slate-400">Checked against redacted text</p>
            </div>

            <div className="rounded-xl border border-border bg-canvas/70 px-4 py-3">
              <p className="flex items-center gap-1 text-xs text-slate-400">
                <EyeOff className="h-3 w-3" aria-hidden="true" />
                Redacted (best-effort)
              </p>
              <p className="mt-1 text-xs font-medium leading-snug text-slate-200">
                {formatRedactionSummary(data.resume.redaction_summary)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Strengths and skill gaps */}
      <div className="grid gap-6 md:grid-cols-2">
        <SpotlightCard className="p-5 sm:p-6">
          <section aria-labelledby="strengths-heading">
            <div className="mb-3 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <h2 id="strengths-heading" className="font-display text-base font-bold text-white">
                Strengths
              </h2>
            </div>
            {data.strengths.length > 0 ? (
              <ul className="space-y-2.5 text-sm leading-relaxed text-slate-200">
                {data.strengths.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">No standout strengths highlighted.</p>
            )}
          </section>
        </SpotlightCard>

        <SpotlightCard className="p-5 sm:p-6">
          <section aria-labelledby="gaps-heading">
            <div className="mb-3 flex items-center gap-2">
              {data.gaps.length > 0 ? (
                <AlertTriangle className="h-5 w-5 text-amber-300" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 text-slate-400" aria-hidden="true" />
              )}
              <h2 id="gaps-heading" className="font-display text-base font-bold text-white">
                Skill Gaps
              </h2>
            </div>
            {data.gaps.length > 0 ? (
              <ul className="space-y-2.5 text-sm leading-relaxed text-slate-200">
                {data.gaps.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">
                No major skill gaps detected against the extracted requirements.
              </p>
            )}
          </section>
        </SpotlightCard>
      </div>

      {/* Filterable evidence table */}
      <EvidenceTable requirements={data.requirements} />

      {/* Targeted interview questions */}
      <InterviewQuestions questions={data.interview_questions} />

      <ResumeModal
        screeningId={showResume ? data.id : null}
        filename={data.resume.filename}
        onClose={() => setShowResume(false)}
      />
    </div>
  );
}
