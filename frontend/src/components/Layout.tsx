import { FileCheck2, History, Menu, Sparkles, Trophy, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: ReactNode;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200',
    isActive
      ? 'bg-purple-500/15 text-white ring-1 ring-inset ring-purple-400/35'
      : 'text-slate-300 hover:bg-white/5 hover:text-white',
  ].join(' ');

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
    isActive
      ? 'bg-purple-500/15 text-white ring-1 ring-inset ring-purple-400/35'
      : 'text-slate-300 hover:bg-white/5 hover:text-white',
  ].join(' ');

export function Layout({ children }: LayoutProps) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Shared obsidian background grid + abstract glowing blobs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="bg-grid-pattern absolute inset-0" />
        <div className="animate-blob absolute -left-[10%] -top-[10%] h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[140px] mix-blend-screen" />
        <div
          className="animate-blob absolute -right-[10%] top-[20%] h-[420px] w-[420px] rounded-full bg-fuchsia-600/20 blur-[140px] mix-blend-screen"
          style={{ animationDelay: '2s' }}
        />
        <div
          className="animate-blob absolute -bottom-[10%] left-[20%] h-[580px] w-[580px] rounded-full bg-indigo-600/10 blur-[140px] mix-blend-screen"
          style={{ animationDelay: '4s' }}
        />
      </div>

      {/* Fixed glass navigation bar */}
      <header
        className={[
          'fixed left-0 right-0 top-0 z-50 border-b transition-all duration-300',
          scrolled
            ? 'border-white/10 bg-[#030305]/85 shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-xl'
            : 'border-white/5 bg-[#030305]/70 backdrop-blur-xl',
        ].join(' ')}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6">
          <Link to="/" className="group flex items-center gap-3 rounded-xl">
            <span className="btn-gradient flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
              <FileCheck2 className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
              Proof<span className="text-gradient">Screen</span>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
            {isLanding ? (
              <>
                <a
                  href="#features"
                  className="rounded-full px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
                >
                  Features
                </a>
                <a
                  href="#workflow"
                  className="rounded-full px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
                >
                  How It Works
                </a>
              </>
            ) : (
              <NavLink to="/screen" className={navLinkClass}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>New Screening</span>
              </NavLink>
            )}
            <NavLink to="/history" className={navLinkClass}>
              <History className="h-4 w-4" aria-hidden="true" />
              <span>History</span>
            </NavLink>
            <NavLink to="/ranking" className={navLinkClass}>
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>Ranking</span>
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/screen"
              className="btn-gradient btn-sheen hidden rounded-full px-4 py-2 text-xs font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(139,92,246,0.6)] min-[380px]:inline-flex sm:px-6 sm:py-2.5 sm:text-sm"
            >
              Screen Resume
            </Link>
            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white md:hidden"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Slide-down mobile navigation drawer */}
        {menuOpen ? (
          <div className="animate-fade-in border-t border-white/10 bg-[#05050a]/95 px-4 pb-5 pt-3 backdrop-blur-xl md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
              {isLanding ? (
                <>
                  <a
                    href="#features"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    Features
                  </a>
                  <a
                    href="#workflow"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    How It Works
                  </a>
                </>
              ) : null}
              <NavLink to="/screen" className={mobileLinkClass}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>New Screening</span>
              </NavLink>
              <NavLink to="/history" className={mobileLinkClass}>
                <History className="h-4 w-4" aria-hidden="true" />
                <span>History</span>
              </NavLink>
              <NavLink to="/ranking" className={mobileLinkClass}>
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>Ranking</span>
              </NavLink>
              <Link
                to="/screen"
                onClick={() => setMenuOpen(false)}
                className="btn-gradient mt-2 flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-bold text-white min-[380px]:hidden"
              >
                Screen Resume
              </Link>
            </nav>
          </div>
        ) : null}

        {/* Hairline scroll-progress indicator along bottom edge of header */}
        {isLanding ? (
          <div aria-hidden="true" className="h-[2px] w-full bg-transparent">
            <div
              className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-fuchsia-500 transition-[width] duration-150 ease-out"
              style={{ width: `${scrollProgress}%` }}
            />
          </div>
        ) : null}
      </header>

      <main
        className={[
          'relative z-10 mt-16 flex-1 sm:mt-20',
          isLanding ? 'w-full' : 'mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10',
        ].join(' ')}
      >
        {children}
      </main>

      <footer className="relative z-10 border-t border-white/5 bg-[#030305] px-6 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="btn-gradient flex h-8 w-8 items-center justify-center rounded-lg">
              <FileCheck2 className="h-4 w-4 text-white" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-white">ProofScreen</span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              · Evidence-based resume screening
            </span>
          </div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} ProofScreen. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
