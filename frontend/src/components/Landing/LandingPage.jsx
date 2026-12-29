import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  Database,
  Eye,
  GitCompareArrows,
  Layers,
  MapPin,
  MessageSquareWarning,
  Navigation,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HeroMapVisual } from './HeroMapVisual';
import { Navbar } from './Navbar';
import { useInView } from './useInView';

const FEATURES = [
  {
    id: 'risk-intelligence',
    icon: ShieldCheck,
    accent: 'cyan',
    tag: 'CORRIDOR ENGINE',
    title: 'Road Risk Intelligence',
    description:
      'Computes exact point-to-segment distances between active road closures, flooding, construction, or incidents and every real OpenStreetMap route polyline.',
    highlights: ['Direct & nearby buffer detection', 'Severity-weighted impact zones'],
  },
  {
    id: 'community-reports',
    icon: MessageSquareWarning,
    accent: 'blue',
    tag: 'CROWDSOURCED LAYER',
    title: 'Community Hazard Reports',
    description:
      'Drivers and planners pin road disruptions directly on the map with custom impact radii, severity tags, confirmation upvotes, and resolve/reopen tracking.',
    highlights: ['SQLite-persisted user submissions', 'Clearly labeled demo seed toggle'],
  },
  {
    id: 'explainable-scores',
    icon: Eye,
    accent: 'sky',
    tag: 'TRANSPARENT SCORING',
    title: 'Explainable Risk Scores',
    description:
      'No black-box ratings. Every 0–100 reliability score lists each exact deduction—report type, distance from path, confirmation weight, and data origin.',
    highlights: ['Deterministic v1.0 scoring matrix', 'Honest confidence ceilings'],
  },
  {
    id: 'route-comparison',
    icon: GitCompareArrows,
    accent: 'emerald',
    tag: 'SIDE-BY-SIDE VIEW',
    title: 'Safer Route Comparison',
    description:
      'Evaluate OSRM driving alternatives side by side with baseline distance, free-flow duration, alert intersections, and an instant switch to higher-reliability paths.',
    highlights: ['Interactive Leaflet route layers', 'Turn-by-turn guidance handoff'],
  },
];

const ACCENT_STYLES = {
  cyan: {
    iconWrap: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300 shadow-[0_0_24px_-8px_rgba(34,211,238,0.5)]',
    tag: 'text-cyan-300',
    glow: 'hover:border-cyan-400/45 hover:shadow-[0_18px_50px_-20px_rgba(34,211,238,0.3)]',
    bar: 'from-cyan-400 via-electric-500 to-transparent',
  },
  blue: {
    iconWrap: 'border-blue-400/35 bg-blue-500/15 text-blue-300 shadow-[0_0_24px_-8px_rgba(59,130,246,0.55)]',
    tag: 'text-blue-300',
    glow: 'hover:border-blue-400/45 hover:shadow-[0_18px_50px_-20px_rgba(59,130,246,0.35)]',
    bar: 'from-blue-400 via-cyan-400 to-transparent',
  },
  sky: {
    iconWrap: 'border-sky-400/35 bg-sky-500/15 text-sky-300 shadow-[0_0_24px_-8px_rgba(56,189,248,0.5)]',
    tag: 'text-sky-300',
    glow: 'hover:border-sky-400/45 hover:shadow-[0_18px_50px_-20px_rgba(56,189,248,0.32)]',
    bar: 'from-sky-400 via-blue-500 to-transparent',
  },
  emerald: {
    iconWrap: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_-8px_rgba(52,211,153,0.45)]',
    tag: 'text-emerald-300',
    glow: 'hover:border-emerald-400/45 hover:shadow-[0_18px_50px_-20px_rgba(52,211,153,0.28)]',
    bar: 'from-emerald-400 via-cyan-400 to-transparent',
  },
};

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: MapPin,
    title: 'Pin Your Corridor',
    description:
      'Search places with OpenStreetMap Nominatim autocomplete, click directly on the Leaflet map, or launch a preset test corridor.',
  },
  {
    step: '02',
    icon: Compass,
    title: 'Fetch Real Alternatives',
    description:
      'RouteGuard queries OSRM for actual driving geometry, distances, baseline free-flow durations, and alternative road paths.',
  },
  {
    step: '03',
    icon: Layers,
    title: 'Score & Explain Risk',
    description:
      'Every alternative is checked against active SQLite hazard and closure reports, outputting an auditable 0–100 score with factor breakdowns.',
  },
  {
    step: '04',
    icon: Navigation,
    title: 'Travel More Informed',
    description:
      'Compare routes visually, switch to a higher-reliability corridor, and step through turn-by-turn guidance with proximity hazard alerts.',
  },
];

