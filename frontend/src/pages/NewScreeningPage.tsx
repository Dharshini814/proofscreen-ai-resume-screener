import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useCreateScreeningMutation } from '../api/queries';
import { DropZone } from '../components/DropZone';
import { NoticeBanner } from '../components/NoticeBanner';
import { ScreeningProgress } from '../components/ScreeningProgress';

const MIN_JD_LENGTH = 30;
const MAX_JD_LENGTH = 30_000;

interface SampleJD {
  label: string;
  title: string;
  description: string;
}

const SAMPLE_JDS: SampleJD[] = [
  {
    label: 'Software Developer',
    title: 'Software Developer',
    description: `• Design & Build: Write clean, modular code for web, backend, or distributed services.
• APIs & Integrations: Build and integrate RESTful APIs, relational databases, and third-party services.
• Testing & Quality: Write unit and integration tests, participate in code reviews, and debug production issues.
• Deployment & Operations: Support CI/CD pipelines, cloud deployments, monitoring, and security updates.
• Collaboration & Docs (nice to have): Translate requirements into technical specs and architecture notes.`,
  },
  {
    label: 'Frontend Engineer',
    title: 'Frontend Engineer',
    description: `• Modern UI Development: Build responsive, accessible web interfaces using React and TypeScript.
• Styling & Design Systems: Craft clean layouts with Tailwind CSS, reusable components, and smooth transitions.
• API Integration: Manage server state, caching, loading, and error states cleanly with REST APIs.
• Code Quality: Maintain strict TypeScript typing, linting, formatting, and component tests.
• Performance (nice to have): Optimize bundle size, rendering speed, and Core Web Vitals.`,
  },
  {
    label: 'Data Analyst',
    title: 'Data Analyst',
    description: `• SQL & Data Modeling: Query, clean, and transform structured datasets using SQL and relational databases.
• Analytics & Reporting: Build clear dashboards, KPI trackers, and executive summaries for stakeholders.
• Statistical Analysis: Identify trends, anomalies, and actionable insights from business metrics.
• Automation: Automate recurring data pipelines and reporting workflows using scripts.
• Cloud BI Tools (nice to have): Experience with modern BI platforms and cloud data warehouses.`,
  },
];

