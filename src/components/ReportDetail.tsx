import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Mail,
  MapPin,
  PackageCheck,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import { REPORT_STATUSES, ReportStatus } from '../types';
import { formatDateTime } from '../utils/imageUtils';
import { MatchList } from './MatchList';
import { ItemImage, StatusBadge, TypeLabel } from './StatusBadge';

const LIFECYCLE_STEPS: ReportStatus[] = [
  'Pending Review',
  'Active',
  'Matched',
  'Claimed',
  'Returned',
];

export function ReportDetail() {
  const {
    reports,
    selectedReportId,
    role,
    isMatchingRunning,
    navigate,
    updateReportStatus,
    flagReport,
    unflagReport,
    runMatchCheckForReport,
  } = useCampusFind();

  const [showFlagForm, setShowFlagForm] = useState(false);
  const [flagReason, setFlagReason] = useState('');

  const report = reports.find((r) => r.id === selectedReportId);

  if (!report) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Report not found</h1>
        <p className="text-sm text-slate-600 mt-1">
          This report may have been removed or reset.
        </p>
        <button
          type="button"
          onClick={() => navigate('search')}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B365D] text-white text-sm font-semibold hover:bg-[#152B4A]"
        >
          Browse all reports
        </button>
      </div>
    );
  }

  const currentStepIdx = LIFECYCLE_STEPS.indexOf(report.status);

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = flagReason.trim() || 'Suspicious or inaccurate listing details';
    flagReport(report.id, cleaned);
    setFlagReason('');
    setShowFlagForm(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb back action */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate(role === 'admin' ? 'admin' : 'search')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {role === 'admin' ? 'Admin Dashboard' : 'Browse & Search'}
        </button>

        <span className="text-xs font-mono tabular-nums text-slate-500">
          Report ID: {report.id}
        </span>
      </div>

      {/* Flagged banner if applicable */}
      {report.flagged && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-red-800">
            <ShieldAlert className="w-4.5 h-4.5 text-red-600 mt-0.5 shrink-0" />
            <div>
              <span className="font-semibold">Flagged for moderation: </span>
              <span>{report.flagReason || 'Under review by the Lost & Found Office.'}</span>
            </div>
          </div>
          {role === 'admin' && (
            <button
              type="button"
              onClick={() => unflagReport(report.id)}
              className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
            >
              Clear Flag
            </button>
          )}
        </div>
      )}

      {/* Main 2-column detail layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Photo + Lifecycle tracker */}
        <div className="lg:col-span-5 space-y-5">
          <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <ItemImage
              src={report.imageUrl}
              alt={report.title}
              title={report.title}
            />
          </div>

          {/* Lifecycle Stepper */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700">
                Report Lifecycle
              </span>
              <StatusBadge status={report.status} />
            </div>

            {report.status === 'Rejected' ? (
              <p className="text-xs text-red-700 leading-relaxed">
                This report was rejected by the Lost & Found Office and is excluded from active matching.
              </p>
            ) : (
              <ol className="grid grid-cols-5 gap-1.5">
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const reached = idx <= currentStepIdx;
                  return (
                    <li key={step} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          reached ? 'bg-[#1B365D]' : 'bg-slate-200'
                        }`}
                      />
                      <p
                        className={`text-[11px] leading-tight truncate ${
                          idx === currentStepIdx
                            ? 'font-semibold text-[#1B365D]'
                            : reached
                            ? 'text-slate-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {step === 'Pending Review' ? 'Pending' : step}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Right: Title, description, attributes, logistics, controls */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <TypeLabel type={report.type} />
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-xs font-medium text-slate-600">
                {report.category}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <StatusBadge status={report.status} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              {report.title}
            </h1>

            <p className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed">
              {report.description}
            </p>
          </div>

          {/* Key Logistics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-slate-200 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#1B365D] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">
                  {report.type === 'lost' ? 'Last seen location' : 'Found location'}
                </p>
                <p className="font-semibold text-slate-900">{report.location}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-[#1B365D] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Date & time</p>
                <p className="font-semibold text-slate-900 font-mono tabular-nums text-xs sm:text-sm">
                  {formatDateTime(report.dateTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-[#1B365D] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Reported by</p>
                <p className="font-semibold text-slate-900">{report.reporterName}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#1B365D] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Contact</p>
                <p className="font-semibold text-slate-900 break-all">
                  {report.contactInfo}
                </p>
              </div>
            </div>

            {report.type === 'found' && report.keptAt && (
              <div className="sm:col-span-2 flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <PackageCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Currently kept at</p>
                  <p className="font-semibold text-slate-900">{report.keptAt}</p>
                </div>
              </div>
            )}
          </div>

          {/* Structured Item Specifications */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Extracted & Verified Attributes
            </h2>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Brand</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {report.brand || 'Unknown'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Material</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {report.material || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Size</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {report.size || 'Standard'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Colors</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {report.colors.length > 0 ? report.colors.join(', ') : 'Not specified'}
                </dd>
              </div>
            </dl>

            {report.distinguishingFeatures.length > 0 && (
              <div>
                <p className="text-xs text-slate-500 mb-1.5">Distinguishing features</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  {report.distinguishingFeatures.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>
            )}

            {report.notes && (
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Additional notes
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{report.notes}</p>
              </div>
            )}
          </div>

          {/* Admin Quick Status Bar */}
          {role === 'admin' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Admin Status Controls
                </span>
                <span className="text-xs text-slate-500">
                  Notifies student automatically
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {REPORT_STATUSES.map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => updateReportStatus(report.id, statusOption, true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      report.status === statusOption
                        ? 'bg-[#1B365D] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Moderation Flag Action */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            {!showFlagForm ? (
              <button
                type="button"
                onClick={() => setShowFlagForm(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                Flag suspicious or inappropriate report
              </button>
            ) : (
              <form
                onSubmit={handleFlagSubmit}
                className="w-full rounded-lg border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Briefly explain why this report should be reviewed..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#1B365D]"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Submit Flag
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFlagForm(false)}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Suggested Matches Section */}
      <MatchList
        report={report}
        isScanning={isMatchingRunning}
        onRescan={() => runMatchCheckForReport(report.id)}
      />
    </div>
  );
}
