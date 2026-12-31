import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  FileText,
  Filter,
  Loader2,
  Plus,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useOverallRankingQuery } from '../api/queries';
import { NoticeBanner } from '../components/NoticeBanner';
import { ResumeModal } from '../components/ResumeModal';
import { ScorePill } from '../components/StatusBadges';

// Standard roles always available in the filter alongside any custom screened roles.
const STANDARD_ROLES = [
  'Software Developer',
  'Python Developer',
  'Django Developer',
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'Data Analyst',
  'DevOps Engineer',
] as const;

export function RankingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewingResume, setViewingResume] = useState<{ id: string; filename: string } | null>(null);
  const selectedRole = searchParams.get('role');

  const { data, isLoading, error } = useOverallRankingQuery(selectedRole);

  // Merge standard roles with any distinct role names stored in the database (case-insensitive).
  const roleOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const role of STANDARD_ROLES) {
      map.set(role.toLowerCase(), role);
    }
    for (const item of data?.available_roles ?? []) {
      const key = item.role_key.toLowerCase();
      if (!map.has(key)) {
        map.set(key, item.role_label);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [data?.available_roles]);

  const handleRoleChange = (value: string) => {
    if (!value || value === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ role: value });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <p className="text-sm">Loading candidate ranking…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-12">
        <NoticeBanner variant="error" title="Ranking unavailable">
          {error instanceof ApiError ? error.message : 'Unable to load candidate rankings.'}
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

  const candidates = data?.candidates ?? [];
  const totalAvailableRoles = data?.available_roles.length ?? 0;
  const activeRoleLabel = selectedRole
    ? (roleOptions.find((r) => r.key === selectedRole.toLowerCase())?.label ?? selectedRole)
    : null;

  if (!selectedRole && totalAvailableRoles === 0) {
    return (
      <div className="page-enter surface-card flex flex-col items-center justify-center px-6 py-20 text-center">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface-elevated text-accent-soft">
          <Trophy className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-xl font-bold text-white">No candidates ranked yet</h1>
        <p className="mt-1.5 max-w-sm text-sm text-slate-400">
          Screen sample resumes to automatically rank candidates from highest to lowest score.
        </p>
        <Link
          to="/screen"
          className="brand-gradient-bg btn-sheen mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Screen First Resume
        </Link>
      </div>
    );
  }

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            to="/history"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            History
          </Link>
          <div className="flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-accent-soft" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Candidate Ranking
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Ranked highest AI match score first (ties break by fewest unverified quotes).
          </p>
        </div>

        {/* Clean Role Filter dropdown (plain role names, no clutter counts) */}
        <div className="relative flex items-center">
          <Filter
            className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-accent-soft"
            aria-hidden="true"
          />
          <label htmlFor="ranking-role-filter" className="sr-only">
            Filter candidates by job role
          </label>
          <select
            id="ranking-role-filter"
            value={selectedRole?.toLowerCase() ?? 'all'}
            onChange={(event) => handleRoleChange(event.target.value)}
            className="w-full appearance-none rounded-xl border border-white/15 bg-[#0a0a10] py-2.5 pl-10 pr-10 text-sm font-medium text-white transition-colors hover:border-purple-400/50 focus:border-purple-400 focus:outline-none sm:min-w-[230px]"
          >
            <option value="all" className="bg-[#0a0a10] text-white">
              All Roles
            </option>
            {roleOptions.map((role) => (
              <option key={role.key} value={role.key} className="bg-[#0a0a10] text-white">
                {role.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
        </div>
      </div>

      {candidates.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <p className="text-sm text-slate-300">
            No candidates screened for{' '}
            <strong className="font-semibold text-white">{activeRoleLabel}</strong> yet.
          </p>
          <button
            type="button"
            onClick={() => handleRoleChange('all')}
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-purple-400/40 hover:text-white"
          >
            Show All Roles
          </button>
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          {/* Mobile card list (no horizontal scrolling on phones) */}
          <div className="divide-y divide-border/70 md:hidden">
            {candidates.map((candidate) => (
              <article key={candidate.screening_id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-strong bg-canvas text-xs font-bold text-slate-300 tabular-nums">
                      {candidate.rank}
                    </span>
                    <div className="min-w-0">
                      <Link
                        to={`/screenings/${candidate.screening_id}`}
                        className="block truncate text-sm font-semibold text-white hover:text-accent-soft"
                      >
                        {candidate.resume_filename}
                      </Link>
                      <p className="text-xs text-slate-400">{candidate.verdict}</p>
                    </div>
                  </div>
                  <ScorePill score={candidate.score} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-medium text-slate-200">
                    {candidate.job_title}
                  </span>
                  <span className="tabular-nums">
                    <span className="text-emerald-300">{candidate.met_count} met</span>
                    <span className="text-slate-500"> · </span>
                    <span className="text-amber-300">{candidate.partial_count} partial</span>
                    <span className="text-slate-500"> · </span>
                    <span className="text-rose-300">{candidate.missing_count} missing</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setViewingResume({
                        id: candidate.screening_id,
                        filename: candidate.resume_filename,
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs font-medium text-purple-300"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume
                  </button>
                  <Link
                    to={`/screenings/${candidate.screening_id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs font-medium text-slate-200"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-border bg-canvas/50 text-xs font-medium uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Match Score</th>
                  <th className="px-5 py-3.5">Requirements</th>
                  <th className="px-5 py-3.5">Quotes</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {candidates.map((candidate) => (
                  <tr
                    key={candidate.screening_id}
                    className="transition-colors hover:bg-surface-elevated/50"
                  >
                    <td className="px-5 py-4 tabular-nums">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-strong bg-canvas text-xs font-bold text-slate-300">
                        {candidate.rank}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-white">
                      <Link
                        to={`/screenings/${candidate.screening_id}`}
                        className="hover:text-accent-soft hover:underline"
                      >
                        {candidate.resume_filename}
                      </Link>
                      <p className="text-xs font-normal text-slate-400">{candidate.verdict}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-slate-200">
                        {candidate.job_title}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <ScorePill score={candidate.score} />
                        <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-canvas sm:block">
                          <div
                            className="brand-gradient-bg bar-grow h-full rounded-full transition-all"
                            style={{ width: `${Math.max(0, Math.min(100, candidate.score))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs tabular-nums">
                      <span className="text-emerald-300">{candidate.met_count} met</span>
                      <span className="text-slate-500"> · </span>
                      <span className="text-amber-300">{candidate.partial_count} partial</span>
                      <span className="text-slate-500"> · </span>
                      <span className="text-rose-300">{candidate.missing_count} missing</span>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {candidate.unverified_quote_count === 0 ? (
                        <span className="text-emerald-300">All verified</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {candidate.unverified_quote_count} flagged
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          title="View resume PDF"
                          aria-label={`View resume ${candidate.resume_filename}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setViewingResume({
                              id: candidate.screening_id,
                              filename: candidate.resume_filename,
                            });
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-2.5 py-1.5 text-xs font-medium text-purple-300 transition-colors hover:border-purple-400/50 hover:bg-purple-500/15 hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resume</span>
                        </button>
                        <Link
                          to={`/screenings/${candidate.screening_id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-surface-elevated hover:text-white"
                        >
                          Open
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ResumeModal
        screeningId={viewingResume?.id ?? null}
        filename={viewingResume?.filename ?? ''}
        onClose={() => setViewingResume(null)}
      />
    </div>
  );
}
