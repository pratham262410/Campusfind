import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { ReportStatus, ReportType } from '../types';

const STATUS_STYLES: Record<ReportStatus, string> = {
  'Pending Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Active: 'bg-blue-50 text-[#1B365D] border-blue-200',
  Matched: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Claimed: 'bg-teal-50 text-teal-800 border-teal-200',
  Returned: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

export function StatusBadge({
  status,
  className = '',
}: {
  status: ReportStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight ${STATUS_STYLES[status]} ${className}`}
    >
      {status}
    </span>
  );
}

export function TypeLabel({ type }: { type: ReportType }) {
  return (
    <span
      className={`text-xs font-semibold tracking-tight whitespace-nowrap ${
        type === 'lost' ? 'text-amber-700' : 'text-[#1B365D]'
      }`}
    >
      {type === 'lost' ? 'Lost Item' : 'Found Item'}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const tier =
    score >= 85
      ? {
          label: 'High Match',
          cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        }
      : score >= 72
      ? {
          label: 'Strong Match',
          cls: 'bg-blue-50 text-[#1B365D] border-blue-200',
        }
      : {
          label: 'Possible Match',
          cls: 'bg-amber-50 text-amber-800 border-amber-200',
        };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold font-mono tabular-nums ${tier.cls}`}
    >
      <span>{score}%</span>
      <span className="font-sans font-medium opacity-80">· {tier.label}</span>
    </span>
  );
}

export function ItemImage({
  src,
  alt,
  title,
  className = 'w-full h-full object-cover',
}: {
  src?: string;
  alt: string;
  title?: string;
  className?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/60 text-slate-400 p-4 text-center">
        <Package className="w-8 h-8 mb-2 text-slate-400/80" strokeWidth={1.5} />
        {title && (
          <span className="text-xs font-medium text-slate-500 line-clamp-2 max-w-[180px]">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