const TRANSPARENCY_PILLARS = [
  {
    label: 'OpenStreetMap & OSRM',
    detail: 'Real road geometry & geocoding',
  },
  {
    label: 'Deterministic v1.0',
    detail: 'Auditable 0–100 scoring math',
  },
  {
    label: 'Labeled Demo Seed',
    detail: 'Simulated entries toggle off anytime',
  },
  {
    label: 'No Fake Live Traffic',
    detail: 'Zero fabricated speed or sensor feeds',
  },
];

function Reveal({ children, delay = 0, className = '' }) {
  const { ref, isVisible } = useInView();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`lp-reveal ${isVisible ? 'lp-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function LandingPage({ onGetStarted, onOpenView, isDark = true, onToggleTheme }) {
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const sectionIds = ['home', 'features', 'how-it-works', 'about'];
    const handleScroll = () => {
      const scrollMarker = window.scrollY + 180;
      let current = 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollMarker) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openWorkspace = (view = 'dashboard') => {
    if (onOpenView) {
      onOpenView(view);
    } else {
      onGetStarted?.();
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#040914] text-slate-100">
      {/* Ambient full-page backdrop lighting */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full bg-electric-500/15 blur-[120px]" />
        <div className="absolute -right-32 top-16 h-[520px] w-[520px] rounded-full bg-blue-700/20 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[620px] rounded-full bg-cyan-500/10 blur-[140px]" />
        <div className="lp-grid-bg absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
      </div>

      <Navbar
        onGetStarted={() => openWorkspace('dashboard')}
        activeSection={activeSection}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
      />

      <main className="relative z-10">
        {/* ─── 1. HERO SECTION ─────────────────────────────────────────── */}
        <section
          id="home"
          className="relative mx-auto flex min-h-[100svh] max-w-7xl items-center px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pb-20 lg:pt-32"
        >
          <div className="grid w-full items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left copy column */}
            <div className="space-y-7 lg:col-span-6">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse-soft rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200">
                  Navigate Smarter. Travel Safer.
                </span>
              </div>

              <div className="space-y-5">
                <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-[62px]">
                  Beyond Navigation.{' '}
                  <span className="bg-gradient-to-r from-cyan-300 via-electric-400 to-blue-500 bg-clip-text text-transparent">
                    Towards Safer Roads.
                  </span>
                </h1>

                <p className="max-w-xl text-lg font-medium leading-relaxed text-slate-200 sm:text-xl">
                  Intelligent road safety insights for more informed journeys.
                </p>

                <p className="max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
                  Combine real OpenStreetMap routing with community-reported hazards, closures, and
                  transparent risk scoring—so you understand the road ahead before you depart.
                </p>
              </div>

              {/* Action CTAs */}
              <div className="flex flex-col gap-3.5 pt-1 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => openWorkspace('dashboard')}
                  className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 via-electric-500 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_-6px_rgba(14,165,233,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_40px_-4px_rgba(34,211,238,0.75)] active:translate-y-0"
                >
                  <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  <span className="relative">Get Started</span>
                  <ArrowRight className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600/70 bg-navy-900/70 px-7 py-3.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition-all duration-200 hover:border-cyan-400/55 hover:bg-navy-800/85 hover:text-cyan-100"
                >
                  <span>Explore Features</span>
                  <ChevronRight className="h-4 w-4 text-cyan-300" />
                </button>
              </div>

              {/* Honest trust indicators */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                  Real OSRM road geometry
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                  Explainable 0–100 scoring
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                  No fabricated live traffic
                </span>
              </div>
            </div>

            {/* Right intelligent map visualization */}
            <div className="lg:col-span-6">
              <HeroMapVisual />
            </div>
          </div>
        </section>

        {/* ─── TRANSPARENCY & ARCHITECTURE STRIP ──────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid gap-4 rounded-2xl border border-slate-700/55 bg-navy-900/60 p-5 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-slate-700/55 lg:p-6">
              {TRANSPARENCY_PILLARS.map((item) => (
                <div key={item.label} className="lg:px-6 lg:first:pl-2 lg:last:pr-2">
                  <p className="font-display text-sm font-semibold text-white">{item.label}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ─── 2. FEATURES SECTION ────────────────────────────────────── */}
        <section
          id="features"
          className="mx-auto max-w-7xl scroll-mt-24 px-4 py-24 sm:px-6 lg:px-8"
        >
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Core Capabilities
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Built for clarity on every corridor
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">
              Four tightly integrated capabilities that turn raw route geometry and road reports
              into transparent safety insights.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              const style = ACCENT_STYLES[feature.accent];
              return (
                <Reveal key={feature.id} delay={idx * 80}>
                  <article
                    className={`group relative h-full overflow-hidden rounded-2xl border border-slate-700/55 bg-navy-900/65 p-7 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${style.glow}`}
                  >
                    {/* Subtle top accent beam */}
                    <div
                      className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-40 transition-opacity duration-300 group-hover:opacity-100 ${style.bar}`}
                    />

                    <div className="flex items-start justify-between gap-4">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${style.iconWrap}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <span
                        className={`rounded-full border border-slate-700/70 bg-navy-950/70 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider ${style.tag}`}
                      >
                        {feature.tag}
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-xl font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                      {feature.description}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-slate-800/80 pt-4">
                      {feature.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs font-medium text-slate-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-400/90" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ─── 3. HOW IT WORKS SECTION ────────────────────────────────── */}
        <section
          id="how-it-works"
          className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="rounded-[28px] border border-slate-700/50 bg-gradient-to-b from-navy-900/75 to-navy-950/75 p-7 backdrop-blur-xl sm:p-10 lg:p-14">
            <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-electric-400">
                  Workflow
                </p>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  How RouteGuard AI Works
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                  From selecting two pins to reviewing every deduction along your path in four
                  transparent steps.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openWorkspace('planner')}
                className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-300/60 hover:bg-cyan-500/20 md:self-auto"
              >
                Try Route Analyzer
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Reveal>

            <div className="relative mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {/* Connecting desktop rail */}
              <div className="pointer-events-none absolute left-10 right-10 top-7 hidden h-px bg-gradient-to-r from-cyan-400/15 via-electric-400/45 to-emerald-400/15 lg:block" />

              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.step} delay={idx * 90}>
                    <div className="relative flex h-full flex-col rounded-2xl border border-slate-700/50 bg-navy-950/75 p-6 transition hover:border-sky-400/40">
                      <div className="mb-5 flex items-center justify-between">
                        <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-navy-800 to-navy-900 text-cyan-300 shadow-glow">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-2xl font-bold tracking-tight text-slate-700">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                        {item.description}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ─── 4. ABOUT SECTION (COMPLEMENTING GOOGLE MAPS) ───────────── */}
        <section
          id="about"
          className="mx-auto max-w-7xl scroll-mt-24 px-4 py-24 sm:px-6 lg:px-8"
        >
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left narrative */}
            <Reveal className="space-y-6 lg:col-span-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
                About RouteGuard AI
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Designed to complement Google Maps, not replace it.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                Everyday mapping apps excel at finding destinations quickly and delivering
                familiar turn-by-turn navigation. However, drivers and urban planners often need a
                clearer answer to a different question:{' '}
                <span className="font-medium text-white">
                  why is one corridor riskier than another right now?
                </span>
              </p>
              <p className="text-sm leading-relaxed text-slate-400">
                RouteGuard AI serves as a transparent road-safety verification layer built on open
                data (OpenStreetMap &amp; OSRM) and community hazard reports—explaining every risk
                penalty openly while staying honest about what live sensors are not yet connected.
              </p>

              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-4">
                <div className="flex items-start gap-3">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <p className="text-xs leading-relaxed text-amber-100/90">
                    <strong className="font-semibold text-amber-200">Data Honesty Note:</strong>{' '}
                    Google Maps handles everyday turn-by-turn navigation while RouteGuard AI adds
                    transparent road safety scoring. This prototype does not fabricate live traffic
                    congestion, speed cameras, or municipal DOT feeds—seeded demo records are
                    clearly tagged and toggleable.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.05] p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                  Prototype vs. Future Roadmap
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  <strong className="text-white">Working now:</strong> OpenStreetMap/OSRM routing,
                  deterministic freshness-weighted 0–100 scoring, SQLite community reporting, and
                  Google Maps handoff.{' '}
                  <strong className="text-slate-200">Future roadmap:</strong> ML-based risk
                  prediction, official municipal DOT feeds, and live probe-traffic verification.
                </p>
              </div>
            </Reveal>

            {/* Right comparison cards */}
            <Reveal delay={120} className="lg:col-span-7">
              <div className="grid gap-5 sm:grid-cols-2">
                {/* Everyday Navigation */}
                <div className="rounded-2xl border border-slate-700/60 bg-navy-900/60 p-6 backdrop-blur-xl">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Everyday Navigation
                  </p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-100">
                    Google Maps &amp; Standard Apps
                  </h3>
                  <ul className="mt-5 space-y-3 text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>Fastest-ETA optimization and rich global place discovery</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>Familiar turn-by-turn experience across mobile ecosystems</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>Proprietary routing rankings without itemized safety math</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>Broad consumer focus rather than auditable corridor verification</span>
                    </li>
                  </ul>
                </div>

                {/* RouteGuard AI Layer */}
                <div className="relative overflow-hidden rounded-2xl border border-cyan-400/40 bg-gradient-to-b from-electric-500/[0.12] via-navy-900/85 to-navy-950/90 p-6 shadow-[0_20px_50px_-24px_rgba(14,165,233,0.4)] backdrop-blur-xl">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400 via-electric-400 to-blue-500" />
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                    Safety Verification Layer
                  </p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    RouteGuard AI Adds
                  </h3>
                  <ul className="mt-5 space-y-3 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>Deterministic 0–100 reliability scores with full deduction logs</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>Point-to-segment proximity checks for every flagged hazard</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>Persistent community report workflow with confirmation weights</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>Explicit source transparency—real vs. simulated demo data</span>
                    </li>
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ─── BOTTOM CTA BANNER ──────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] border border-cyan-400/30 bg-gradient-to-r from-navy-900 via-[#0b1f44] to-navy-900 px-6 py-12 text-center shadow-[0_24px_70px_-24px_rgba(14,165,233,0.45)] sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[520px] -translate-x-1/2 rounded-full bg-cyan-400/20 blur-3xl" />
              <h2 className="relative font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to verify your next route?
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
                Launch the interactive dashboard to compare OpenStreetMap alternatives, inspect
                corridor hazard alerts, and explore the scoring engine.
              </p>
              <div className="relative mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => openWorkspace('dashboard')}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-electric-500 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 hover:shadow-glow-cyan"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openWorkspace('methodology')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600/70 bg-navy-950/65 px-7 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                >
                  View Scoring &amp; Data Policy
                </button>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* ─── 5. PROFESSIONAL FOOTER ─────────────────────────────────── */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-[#030712]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand column */}
            <div className="space-y-4 lg:col-span-5">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('home');
                }}
                className="inline-flex items-center gap-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-electric-500 to-blue-700 shadow-glow">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-lg font-bold tracking-tight text-white">
                      RouteGuard
                    </span>
                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                      AI
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Beyond Navigation. Towards Safer Roads.</p>
                </div>
              </a>
              <p className="max-w-sm text-xs leading-relaxed text-slate-400">
                An intelligent road verification prototype combining real OpenStreetMap routing,
                SQLite community reports, and deterministic reliability scoring.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-navy-900/70 px-3 py-1 text-[11px] text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                Prototype Engine · Open Data &amp; Transparent Scoring
              </div>
            </div>

            {/* Navigation links */}
            <div className="lg:col-span-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                Homepage
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {[
                  { label: 'Home', id: 'home' },
                  { label: 'Features', id: 'features' },
                  { label: 'How It Works', id: 'how-it-works' },
                  { label: 'About', id: 'about' },
                ].map((link) => (
                  <li key={link.id}>
                    <a
                      href={`#${link.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(link.id);
                      }}
                      className="transition hover:text-cyan-300"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Workspace links */}
            <div className="lg:col-span-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                Workspace
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {[
                  { label: 'Dashboard', view: 'dashboard' },
                  { label: 'Route Analyzer', view: 'planner' },
                  { label: 'Road Alerts', view: 'alerts' },
                  { label: 'Community Reports', view: 'reports' },
                  { label: 'Scoring & Data', view: 'methodology' },
                ].map((item) => (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => openWorkspace(item.view)}
                      className="transition hover:text-cyan-300"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Transparency column */}
            <div className="lg:col-span-3">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                Data Transparency
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-400">
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>Geocoding via OpenStreetMap Nominatim &amp; routing via OSRM</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  <span>Seeded demo reports are clearly flagged and toggleable</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                  <span>Live traffic feeds are not connected in this prototype</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} RouteGuard AI. All rights reserved.</p>
            <p className="font-mono text-[11px] text-slate-500">
              Built with React · FastAPI · SQLite · Leaflet · OpenStreetMap
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
