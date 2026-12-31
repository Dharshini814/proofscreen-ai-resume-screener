import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  EyeOff,
  FileUp,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/Reveal';
import { ScoreRing } from '../components/ScoreRing';
import { SpotlightCard } from '../components/SpotlightCard';

const STEPS = [
  {
    num: '01',
    title: 'Upload PDF & Job Description',
    desc: 'Drop a sample text-based PDF (max 5 MB) and paste the role description. Invalid, encrypted, or scanned files are caught immediately.',
    icon: FileUp,
    accent: 'text-blue-400',
    badge: 'bg-blue-500',
    glow: 'group-hover:border-blue-500/50 group-hover:shadow-[0_0_32px_rgba(59,130,246,0.28)]',
  },
  {
    num: '02',
    title: 'Redact & Verify Evidence',
    desc: 'Detectable personal details are masked before AI review. Every requirement gets a status and a supporting quote checked verbatim.',
    icon: Cpu,
    accent: 'text-purple-400',
    badge: 'bg-purple-500',
    glow: 'group-hover:border-purple-500/50 group-hover:shadow-[0_0_32px_rgba(168,85,247,0.28)]',
  },
  {
    num: '03',
    title: 'Score, Interview & Rank',
    desc: 'Review the exact point breakdown, copy gap-driven interview questions, and rank multiple candidates screened for the same role.',
    icon: Trophy,
    accent: 'text-emerald-400',
    badge: 'bg-emerald-500',
    glow: 'group-hover:border-emerald-500/50 group-hover:shadow-[0_0_32px_rgba(52,211,153,0.28)]',
  },
] as const;

const RANK_PREVIEW = [
  { rank: '#1', name: 'sample_candidate_a.pdf', score: 92 },
  { rank: '#2', name: 'sample_candidate_b.pdf', score: 86 },
  { rank: '#3', name: 'sample_candidate_c.pdf', score: 64 },
] as const;

