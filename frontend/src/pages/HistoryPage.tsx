import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSearch,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useDeleteScreeningMutation, useScreeningsQuery } from '../api/queries';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NoticeBanner } from '../components/NoticeBanner';
import { ResumeModal } from '../components/ResumeModal';
import { ScorePill } from '../components/StatusBadges';
import type { ScreeningListItem } from '../types/api';

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HistoryPage() {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { data, isLoading, error, isFetching } = useScreeningsQuery(page, pageSize);
  const deleteMutation = useDeleteScreeningMutation();
  const [pendingDelete, setPendingDelete] = useState<ScreeningListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [viewingResume, setViewingResume] = useState<{ id: string; filename: string } | null>(null);

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    setDeleteError(null);
    deleteMutation.mutate(pendingDelete.id, {
      onSuccess: () => {
        setPendingDelete(null);
        // Step back if we deleted the last remaining item on a page beyond page 1.
        if (data && data.items.length === 1 && page > 1) {
          setPage((p) => p - 1);
        }
      },
      onError: (err) => {
        setPendingDelete(null);
        setDeleteError(err instanceof ApiError ? err.message : 'Failed to delete screening.');
      },
    });
  };

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Screening History
          </h1>
        </div>

        <Link
          to="/screen"
          className="brand-gradient-bg btn-sheen inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Screening
        </Link>
      </div>

      {deleteError ? <NoticeBanner variant="error">{deleteError}</NoticeBanner> : null}

      {isLoading ? (
        <div className="surface-card flex flex-col items-center justify-center gap-3 py-20 text-slate-300">
          <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
          <p className="text-sm">Loading history…</p>
        </div>
      ) : error ? (
        <NoticeBanner variant="error" title="Could not load history">
          {error instanceof ApiError ? error.message : 'Please check your connection and retry.'}
        </NoticeBanner>
      ) : !data || data.items.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-6 py-20 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface-elevated text-accent-soft">
            <FileSearch className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-semibold text-white">No screenings yet</h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-400">
            Upload your first sample PDF resume and job description to see evidence-based scores
            here.
          </p>
          <Link
            to="/screen"
            className="brand-gradient-bg mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Run First Screening
          </Link>
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          {/* Mobile card list (no horizontal scrolling on phones) */}
          <div className="divide-y divide-border/70 md:hidden">
            {data.items.map((item) => (
              <article key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/screenings/${item.id}`}
                      className="block truncate text-sm font-semibold text-white hover:text-accent-soft"
                    >
                      {item.job_title}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="truncate">{item.resume_filename}</span>
                      {item.unverified_quote_count > 0 ? (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-amber-300">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          {item.unverified_quote_count}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <ScorePill score={item.score} />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{item.verdict}</span>
                  <span className="tabular-nums">{formatShortDate(item.created_at)}</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setViewingResume({ id: item.id, filename: item.resume_filename })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs font-medium text-purple-300"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume
                  </button>
                  <Link
                    to={`/screenings/${item.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3 py-2 text-xs font-medium text-slate-200"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete screening for ${item.resume_filename}`}
                    onClick={() => setPendingDelete(item)}
                    className="inline-flex items-center justify-center rounded-lg border border-border-strong bg-canvas p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-canvas/50 text-xs font-medium uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Resume</th>
                  <th className="px-5 py-3.5">Score</th>
                  <th className="px-5 py-3.5">Verdict</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-surface-elevated/50">
                    <td className="px-5 py-4 font-medium text-white">
                      <Link
                        to={`/screenings/${item.id}`}
                        className="hover:text-accent-soft hover:underline"
                      >
                        {item.job_title}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      <div className="flex items-center gap-2">
                        <span className="max-w-[200px] truncate">{item.resume_filename}</span>
                        {item.unverified_quote_count > 0 ? (
                          <span
                            title={`${item.unverified_quote_count} unverified quote(s)`}
                            className="inline-flex items-center gap-0.5 text-xs text-amber-300"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.unverified_quote_count}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <ScorePill score={item.score} />
                        <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.06] sm:block">
                          <div
                            className="brand-gradient-bg bar-grow h-full rounded-full"
                            style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-300">{item.verdict}</td>
                    <td className="px-5 py-4 text-xs text-slate-400 tabular-nums">
                      {formatShortDate(item.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          title="View resume PDF"
                          aria-label={`View resume ${item.resume_filename}`}
                          onClick={() =>
                            setViewingResume({ id: item.id, filename: item.resume_filename })
                          }
                          className="rounded-lg p-1.5 text-purple-300 transition-colors hover:bg-purple-500/15 hover:text-white"
                        >
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <Link
                          to={`/screenings/${item.id}`}
                          aria-label={`View result for ${item.resume_filename}`}
                          className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-surface-elevated hover:text-white"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          to="/ranking"
                          aria-label={`View ranking for ${item.job_title}`}
                          title="View candidate ranking"
                          className="rounded-lg p-1.5 text-accent-soft transition-colors hover:bg-accent/15 hover:text-white"
                        >
                          <Trophy className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete screening for ${item.resume_filename}`}
                          onClick={() => setPendingDelete(item)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 text-xs text-slate-400 sm:px-5">
            <span className="tabular-nums">
              Showing page <strong className="text-slate-200">{data.page}</strong> of{' '}
              <strong className="text-slate-200">{Math.max(1, data.total_pages)}</strong> ·{' '}
              {data.total} total
              {isFetching ? ' · Updating…' : ''}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-canvas px-2.5 py-1.5 font-medium text-slate-200 transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-canvas px-2.5 py-1.5 font-medium text-slate-200 transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete screening?"
        description={
          pendingDelete
            ? `This will permanently remove the screening for "${pendingDelete.resume_filename}" against "${pendingDelete.job_title}".`
            : ''
        }
        isBusy={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <ResumeModal
        screeningId={viewingResume?.id ?? null}
        filename={viewingResume?.filename ?? ''}
        onClose={() => setViewingResume(null)}
      />
    </div>
  );
}
