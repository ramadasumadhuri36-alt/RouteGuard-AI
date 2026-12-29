import { AlertTriangle, CheckCircle2, Loader2, MapPin, Send, ThumbsUp, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { DuplicateBadge, ReportTypeBadge, SeverityBadge, SourceBadge } from '../Common/Badge';
import { RouteMap } from '../Map/RouteMap';

const REPORT_TYPES = [
  { value: 'closure', label: 'Road Closure' },
  { value: 'construction', label: 'Construction' },
  { value: 'flooding', label: 'Flooding / Waterlogging' },
  { value: 'accident', label: 'Accident / Incident' },
  { value: 'hazard', label: 'Road Hazard / Debris' },
  { value: 'surface', label: 'Potholes / Surface Damage' },
];

const SEVERITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export function ReportModal({
  open,
  onClose,
  onSubmit,
  onVerifyOriginal,
  submitting,
  existingReports = [],
  onViewReports,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    report_type: 'closure',
    severity: 'high',
    road_name: '',
    radius_meters: 250,
    reported_by: 'Community Member',
    latitude: 17.4274,
    longitude: 78.4510,
  });
  const [formError, setFormError] = useState('');
  const [submittedReport, setSubmittedReport] = useState(null);
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);

  useEffect(() => {
    if (open) {
      setFormError('');
      setSubmittedReport(null);
      setDuplicateMatches([]);
    }
  }, [open]);

  // Proactive server-side duplicate check whenever location, category, or title changes
  useEffect(() => {
    if (!open || submittedReport) return undefined;
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;

    const timer = setTimeout(async () => {
      setCheckingDuplicate(true);
      try {
        const res = await api.checkDuplicate({
          title: form.title,
          road_name: form.road_name,
          report_type: form.report_type,
          latitude: lat,
          longitude: lng,
        });
        setDuplicateMatches(res?.matches || []);
      } catch {
        // Silently ignore preview failures; server enforces check on submit
      } finally {
        setCheckingDuplicate(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [open, submittedReport, form.latitude, form.longitude, form.report_type, form.title, form.road_name]);

  if (!open) return null;

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      report_type: 'closure',
      severity: 'high',
      road_name: '',
      radius_meters: 250,
      reported_by: 'Community Member',
      latitude: 17.4274,
      longitude: 78.4510,
    });
    setFormError('');
    setSubmittedReport(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.title.trim().length < 4) {
      setFormError('Please enter a short descriptive title (at least 4 characters).');
      return;
    }
    if (form.description.trim().length < 8) {
      setFormError('Please provide details about the road condition (at least 8 characters).');
      return;
    }

    try {
      const created = await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        road_name: form.road_name.trim(),
        reported_by: form.reported_by.trim() || 'Community Member',
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radius_meters: Number(form.radius_meters),
      });
      setSubmittedReport(
        created || {
          ...form,
          is_simulated: false,
          confirmations: 1,
        },
      );
    } catch (err) {
      setFormError(err.message || 'Could not submit report.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="glass-panel relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {submittedReport ? 'Report Submitted Successfully' : 'Report Road Issue or Closure'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {submittedReport
                ? 'Saved to SQLite and immediately included in route safety scoring.'
                : 'Submitted reports are stored in SQLite and tagged as Community Reported (never confused with simulated demo data).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submittedReport ? (
          <div className="animate-fade-up space-y-5 py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Thank you for improving road safety</h3>
              <p className="mt-1 text-xs text-slate-400">
                Your incident report is now active and visible to route safety checks.
              </p>
            </div>

            <div className="mx-auto max-w-md rounded-2xl border border-slate-700/60 bg-navy-950/70 p-4 text-left">
              <div className="flex flex-wrap items-center gap-1.5">
                <ReportTypeBadge type={submittedReport.report_type} />
                <SeverityBadge severity={submittedReport.severity} />
                <SourceBadge
                  isSimulated={Boolean(submittedReport.is_simulated)}
                  confirmations={submittedReport.confirmations || 1}
                />
                {submittedReport.is_duplicate && (
                  <DuplicateBadge
                    duplicateOfId={submittedReport.duplicate_of_id}
                    similarity={submittedReport.duplicate_similarity}
                  />
                )}
              </div>
              <p className="mt-2.5 text-sm font-semibold text-white">{submittedReport.title}</p>
              <p className="mt-1 text-xs text-slate-400">{submittedReport.description}</p>
              {submittedReport.is_duplicate && submittedReport.duplicate_reason && (
                <p className="mt-2 rounded-lg border border-purple-400/35 bg-purple-500/10 px-2.5 py-1.5 text-[11px] text-purple-200">
                  Flagged &amp; excluded from route safety penalties: {submittedReport.duplicate_reason}
                </p>
              )}
              <p className="mt-2 font-mono text-[11px] text-slate-500">
                {submittedReport.road_name ? `${submittedReport.road_name} · ` : ''}
                {Number(submittedReport.latitude).toFixed(4)},{' '}
                {Number(submittedReport.longitude).toFixed(4)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button type="button" onClick={resetForm} className="btn-secondary">
                Submit Another
              </button>
              {onViewReports && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewReports();
                  }}
                  className="btn-secondary"
                >
                  View Community Feed
                </button>
              )}
              <button type="button" onClick={onClose} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Report Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Full barricade near metro station"
                className="input-dark"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Type</label>
                <select
                  value={form.report_type}
                  onChange={(e) => setForm({ ...form, report_type: e.target.value })}
                  className="input-dark"
                >
                  {REPORT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Severity</label>
                <select
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className="input-dark"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Road / Corridor Name</label>
              <input
                type="text"
                value={form.road_name}
                onChange={(e) => setForm({ ...form, road_name: e.target.value })}
                placeholder="e.g., Road No. 12, Banjara Hills"
                className="input-dark"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Description *</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe lane impact, detour notes, or current observed road condition..."
                className="input-dark resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Impact Radius (m)</label>
                <input
                  type="number"
                  min={50}
                  max={2000}
                  step={25}
                  value={form.radius_meters}
                  onChange={(e) => setForm({ ...form, radius_meters: e.target.value })}
                  className="input-dark font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Reported By</label>
                <input
                  type="text"
                  value={form.reported_by}
                  onChange={(e) => setForm({ ...form, reported_by: e.target.value })}
                  placeholder="Your name or handle"
                  className="input-dark"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                Click map to place pin
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {Number(form.latitude).toFixed(4)}, {Number(form.longitude).toFixed(4)}
              </span>
            </div>

            <RouteMap
              reports={existingReports}
              pickMode="report"
              tempPin={{ lat: Number(form.latitude), lng: Number(form.longitude) }}
              onMapPick={(lat, lng) =>
                setForm((prev) => ({
                  ...prev,
                  latitude: Number(lat.toFixed(6)),
                  longitude: Number(lng.toFixed(6)),
                }))
              }
              heightClass="h-[290px]"
              showLegend={false}
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                aria-label="Latitude"
                className="input-dark py-1.5 font-mono text-xs"
              />
              <input
                type="number"
                step="0.0001"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                aria-label="Longitude"
                className="input-dark py-1.5 font-mono text-xs"
              />
            </div>

            {checkingDuplicate && (
              <p className="text-[11px] text-slate-400">Checking nearby reports for duplicates...</p>
            )}

            {duplicateMatches.length > 0 && (
              <div className="space-y-2 rounded-xl border border-purple-400/45 bg-purple-500/10 p-3 text-xs">
                <div className="flex items-start gap-2 text-purple-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-purple-300" />
                  <div>
                    <p className="font-semibold">
                      Potential Duplicate Detected ({Math.round(duplicateMatches[0].similarity_score * 100)}% match)
                    </p>
                    <p className="mt-0.5 text-[11px] text-purple-200/85">
                      {duplicateMatches[0].reason} If submitted, it will be saved as flagged and
                      excluded from double-counting against safety scores.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-navy-950/70 px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-white">
                      #{duplicateMatches[0].report.id}: {duplicateMatches[0].report.title}
                    </p>
                    <div className="mt-1">
                      <SourceBadge
                        isSimulated={duplicateMatches[0].report.is_simulated}
                        confirmations={duplicateMatches[0].report.confirmations}
                      />
                    </div>
                  </div>
                  {onVerifyOriginal && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onVerifyOriginal(duplicateMatches[0].report.id);
                        onClose();
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      Confirm Original Instead
                    </button>
                  )}
                </div>
              </div>
            )}

            {formError && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {formError}
              </p>
            )}

            <div className="mt-auto flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Submit Report
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