export function LandingPage() {
  const [scanMode, setScanMode] = useState<'verified' | 'flagged'>('verified');

  return (
    <div className="relative overflow-x-clip">
      {/* --- 1. HERO --- */}
      <section className="relative flex min-h-[calc(100dvh-5rem)] items-center px-4 py-10 sm:px-6 sm:py-14 lg:py-20">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr,0.95fr] lg:gap-12">
          {/* Left: Clean AI headline & CTAs */}
          <div className="z-20 flex flex-col gap-6 text-center sm:gap-7 lg:text-left">
            <div className="hero-enter ai-pulse-ring mx-auto inline-flex w-fit items-center gap-2 rounded-full border border-purple-400/30 bg-white/[0.03] px-4 py-1.5 backdrop-blur-xl lg:mx-0">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-wide text-purple-200">
                AI Resume Intelligence
              </span>
            </div>

            <h1 className="hero-enter-1 font-display text-[2.35rem] font-black leading-[1.05] tracking-tight text-white min-[420px]:text-5xl sm:text-6xl lg:text-[4.8rem]">
              Hire on evidence.
              <br />
              <span className="animate-text-shimmer bg-gradient-to-r from-blue-400 via-fuchsia-400 to-blue-400 bg-[length:200%_auto] bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(168,85,247,0.38)]">
                Never guesswork.
              </span>
            </h1>

            <p className="hero-enter-2 mx-auto max-w-lg text-base font-light leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
              Upload a sample resume and job description to get a transparent match score where
              every judgement is backed by a verified quote from the CV.
            </p>

            <div className="hero-enter-3 flex flex-col items-center justify-center gap-4 pt-1 sm:flex-row lg:justify-start">
              <Link
                to="/screen"
                className="btn-gradient btn-sheen group inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-8px_rgba(139,92,246,0.8)] sm:w-auto sm:text-base"
              >
                <span>Start Screening</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#features"
                className="spotlight-card inline-flex w-full items-center justify-center rounded-full px-7 py-4 text-sm font-semibold text-slate-200 transition-all duration-300 hover:-translate-y-0.5 hover:text-white sm:w-auto sm:text-base"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Right: 3D Laser-Scanning Resume Card */}
          <div className="hero-enter-2 perspective-1000 relative z-10 mx-auto w-full max-w-md lg:max-w-none lg:pl-6">
            <div aria-hidden="true" className="ai-orbit-ring" />

            <div className="animate-float spotlight-card absolute -left-4 top-8 z-30 hidden items-center gap-2.5 rounded-2xl border-emerald-500/30 bg-[#05050a]/90 px-4 py-2.5 shadow-2xl sm:flex">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">Quote Verified</span>
            </div>

            <div className="animate-float-delayed spotlight-card absolute -right-3 bottom-12 z-30 hidden items-center gap-2.5 rounded-2xl border-purple-500/30 bg-[#05050a]/90 px-4 py-2.5 shadow-2xl sm:flex">
              <EyeOff className="h-4 w-4 text-purple-300" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">PII Masked</span>
            </div>

            <div className="hero-mockup-3d spotlight-card relative z-20 border-white/10 p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.7)]">
              <div className="overflow-hidden rounded-[1.15rem] bg-[#09090f]">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#101018] px-4 py-3">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <span className="font-mono text-[10px] tracking-wider text-slate-400">
                    candidate_resume.pdf
                  </span>
                  <div className="flex gap-0.5 rounded-full border border-white/10 bg-[#050508] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setScanMode('verified')}
                      className={[
                        'rounded-full px-2.5 py-0.5 font-medium transition-colors',
                        scanMode === 'verified'
                          ? 'bg-blue-500/25 text-blue-200'
                          : 'text-slate-500 hover:text-slate-300',
                      ].join(' ')}
                    >
                      Match
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanMode('flagged')}
                      className={[
                        'rounded-full px-2.5 py-0.5 font-medium transition-colors',
                        scanMode === 'flagged'
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'text-slate-500 hover:text-slate-300',
                      ].join(' ')}
                    >
                      Flag
                    </button>
                  </div>
                </div>

                <div className="relative min-h-[390px] overflow-hidden bg-gradient-to-b from-[#0a0a11] to-[#050509] p-6">
                  <div aria-hidden="true" className="laser-scanner" />

                  <div key={scanMode} className="animate-fade-in relative z-10 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                        <User className="h-6 w-6 text-slate-400" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-white">
                          Senior Product Lead
                        </p>
                        <p className="font-mono text-[10px] text-purple-300/90">[NAME_REDACTED]</p>
                      </div>
                      <span
                        className={[
                          'rounded-xl border px-3 py-1 font-display text-sm font-bold tabular-nums',
                          scanMode === 'verified'
                            ? 'border-blue-400/35 bg-blue-500/15 text-blue-100'
                            : 'border-amber-400/35 bg-amber-500/15 text-amber-200',
                        ].join(' ')}
                      >
                        {scanMode === 'verified' ? '86%' : '57%'}
                      </span>
                    </div>

                    <div className="space-y-2 border-l border-white/10 pl-4">
                      <div className="relative h-2 w-1/3 overflow-hidden rounded bg-white/10">
                        <div className="animate-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                      </div>
                      <div className="h-1.5 w-full rounded bg-white/[0.06]" />
                      <div className="h-1.5 w-5/6 rounded bg-white/[0.06]" />
                      <div className="h-1.5 w-2/3 rounded bg-white/[0.06]" />
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] text-slate-300">
                          <span>Leadership & Delivery</span>
                          <span className="font-mono text-emerald-300">Met</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-400 to-emerald-400 transition-all duration-500"
                            style={{ width: scanMode === 'verified' ? '100%' : '55%' }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] text-slate-300">
                          <span>Strategy & Execution</span>
                          <span
                            className={[
                              'font-mono',
                              scanMode === 'verified' ? 'text-emerald-300' : 'text-amber-300',
                            ].join(' ')}
                          >
                            {scanMode === 'verified' ? 'Met' : 'Flagged'}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={[
                              'h-full rounded-full transition-all duration-500',
                              scanMode === 'verified'
                                ? 'w-full bg-gradient-to-r from-blue-400 to-purple-400'
                                : 'w-2/3 bg-gradient-to-r from-amber-400 to-rose-400',
                            ].join(' ')}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className={[
                        'rounded-xl border p-4',
                        scanMode === 'verified'
                          ? 'border-purple-400/30 bg-purple-500/[0.06]'
                          : 'border-amber-400/35 bg-amber-500/[0.06]',
                      ].join(' ')}
                    >
                      <p className="text-xs leading-relaxed text-slate-200">
                        {scanMode === 'verified'
                          ? '“Led cross-functional launches reaching 120K users.”'
                          : '“Directed global operations across 14 regions.”'}
                      </p>
                      <div className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px]">
                        {scanMode === 'verified' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified in resume
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Unverified quote flagged
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 2. TRUST METRICS BAR --- */}
      <section className="border-y border-white/[0.06] bg-[#050508]/80 px-6 py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-white/[0.06] text-center md:grid-cols-4 md:divide-x md:divide-y-0">
          <Reveal className="px-4 py-4 md:py-2">
            <p className="font-display text-3xl font-black text-white">Weighted</p>
            <p className="mt-1 text-[11px] uppercase tracking-widest text-slate-400">
              Priority Scoring
            </p>
          </Reveal>
          <Reveal delayMs={70} className="px-4 py-4 md:py-2">
            <p className="font-display text-3xl font-black text-white tabular-nums">100%</p>
            <p className="mt-1 text-[11px] uppercase tracking-widest text-slate-400">
              Quote Verification
            </p>
          </Reveal>
          <Reveal delayMs={140} className="px-4 py-4 md:py-2">
            <p className="font-display text-3xl font-black text-white">Best-Effort</p>
            <p className="mt-1 text-[11px] uppercase tracking-widest text-slate-400">
              PII Redaction
            </p>
          </Reveal>
          <Reveal delayMs={210} className="px-4 py-4 md:py-2">
            <p className="font-display text-3xl font-black text-white tabular-nums">5 MB</p>
            <p className="mt-1 text-[11px] uppercase tracking-widest text-slate-400">
              Safe PDF Limit
            </p>
          </Reveal>
        </div>
      </section>

      {/* --- 3. ALL 5 STANDOUT FEATURES (CLEAN BENTO GRID) --- */}
      <section id="features" className="scroll-mt-20 px-6 py-24 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-14 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
              Platform Features
            </p>
            <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
              Everything you need to <span className="text-gradient">trust the shortlist</span>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm font-light text-slate-400 sm:text-base">
              Five core capabilities designed to make AI resume screening transparent, fair, and
              actionable for recruiters.
            </p>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Feature 1 — Large 2-col card: Verbatim Evidence & Quote Guard */}
            <Reveal className="md:col-span-2">
              <SpotlightCard className="flex h-full flex-col justify-between bg-[#0a0a0f]/85 p-7 sm:p-8">
                <div>
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                    <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    1. Evidence for Every Judgement
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                    Job requirements are extracted as{' '}
                    <strong className="text-slate-200">must-have</strong> or{' '}
                    <strong className="text-slate-200">nice-to-have</strong> and rated{' '}
                    <em>met</em>, <em>partial</em>, or <em>missing</em>. Every supporting quote is
                    checked verbatim against the resume—and flagged if it isn&apos;t really there.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-2.5 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Met
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-amber-200">
                    Partial
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-rose-200">
                    Missing
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-slate-300">
                    Must-have · Nice-to-have
                  </span>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Feature 2 — Explainable Weighted Score */}
            <Reveal delayMs={80}>
              <SpotlightCard className="flex h-full flex-col items-center justify-between bg-[#0a0a0f]/85 p-7 text-center">
                <div className="flex w-full items-center justify-center gap-2 text-blue-400">
                  <Scale className="h-5 w-5" aria-hidden="true" />
                  <span className="font-mono text-[10px] uppercase tracking-widest">
                    Feature 02
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="font-display text-xl font-bold text-white">2. AI Match Score</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Gemini generates a holistic 0–100% score from resume fit, paired with weighted
                    requirement coverage.
                  </p>
                </div>
                <div className="mt-5 flex flex-col items-center gap-2">
                  <ScoreRing score={86} verdict="Strong Match" size={118} />
                  <p className="font-mono text-[11px] text-slate-400">
                    Met · Partial · Missing
                  </p>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Feature 3 — Fairer Screening */}
            <Reveal delayMs={40}>
              <SpotlightCard className="flex h-full flex-col justify-between bg-[#0a0a0f]/85 p-7">
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    3. Fairer First Pass
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Removes detectable name, email, phone, address, age, gender, and photo details
                    before AI review. Clearly marked{' '}
                    <strong className="text-slate-200">best-effort</strong>.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2 font-mono text-[10px]">
                  <span className="rounded-lg border border-purple-400/25 bg-purple-500/10 px-2.5 py-1.5 text-purple-200">
                    [NAME_REDACTED]
                  </span>
                  <span className="rounded-lg border border-blue-400/25 bg-blue-500/10 px-2.5 py-1.5 text-blue-200">
                    [EMAIL_REDACTED]
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-slate-300">
                    [PHOTO_REDACTED]
                  </span>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Feature 4 — Interview Questions */}
            <Reveal delayMs={100}>
              <SpotlightCard className="flex h-full flex-col justify-between bg-[#0a0a0f]/85 p-7">
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-300">
                    <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    4. Interview Questions
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Generates tailored, skill-based questions directly from each candidate&apos;s
                    missing or partial requirements—with what to listen for.
                  </p>
                </div>
                <div className="mt-6 rounded-xl border border-white/10 bg-[#050508]/80 p-3.5 text-xs leading-relaxed text-slate-300">
                  <span className="font-semibold text-blue-300">Gap prompt · </span>
                  &ldquo;Walk through how you design automated tests for a new API endpoint.&rdquo;
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Feature 5 — Candidate Ranking */}
            <Reveal delayMs={160}>
              <SpotlightCard className="flex h-full flex-col justify-between bg-[#0a0a0f]/85 p-7">
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    5. Candidate Ranking
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Screen multiple resumes against the same job description and automatically rank
                    them side by side—breaking ties by fewest flagged quotes.
                  </p>
                </div>
                <div className="mt-6 space-y-2.5 text-xs tabular-nums">
                  {RANK_PREVIEW.map((item) => (
                    <div key={item.rank} className="flex items-center gap-2.5">
                      <span
                        className={
                          item.rank === '#1'
                            ? 'w-6 font-bold text-purple-300'
                            : 'w-6 font-medium text-slate-500'
                        }
                      >
                        {item.rank}
                      </span>
                      <span className="w-32 truncate text-slate-300">{item.name}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="brand-gradient-bg bar-grow h-full rounded-full"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-semibold text-white">{item.score}%</span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --- 4. PERFECTLY ALIGNED 3-STEP WORKFLOW --- */}
      <section
        id="workflow"
        className="scroll-mt-20 border-t border-white/[0.06] bg-[#050508]/60 px-6 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-16 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
              How It Works
            </p>
            <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
              Three simple steps
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm font-light text-slate-400 sm:text-base">
              From PDF upload to ranked shortlist in seconds—with every judgement easy to audit.
            </p>
          </Reveal>

          {/* Wrapper keeps connecting line strictly behind the 3 evenly spaced grid columns */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="flow-connector left-[16.66%] right-[16.66%] top-10 hidden h-[2px] bg-gradient-to-r from-blue-500/20 via-purple-500/45 to-emerald-500/20 md:block"
            />

            <div className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <Reveal
                    key={step.num}
                    delayMs={idx * 100}
                    className="group relative z-10 flex flex-col items-center text-center"
                  >
                    <div
                      className={`relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-[#0a0a10] transition-all duration-300 ${step.glow}`}
                    >
                      <span
                        className={`absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-lg ${step.badge}`}
                      >
                        {step.num}
                      </span>
                      <Icon
                        className={`h-8 w-8 transition-transform duration-300 group-hover:scale-110 ${step.accent}`}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">{step.title}</h3>
                    <p className="mt-2.5 max-w-xs text-sm font-light leading-relaxed text-slate-400">
                      {step.desc}
                    </p>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* --- 5. CLEAN FINAL CTA --- */}
      <section className="px-6 py-24 sm:py-28">
        <Reveal className="mx-auto max-w-4xl">
          <div className="rounded-[2rem] bg-gradient-to-b from-purple-500/45 via-blue-500/25 to-transparent p-[1px] shadow-[0_0_80px_rgba(139,92,246,0.2)]">
            <SpotlightCard className="rounded-[2rem] border-none bg-[#0a0a0f]/95 px-8 py-14 text-center sm:px-14 sm:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[28rem] -translate-x-1/2 rounded-full bg-purple-600/20 blur-[100px]"
              />
              <div className="relative z-10 space-y-6">
                <h2 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
                  Ready to screen smarter?
                </h2>
                <p className="mx-auto max-w-md text-sm font-light text-slate-300 sm:text-base">
                  Upload a sample resume and see every match score backed by verified evidence.
                </p>
                <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                  <Link
                    to="/screen"
                    className="btn-gradient btn-sheen group inline-flex w-full items-center justify-center gap-2 rounded-full px-10 py-4 text-base font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_50px_rgba(139,92,246,0.65)] sm:w-auto"
                  >
                    <span>Start Free Screening</span>
                    <ArrowRight
                      className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    to="/history"
                    className="inline-flex w-full items-center justify-center rounded-full border border-white/15 bg-white/5 px-8 py-4 text-sm font-semibold text-white transition-all duration-300 hover:border-white/30 hover:bg-white/10 sm:w-auto"
                  >
                    View History
                  </Link>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
