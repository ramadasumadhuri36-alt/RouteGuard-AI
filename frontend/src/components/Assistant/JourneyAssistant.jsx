import {
  AlertCircle,
  Bot,
  Database,
  Info,
  Loader2,
  Maximize2,
  RefreshCw,
  Route as RouteIcon,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDistance, formatDuration } from '../../utils/format';

/**
 * Safely renders lightweight inline markdown (**bold**, `code`, _italic_)
 * as React nodes without using dangerouslySetInnerHTML.
 */
function renderInline(text) {
  const nodes = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-electric-300"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('_') && token.endsWith('_')) {
      nodes.push(
        <em key={key++} className="italic text-slate-400">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function FormattedMessage({ content }) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-1.5 space-y-1.5 pl-4 text-xs leading-relaxed">
          {listItems.map((item, idx) => (
            <li key={idx} className="list-disc marker:text-electric-400">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      return;
    }
    if (line.startsWith('- ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList();
    blocks.push(
      <p key={`p-${idx}`} className="text-xs leading-relaxed">
        {renderInline(line)}
      </p>,
    );
  });
  flushList();

  return <div className="space-y-1.5">{blocks}</div>;
}

export function buildAssistantRoutePayload(routeAnalysis, selectedRouteId, includeSimulated) {
  const routes = (routeAnalysis?.routes || []).map((r) => ({
    route_id: r.route_id,
    label: r.label,
    summary: r.summary || '',
    is_recommended: Boolean(r.is_recommended),
    classifications: r.classifications || [],
    ranking_score: Number(r.ranking_score || 0),
    distance_meters: Number(r.distance_meters || 0),
    duration_seconds: Number(r.duration_seconds || 0),
    reliability_score: Number(r.reliability_score || 0),
    risk_level: r.risk_level || 'moderate',
    confidence_level: r.confidence_level || 'low',
    explanation_summary: r.explanation_summary || '',
    hazard_categories: r.hazard_categories || [],
    positive_factors: r.positive_factors || [],
    data_freshness_label: r.data_freshness_label || '',
    insufficient_data_warning: r.insufficient_data_warning || '',
    simulated_impact_count: Number(r.simulated_impact_count || 0),
    user_impact_count: Number(r.user_impact_count || 0),
    matched_reports: (r.matched_reports || []).map((m) => ({
      report_id: m.report.id,
      title: m.report.title,
      report_type: m.report.report_type,
      severity: m.report.severity,
      road_name: m.report.road_name || '',
      distance_meters: Number(m.distance_meters || 0),
      impact_zone: m.impact_zone,
      penalty_applied: Number(m.penalty_applied || 0),
      confirmations: Number(m.report.confirmations || 1),
      is_simulated: Boolean(m.report.is_simulated),
    })),
    factors: (r.factors || []).map((f) => ({
      label: f.label,
      delta: Number(f.delta || 0),
      explanation: f.explanation,
      impact_zone: f.impact_zone || null,
      is_simulated: Boolean(f.is_simulated),
    })),
  }));

  return {
    include_simulated: Boolean(includeSimulated),
    origin_label: routeAnalysis?.origin?.label || null,
    destination_label: routeAnalysis?.destination?.label || null,
    selected_route_id: selectedRouteId || routeAnalysis?.recommended_route_id || null,
    scoring_model_version: routeAnalysis?.transparency?.scoring_model_version || 'deterministic-v1.1',
    routes,
  };
}

function formatMessageTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function JourneyAssistant({
  messages,
  loading,
  error,
  lastFailedMessage,
  onSendMessage,
  onRetry,
  onDismissError,
  onClearChat,
  routeAnalysis,
  selectedRoute,
  includeSimulated,
  activeAlertCount = 0,
  onNavigateToPlanner,
  onExpandFull,
  onClose,
  variant = 'full', // 'full' | 'drawer'
}) {
  const [input, setInput] = useState('');
  const scrollEndRef = useRef(null);
  const textareaRef = useRef(null);

  const hasRoute = Boolean(selectedRoute);
  const hasAlternatives = (routeAnalysis?.routes?.length || 0) > 1;

  const suggestedPrompts = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (lastAssistant?.suggestedQuestions?.length) {
      return lastAssistant.suggestedQuestions;
    }
    if (hasRoute) {
      return [
        "What is my selected route's safety score and why?",
        'What hazards are reported along this route?',
        hasAlternatives ? 'Compare all alternative routes' : 'Summarize my selected route',
        'How reliable is this data?',
      ];
    }
    return [
      'What active hazards are currently in the database?',
      'Are there any critical or closure alerts?',
      'How does RouteGuard calculate safety scores?',
      'Is live traffic connected?',
    ];
  }, [messages, hasRoute, hasAlternatives]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, error]);

  const handleSubmit = (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : input).trim();
    if (!text || loading) return;
    if (typeof overrideText !== 'string') {
      setInput('');
    }
    onSendMessage(text);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isDrawer = variant === 'drawer';

  return (
    <section
      aria-label="AI Journey Assistant"
      className={`glass-panel flex flex-col overflow-hidden ${
        isDrawer ? 'h-[min(600px,calc(100vh-110px))] shadow-2xl' : 'h-[min(700px,calc(100vh-210px))] min-h-[520px]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/60 bg-navy-950/80 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric-400 to-blue-700 shadow-glow">
            <Bot className="h-4.5 w-4.5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-bold text-white">AI Journey Assistant</h2>
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300"
                title="No external AI API is configured. Answers are generated deterministically from your route analysis and SQLite incident database."
              >
                <Sparkles className="h-2.5 w-2.5" />
                Rule-Based · Project Data
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-400">
              Grounded in OSRM route analysis &amp; local SQLite incident records
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              disabled={loading}
              className="rounded-lg border border-slate-700/70 bg-navy-900 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          {isDrawer && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              className="rounded-lg border border-slate-700/70 bg-navy-900 p-1.5 text-slate-400 transition hover:border-electric-400/50 hover:text-white"
              title="Open full Journey Assistant view"
              aria-label="Expand assistant"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700/70 bg-navy-900 p-1.5 text-slate-400 transition hover:border-slate-500 hover:text-white"
              title="Close assistant"
              aria-label="Close assistant"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live Context Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 bg-navy-900/65 px-4 py-2 text-[11px]">
        {selectedRoute ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-electric-500/30 bg-electric-500/10 px-2.5 py-1 text-electric-300">
            <RouteIcon className="h-3 w-3 shrink-0" />
            <span className="max-w-[210px] truncate font-medium">
              {selectedRoute.label} · {Math.round(selectedRoute.reliability_score)}/100 ·{' '}
              {formatDuration(selectedRoute.duration_seconds)} · {formatDistance(selectedRoute.distance_meters)}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-navy-950/70 px-2.5 py-1 text-slate-400">
            <RouteIcon className="h-3 w-3 shrink-0 text-slate-500" />
            <span>No route selected</span>
            {onNavigateToPlanner && (
              <button
                type="button"
                onClick={onNavigateToPlanner}
                className="ml-1 font-semibold text-electric-400 underline-offset-2 hover:underline"
              >
                Analyze route
              </button>
            )}
          </span>
        )}

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-navy-950/70 px-2.5 py-1 text-slate-300">
          <Database className="h-3 w-3 text-emerald-400" />
          <span>{activeAlertCount} active DB alerts</span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
            includeSimulated
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <ShieldCheck className="h-3 w-3" />
          <span>{includeSimulated ? 'User + Demo data' : 'User reports only'}</span>
        </span>
      </div>

      {/* Messages area */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-electric-400/30 bg-electric-500/15 text-electric-400">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-white">Ask about your journey</h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
              This assistant runs in <strong className="text-amber-300">Rule-Based Mode</strong> (no external AI API
              connected) and answers strictly from your analyzed routes and local SQLite incident reports.
            </p>
            <div className="mt-5 grid w-full max-w-lg gap-2 sm:grid-cols-2">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSubmit(prompt)}
                  disabled={loading}
                  className="rounded-xl border border-slate-700/65 bg-navy-950/75 px-3 py-2.5 text-left text-xs text-slate-200 transition hover:border-electric-400/50 hover:bg-navy-850 hover:text-white disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-electric-400/30 bg-electric-500/15 text-electric-300">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 ${
                      isUser
                        ? 'rounded-tr-sm bg-gradient-to-r from-electric-500 to-blue-600 text-xs text-white shadow-sm'
                        : 'rounded-tl-sm border border-slate-700/60 bg-navy-950/85 text-slate-200'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}

                    {/* Meta row */}
                    <div
                      className={`flex flex-wrap items-center gap-1.5 pt-1 text-[10px] ${
                        isUser ? 'text-sky-100/80' : 'text-slate-500'
                      }`}
                    >
                      <span>{formatMessageTime(msg.timestamp)}</span>
                      {!isUser && msg.sourcesUsed?.length > 0 && (
                        <>
                          <span>·</span>
                          {msg.sourcesUsed.map((src) => (
                            <span
                              key={src}
                              className="rounded border border-slate-700/70 bg-navy-900 px-1.5 py-0.5 text-[10px] text-slate-400"
                            >
                              {src}
                            </span>
                          ))}
                        </>
                      )}
                      {!isUser && msg.mode === 'rule_based' && (
                        <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Rule-Based
                        </span>
                      )}
                    </div>
                  </div>

                  {isUser && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-navy-850 text-slate-300">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-electric-400/30 bg-electric-500/15 text-electric-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-slate-700/60 bg-navy-950/85 px-3.5 py-2.5 text-xs text-slate-300">
                  Checking route analysis and SQLite incident records...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {lastFailedMessage && (
                    <button
                      type="button"
                      onClick={onRetry}
                      disabled={loading}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onDismissError}
                    className="rounded p-1 text-rose-300 hover:bg-rose-500/20"
                    aria-label="Dismiss error"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Quick follow-up chips */}
            {!loading && messages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestedPrompts.slice(0, 3).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSubmit(prompt)}
                    className="rounded-full border border-slate-700/70 bg-navy-900/90 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-electric-400/50 hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-slate-700/60 bg-navy-950/85 p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            placeholder={
              hasRoute
                ? 'Ask about safety score, hazards, or alternative routes...'
                : 'Ask about active hazards, closures, or scoring...'
            }
            aria-label="Message the Journey Assistant"
            className="input-dark max-h-28 min-h-[40px] flex-1 resize-none py-2.5 text-xs leading-relaxed"
          />
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={loading || !input.trim()}
            className="btn-primary h-10 shrink-0 px-3.5 py-2 text-xs"
            aria-label="Send message"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Info className="h-3 w-3 shrink-0 text-amber-400/80" />
            <span>
              Rule-based answers only — no live traffic or external AI API connected.
            </span>
          </span>
          <span className="hidden shrink-0 sm:inline">Enter to send · Shift+Enter for newline</span>
        </div>
      </div>
    </section>
  );
}
