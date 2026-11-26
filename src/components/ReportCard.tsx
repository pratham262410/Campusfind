import React from 'react';
import { ItemReport } from '../types';
import { formatShortDate } from '../utils/imageUtils';
import { ItemImage, StatusBadge, TypeLabel } from './StatusBadge';

interface ReportCardProps {
  report: ItemReport;
  matchCount?: number;
  onSelect: (reportId: string) => void;
}

export function ReportCard({ report, matchCount = 0, onSelect }: ReportCardProps) {
  return (
    <article
      onClick={() => onSelect(report.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(report.id);
        }
      }}
      role="button"
      tabIndex={0}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden transition-all duration-150 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D] flex flex-col cursor-pointer text-left"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <ItemImage
          src={report.imageUrl}
          alt={report.title}
          title={report.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <TypeLabel type={report.type} />
            <StatusBadge status={report.status} />
          </div>

          <h3 className="text-base font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#1B365D] transition-colors">
            {report.title}
          </h3>

          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
            {report.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{report.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[160px]">{report.location}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatShortDate(report.dateTime)}</span>
          {matchCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-700 font-mono tabular-nums">
                {matchCount} {matchCount === 1 ? 'match' : 'matches'}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
