import { useEffect, useState } from 'react';
import { ArrowRight, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'about', label: 'About', href: '#about' },
];

export function Navbar({ onGetStarted, activeSection = 'home', isDark = true, onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLinkClick = (event, href) => {
    event.preventDefault();
    setMobileOpen(false);
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'border-b border-sky-400/15 bg-navy-950/85 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl'
          : 'border-b border-transparent bg-navy-950/20 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand logo */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, '#home')}
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="RouteGuard AI Home"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-electric-500 to-blue-700 shadow-glow transition duration-300 group-hover:scale-105 group-hover:shadow-glow-cyan">
            <ShieldCheck className="h-5 w-5 text-white" />
            <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/25" />
          </div>
          <div className="flex flex-col leading-none">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                RouteGuard
              </span>
              <span className="rounded-md border border-cyan-400/30 bg-cyan-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
                AI
              </span>
            </div>
            <span className="mt-0.5 text-[10px] font-medium tracking-wider text-slate-400">
              ROAD SAFETY INTELLIGENCE
            </span>
          </div>
        </a>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-slate-700/50 bg-navy-900/60 p-1.5 backdrop-blur-md md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-electric-500/25 to-cyan-400/15 text-cyan-200 shadow-sm ring-1 ring-cyan-400/35'
                    : 'text-slate-300 hover:bg-navy-800/70 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Desktop CTA & Theme Toggle */}
        <div className="hidden items-center gap-2.5 md:flex">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/60 bg-navy-900/75 text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-300"
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-600" />}
            </button>
          )}
          <button
            type="button"
            onClick={onGetStarted}
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-electric-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-all duration-300 hover:shadow-glow-cyan active:scale-[0.98]"
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <span className="relative">Get Started</span>
            <ArrowRight className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-navy-900/80 text-slate-200 transition hover:border-cyan-400/50"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-600" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-navy-900/80 text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      <div
        className={`overflow-hidden border-t border-slate-800/80 bg-navy-950/95 backdrop-blur-2xl transition-all duration-300 md:hidden ${
          mobileOpen ? 'max-h-96 opacity-100' : 'pointer-events-none max-h-0 opacity-0'
        }`}
      >
        <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'border border-cyan-400/30 bg-cyan-500/10 text-cyan-200'
                    : 'text-slate-300 hover:bg-navy-800/80 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onGetStarted();
            }}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-electric-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-glow transition active:scale-[0.98]"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
