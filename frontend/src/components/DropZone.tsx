import { FileText, Upload, X } from 'lucide-react';
import { useRef, useState, type DragEvent, type KeyboardEvent } from 'react';

const MAX_BYTES = 5 * 1024 * 1024;

interface DropZoneProps {
  file: File | null;
  onFileSelect: (file: File | null, errorMessage?: string) => void;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DropZone({ file, onFileSelect, disabled = false }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndEmit = (candidate: File | null) => {
    if (!candidate) return;
    if (candidate.size === 0) {
      onFileSelect(null, 'The selected file is empty. Please choose a valid PDF resume.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      onFileSelect(null, 'File exceeds the 5 MB limit. Please upload a smaller PDF.');
      return;
    }
    const looksLikePdf =
      candidate.type === 'application/pdf' || candidate.name.toLowerCase().endsWith('.pdf');
    if (!looksLikePdf) {
      onFileSelect(null, 'Please select a PDF file (.pdf). Other formats are not supported.');
      return;
    }
    onFileSelect(candidate);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files.item(0);
    validateAndEmit(dropped);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        id="resume-upload"
        type="file"
        accept="application/pdf,.pdf"
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          validateAndEmit(event.target.files?.item(0) ?? null);
          event.target.value = '';
        }}
      />

      {file ? (
        <div className="animate-fade-in relative flex items-center justify-between gap-4 overflow-hidden rounded-xl border border-emerald-400/35 bg-emerald-500/[0.07] px-4 py-4">
          <div
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-300/10 to-transparent"
          />
          <div className="relative z-10 flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="flex items-center gap-1.5 text-xs text-emerald-200/90 tabular-nums">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                {formatFileSize(file.size)} · Ready to screen
              </p>
            </div>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-surface-elevated hover:text-white disabled:opacity-50"
            >
              Replace
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-label="Remove selected resume"
              onClick={() => onFileSelect(null)}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-surface-elevated hover:text-white disabled:opacity-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Upload resume PDF by dragging and dropping or pressing Enter"
          aria-disabled={disabled}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={handleKeyDown}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={[
            'group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300',
            isDragging
              ? 'dropzone-active scale-[1.01] border-accent bg-accent/15'
              : 'border-border-strong bg-canvas/60 hover:border-accent/60 hover:bg-surface-elevated/60',
            disabled ? 'cursor-not-allowed opacity-60' : '',
          ].join(' ')}
        >
          <span
            className={[
              'mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface-elevated text-accent-soft transition-all duration-300',
              isDragging
                ? '-translate-y-1 scale-110 border-accent'
                : 'group-hover:-translate-y-0.5 group-hover:scale-105',
            ].join(' ')}
          >
            <Upload className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-white">
            Drop a sample PDF resume here, or{' '}
            <span className="text-accent-soft underline underline-offset-4">browse files</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Text-based PDF only · Max 5 MB · No scanned images or password-locked files
          </p>
        </div>
      )}
    </div>
  );
}
