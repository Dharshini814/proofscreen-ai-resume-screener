import { Check, Copy, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import type { InterviewQuestion } from '../types/api';
import { DifficultyBadge } from './StatusBadges';

interface InterviewQuestionsProps {
  questions: InterviewQuestion[];
}

export function InterviewQuestions({ questions }: InterviewQuestionsProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopy = async (text: string, index: number | 'all') => {
    try {
      await navigator.clipboard.writeText(text);
      if (index === 'all') {
        setCopiedAll(true);
        window.setTimeout(() => setCopiedAll(false), 1800);
      } else {
        setCopiedIndex(index);
        window.setTimeout(() => setCopiedIndex(null), 1800);
      }
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  if (questions.length === 0) {
    return (
      <section aria-labelledby="questions-heading" className="surface-card p-6">
        <h2 id="questions-heading" className="text-lg font-semibold text-white">
          Suggested Interview Questions
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          No targeted follow-up questions were generated for this screening.
        </p>
      </section>
    );
  }

  const copyAllText = questions
    .map(
      (q, i) =>
        `${i + 1}. [${q.target_gap}] (${q.difficulty})\n   ${q.question}\n   Listen for: ${q.what_to_listen_for}`,
    )
    .join('\n\n');

  return (
    <section aria-labelledby="questions-heading" className="surface-card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="h-5 w-5 text-accent-soft" aria-hidden="true" />
          <div>
            <h2 id="questions-heading" className="text-lg font-semibold text-white">
              Suggested Interview Questions
            </h2>
            <p className="text-xs text-slate-400">
              Tailored from the candidate&apos;s skill gaps to focus your next conversation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy(copyAllText, 'all')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-surface-elevated hover:text-white"
        >
          {copiedAll ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Copied all
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy all
            </>
          )}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {questions.map((item, idx) => (
          <article
            key={`${item.target_gap}-${idx}`}
            className="flex flex-col rounded-xl border border-white/[0.07] bg-canvas/60 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple-400/35 hover:shadow-[0_10px_28px_-12px_rgba(139,92,246,0.3)]"
          >
            <div className="mb-2.5 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <DifficultyBadge difficulty={item.difficulty} />
                <span className="text-xs text-slate-400">Gap: {item.target_gap}</span>
              </div>
              <button
                type="button"
                aria-label={`Copy question ${idx + 1}`}
                onClick={() => void handleCopy(item.question, idx)}
                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-surface-elevated hover:text-white"
              >
                {copiedIndex === idx ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="text-sm font-medium leading-relaxed text-white">{item.question}</p>

            <p className="mt-3 border-t border-border/70 pt-2.5 text-xs leading-relaxed text-slate-300">
              <span className="font-semibold text-slate-200">What to listen for:</span>{' '}
              {item.what_to_listen_for}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
