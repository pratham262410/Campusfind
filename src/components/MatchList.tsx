import React from 'react';
import { ArrowRight, Check, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import { ItemMatch, ItemReport } from '../types';
import { formatShortDate } from '../utils/imageUtils';
import { ItemImage, ScoreBadge, StatusBadge } from './StatusBadge';

interface MatchListProps {
  report: ItemReport;
  onRescan?: () => void;
  isScanning?: boolean;
}

export function MatchList({ report, onRescan, isScanning = false }: MatchListProps) {
  const {
    reports,
    matches,
    role,
    openReportDetail,
    claimMatch,
    confirmMatchAdmin,
    dismissMatch,
    updateReportStatus,
  } = useCampusFind();

  const relatedMatches: Array<{ match: ItemMatch; counterpart: ItemReport }> = matches
    .filter(
      (m) =>
        m.status !== 'dismissed' &&
        m.score >= 60 &&
        (m.lostReportId === report.id || m.foundReportId === report.id)
    )
    .map((match) => {
      const otherId =
        match.lostReportId === report.id ? match.foundReportId : match.lostReportId;
      const counterpart = reports.find((r) => r.id === otherId);
      return counterpart ? { match, counterpart } : null;
    })
    .filter((entry): entry is { match: ItemMatch; counterpart: ItemReport } => entry !== null)
    .sort((a, b) => b.match.score - a.match.score);

  return (
    <section aria-labelledby="suggested-matches-heading" className="mt-10 pt-8 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2
            id="suggested-matches-heading"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            Suggested Matches
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Opposite-type campus reports scoring 60% or above based on visual and attribute similarity.
          </p>
        </div>

        {onRescan && (
          <button
            type="button"
            disabled={isScanning}
            onClick={onRescan}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Scanning with Gemini...' : 'Re-run AI Match Check'}
          </button>
        )}
      </div>

      {isScanning ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
            <div className="h-6 w-24 bg-slate-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="aspect-[4/3] bg-slate-100 rounded-lg animate-pulse" />
            <div className="aspect-[4/3] bg-slate-100 rounded-lg animate-pulse" />
          </div>
          <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      ) : relatedMatches.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No suggested matches above 60% yet
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            Whenever a new {report.type === 'lost' ? 'found' : 'lost'} item is submitted,
            CampusFind automatically compares it and notifies you if a match appears.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {relatedMatches.map(({ match, counterpart }) => {
            const isClaimed = match.status === 'claimed';
            const isConfirmed = match.status === 'confirmed';

            return (
              <div
                key={match.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* Header row */}
                <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                  <div className="flex flex-wrap items-center gap-3">
                    <ScoreBadge score={match.score} />
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {match.id}
                    </span>
                    {isClaimed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Claim Submitted
                      </span>
                    )}
                    {isConfirmed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B365D]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirmed by Office
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openReportDetail(counterpart.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B365D] hover:text-[#24477A] whitespace-nowrap"
                  >
                    View {counterpart.type === 'found' ? 'found' : 'lost'} report
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Side-by-side image & detail comparison */}
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: Current report */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Current ({report.type === 'lost' ? 'Lost' : 'Found'})
                      </span>
                      <span className="font-mono tabular-nums">{report.id}</span>
                    </div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <ItemImage
                        src={report.imageUrl}
                        alt={report.title}
                        title={report.title}
                      />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{report.title}</p>
                    <p className="text-xs text-slate-500">
                      {report.location} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatShortDate(report.dateTime)}
                      </span>
                    </p>
                  </div>

                  {/* Right: Suggested counterpart */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Matched ({counterpart.type === 'lost' ? 'Lost' : 'Found'})
                      </span>
                      <StatusBadge status={counterpart.status} />
                    </div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <ItemImage
                        src={counterpart.imageUrl}
                        alt={counterpart.title}
                        title={counterpart.title}
                      />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {counterpart.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {counterpart.location} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatShortDate(counterpart.dateTime)}
                      </span>
                      {counterpart.keptAt ? ` · Kept at ${counterpart.keptAt}` : ''}
                    </p>
                  </div>
                </div>

                {/* AI Reasoning & Matching Attributes */}
                <div className="px-5 pb-5 space-y-4">
                  <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
                    <p className="text-xs font-semibold text-slate-700 mb-1">
                      Why Gemini matched these reports
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {match.reasoning}
                    </p>
                    {match.matchingAttributes.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Shared signals:</span>
                        {match.matchingAttributes.map((attr, idx) => (
                          <React.Fragment key={attr}>
                            <span>{attr}</span>
                            {idx < match.matchingAttributes.length - 1 && (
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {!isClaimed && (
                        <button
                          type="button"
                          onClick={() => claimMatch(match.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                          <Check className="w-4 h-4" />
                          This is mine / Claim
                        </button>
                      )}

                      {role === 'admin' && !isConfirmed && !isClaimed && (
                        <button
                          type="button"
                          onClick={() => confirmMatchAdmin(match.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                          Confirm Match
                        </button>
                      )}

                      {role === 'admin' &&
                        (report.status !== 'Returned' ||
                          counterpart.status !== 'Returned') && (
                          <button
                            type="button"
                            onClick={() => {
                              updateReportStatus(match.lostReportId, 'Returned', true);
                              updateReportStatus(match.foundReportId, 'Returned', true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                          >
                            Mark Both Returned
                          </button>
                        )}
                    </div>

                    {!isClaimed && (
                      <button
                        type="button"
                        onClick={() => dismissMatch(match.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors"
                      >
                        <X className="w-4 h-4" />
                        Not a match
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
