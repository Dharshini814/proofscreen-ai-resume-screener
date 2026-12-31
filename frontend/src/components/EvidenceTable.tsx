import { ChevronDown, ChevronUp, Quote } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { RequirementImportance, RequirementResult, RequirementStatus } from '../types/api';
import { ImportanceBadge, QuoteVerificationBadge, RequirementStatusBadge } from './StatusBadges';

interface EvidenceTableProps {
  requirements: RequirementResult[];
}

export function EvidenceTable({ requirements }: EvidenceTableProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | RequirementStatus>('all');
  const [importanceFilter, setImportanceFilter] = useState<'all' | RequirementImportance>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const filtered = useMemo(() => {
    return requirements.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (importanceFilter !== 'all' && item.importance !== importanceFilter) return false;
      return true;
    });
  }, [requirements, statusFilter, importanceFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filterBtnClass = (active: boolean) =>
    [
      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
      active
        ? 'bg-accent/20 text-accent-soft ring-1 ring-inset ring-accent/40'
        : 'bg-canvas/70 text-slate-300 hover:bg-surface-elevated hover:text-white',
    ].join(' ');

  return (
    <section aria-labelledby="evidence-heading" className="surface-card overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="evidence-heading" className="text-lg font-semibold text-white">
            Requirement-by-Requirement Evidence
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Every quote is checked against the redacted resume text by the backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
            {(['all', 'met', 'partial', 'missing'] as const).map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
                className={filterBtnClass(statusFilter === val)}
              >
                {val === 'all' ? 'All' : val.charAt(0).toUpperCase() + val.slice(1)}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by requirement importance"
            value={importanceFilter}
            onChange={(event) =>
              setImportanceFilter(event.target.value as 'all' | RequirementImportance)
            }
            className="rounded-lg border border-border-strong bg-canvas px-2.5 py-1.5 text-xs text-slate-200 focus:border-accent"
          >
            <option value="all">All priorities</option>
            <option value="must_have">Must-have</option>
            <option value="nice_to_have">Nice-to-have</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-400">
          No requirements match the selected filters.
        </div>
      ) : (
        <div className="divide-y divide-border/80">
          {filtered.map((req) => {
            const isExpanded = expandedIds.has(req.id);
            const hasQuote = Boolean(req.evidence_quote);
            const accentStripe = !req.quote_verified
              ? 'border-l-amber-400'
              : req.status === 'met'
                ? 'border-l-emerald-400/80'
                : req.status === 'partial'
                  ? 'border-l-amber-400/70'
                  : 'border-l-rose-400/75';
            return (
              <article
                key={req.id}
                className={`border-l-[3px] ${accentStripe} px-5 py-5 transition-colors hover:bg-white/[0.025] sm:px-6`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ImportanceBadge importance={req.importance} />
                      <RequirementStatusBadge status={req.status} />
                    </div>

                    <p className="text-sm font-medium text-white sm:text-[15px]">
                      {req.requirement_text}
                    </p>

                    {hasQuote ? (
                      <blockquote
                        className={[
                          'rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed',
                          req.quote_verified
                            ? 'border-border-strong bg-canvas/70 text-slate-200'
                            : 'border-amber-400/35 bg-amber-400/5 text-amber-100',
                        ].join(' ')}
                      >
                        <div className="flex items-start gap-2">
                          <Quote
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span>{req.evidence_quote}</span>
                        </div>
                      </blockquote>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <QuoteVerificationBadge
                        verified={req.quote_verified}
                        status={req.status}
                        hasQuote={hasQuote}
                      />
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpand(req.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-white"
                      >
                        {isExpanded ? (
                          <>
                            Hide reasoning
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            Show reasoning
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>

                    {isExpanded ? (
                      <p className="animate-fade-in rounded-lg border border-white/5 bg-canvas/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                        {req.reasoning}
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
