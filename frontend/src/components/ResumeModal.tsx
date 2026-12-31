import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getScreeningResumeUrl } from '../api/client';

interface ResumeModalProps {
  screeningId: string | null;
  filename: string;
  onClose: () => void;
}

/**
 * Full-height inline PDF viewer modal rendered via portal onto document.body so it
 * always sits above the fixed navbar and keeps the Close button clearly visible.
 */
export function ResumeModal({ screeningId, filename, onClose }: ResumeModalProps) {
  useEffect(() => {
    if (!screeningId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [screeningId, onClose]);

  if (!screeningId) return null;

  const pdfUrl = getScreeningResumeUrl(screeningId);
  // Fit-width parameter gives Chrome/Edge PDF viewer a clean default framing.
  const viewerUrl = `${pdfUrl}#view=FitH`;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      onClick={onClose}
    >
      <div
        className="flex h-[calc(100dvh-1rem)] max-h-[880px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a0a10] shadow-2xl sm:h-[calc(100dvh-3rem)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal Header — always visible above the navbar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#101018] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-400/30 bg-purple-500/15 text-purple-300">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="resume-modal-title"
              className="truncate font-display text-sm font-bold text-white sm:text-base"
            >
              {filename}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-purple-400/40 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Open tab</span>
            </a>
            <a
              href={pdfUrl}
              download={filename}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-purple-400/40 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </a>
            <button
              type="button"
              aria-label="Close resume viewer"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:border-rose-400/50 hover:bg-rose-500/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Embedded PDF Viewer */}
        <div className="relative min-h-0 flex-1 bg-[#1a1a24]">
          <iframe
            key={screeningId}
            src={viewerUrl}
            title={`Resume preview: ${filename}`}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