export function NewScreeningPage() {
  const navigate = useNavigate();
  const mutation = useCreateScreeningMutation();

  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [activeSample, setActiveSample] = useState<string | null>(null);

  const jdLength = jobDescription.trim().length;
  const hasFile = file !== null;
  const hasValidJd = jdLength >= MIN_JD_LENGTH && jdLength <= MAX_JD_LENGTH;
  const isReady = hasFile && hasValidJd;

  const handleFileSelect = (nextFile: File | null, errorMessage?: string) => {
    setFile(nextFile);
    setFormError(errorMessage ?? null);
  };

  const applySampleJd = (sample: SampleJD) => {
    setJobTitle(sample.title);
    setJobDescription(sample.description);
    setActiveSample(sample.label);
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!file) {
      setFormError('Please upload a sample PDF resume before screening.');
      return;
    }
    if (jdLength < MIN_JD_LENGTH) {
      setFormError(`Please paste at least ${MIN_JD_LENGTH} characters for the job description.`);
      return;
    }
    if (jdLength > MAX_JD_LENGTH) {
      setFormError(`Job description exceeds ${MAX_JD_LENGTH.toLocaleString()} characters.`);
      return;
    }

    mutation.mutate(
      { file, jobDescription, jobTitle: jobTitle.trim() || undefined },
      {
        onSuccess: (result) => {
          navigate(`/screenings/${result.id}`);
        },
        onError: (err) => {
          setFormError(
            err instanceof ApiError
              ? err.message
              : 'Something went wrong while screening. Please try again.',
          );
        },
      },
    );
  };

  if (mutation.isPending) {
    return (
      <div className="py-12">
        <ScreeningProgress />
      </div>
    );
  }

  const steps = [
    { id: 1, label: 'Upload PDF', done: hasFile },
    { id: 2, label: 'Job Description', done: hasValidJd },
    { id: 3, label: 'Ready to Screen', done: isReady },
  ] as const;

  return (
    <div className="page-enter relative mx-auto max-w-3xl space-y-8">
      {/* Subtle rotating aurora behind header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-fuchsia-600/15 blur-[110px]"
      />

      {/* Crisp balanced header */}
      <section className="space-y-4 text-center">
        <div className="ai-pulse-ring mx-auto inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-white/[0.03] px-3.5 py-1 text-xs font-semibold text-purple-200 backdrop-blur-xl">
          <Sparkles className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
          <span>New Screening Workspace</span>
        </div>

        <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
          Screen Every Resume{' '}
          <span className="brand-gradient-text sm:whitespace-nowrap">With Proof</span>
        </h1>

        <p className="mx-auto max-w-xl text-sm font-light leading-relaxed text-slate-300 sm:text-base">
          Upload a sample PDF and paste a role description for a transparent, quote-verified match
          score.
        </p>

        {/* Live animated readiness stepper */}
        <ol
          aria-label="Screening readiness steps"
          className="mx-auto flex max-w-xl items-center justify-center gap-2 pt-2 sm:gap-3"
        >
          {steps.map((step, idx) => (
            <li key={step.id} className="flex items-center gap-2 sm:gap-3">
              <div
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-300',
                  step.done
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.18)]'
                    : step.id === 3 && !isReady
                      ? 'border-white/10 bg-white/[0.02] text-slate-500'
                      : 'border-white/15 bg-white/[0.04] text-slate-300',
                ].join(' ')}
              >
                {step.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold">
                    {step.id}
                  </span>
                )}
                <span className="hidden sm:inline">{step.label}</span>
              </div>

              {idx < steps.length - 1 ? (
                <div className="h-[2px] w-6 overflow-hidden rounded-full bg-white/10 sm:w-10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-blue-400 transition-all duration-500"
                    style={{ width: step.done ? '100%' : '0%' }}
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {/* Centered Screening Form wrapped in subtle gradient border */}
      <div className="rounded-[1.6rem] bg-gradient-to-b from-white/15 via-purple-500/20 to-white/5 p-[1px] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-[1.55rem] bg-[#0a0a10]/95 p-4 backdrop-blur-xl sm:p-8"
        >
            {formError ? (
              <NoticeBanner variant="error" title="Could not start screening">
                {formError}
              </NoticeBanner>
            ) : null}

            {/* Resume upload */}
            <div className="space-y-2.5">
              <label htmlFor="resume-upload" className="block text-sm font-semibold text-white">
                Resume (PDF) <span className="text-rose-400">*</span>
              </label>
              <DropZone file={file} onFileSelect={handleFileSelect} disabled={mutation.isPending} />
            </div>

            {/* Optional role title */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="job-title" className="block text-sm font-semibold text-white">
                  Job title <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <span className="text-xs text-slate-500">Auto-detected if blank</span>
              </div>
              <input
                id="job-title"
                type="text"
                maxLength={200}
                value={jobTitle}
                onChange={(event) => {
                  setJobTitle(event.target.value);
                  setActiveSample(null);
                }}
                placeholder="e.g., Software Developer, Product Analyst"
                className="w-full rounded-xl border border-white/10 bg-[#050508]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-all focus:border-purple-400/70 focus:shadow-[0_0_0_3px_rgba(139,92,246,0.16)] focus:outline-none"
              />
            </div>

            {/* Job description textarea + 1-click sample presets */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="job-description" className="block text-sm font-semibold text-white">
                  Job description <span className="text-rose-400">*</span>
                </label>
                <span
                  className={`text-xs font-medium tabular-nums ${
                    hasValidJd ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {hasValidJd ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {jdLength.toLocaleString()} chars ready
                    </span>
                  ) : (
                    `${jdLength} / ${MIN_JD_LENGTH} min chars`
                  )}
                </span>
              </div>

              {/* 1-click sample role presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500">Try a sample:</span>
                {SAMPLE_JDS.map((sample) => {
                  const selected = activeSample === sample.label;
                  return (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => applySampleJd(sample)}
                      className={[
                        'rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-200',
                        selected
                          ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-purple-400/40 hover:bg-purple-500/10 hover:text-white',
                      ].join(' ')}
                    >
                      {sample.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                id="job-description"
                rows={7}
                value={jobDescription}
                onChange={(event) => {
                  setJobDescription(event.target.value);
                  setActiveSample(null);
                  if (formError) setFormError(null);
                }}
                placeholder="Paste the full job description including required and preferred qualifications…"
                className="w-full resize-y rounded-xl border border-white/10 bg-[#050508]/90 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-slate-500 transition-all focus:border-purple-400/70 focus:shadow-[0_0_0_3px_rgba(139,92,246,0.16)] focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={mutation.isPending}
                className={[
                  'btn-gradient btn-sheen group inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60',
                  isReady ? 'ai-pulse-ring shadow-[0_0_32px_rgba(139,92,246,0.5)]' : '',
                ].join(' ')}
              >
                <span>Screen Resume</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </div>
          </form>
        </div>
    </div>
  );
}
