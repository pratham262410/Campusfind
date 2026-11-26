import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ItemCategory,
  REPORT_STATUSES,
  ReportStatus,
  ReportType,
} from '../types';
import { parseNaturalLanguageSearch } from '../services/aiService';
import { ReportCard } from './ReportCard';

const EXAMPLE_QUERIES = [
  'brown leather wallet lost near library last week',
  'navy earbuds found in student union',
  'yellow water bottle with mountain sticker',
  'black backpack with space patch',
];

export function SearchPage() {
  const { reports, matches, openReportDetail } = useCampusFind();

  const [nlQuery, setNlQuery] = useState('');
  const [keywords, setKeywords] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | ReportType>('');
  const [categoryFilter, setCategoryFilter] = useState<'' | ItemCategory>('');
  const [colorFilter, setColorFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | ReportStatus>('');

  const [isParsing, setIsParsing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const runSmartSearch = async (queryText: string) => {
    const cleaned = queryText.trim();
    if (!cleaned) {
      setKeywords('');
      setAiSummary(null);
      setParseError(null);
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setAiSummary(null);
    try {
      const parsed = await parseNaturalLanguageSearch(cleaned, CAMPUS_LOCATIONS);
      setKeywords(parsed.keywords || '');
      setTypeFilter(
        parsed.type === 'lost' || parsed.type === 'found' ? parsed.type : ''
      );
      setCategoryFilter(
        ITEM_CATEGORIES.includes(parsed.category as ItemCategory)
          ? (parsed.category as ItemCategory)
          : ''
      );
      setColorFilter(parsed.color || '');
      setLocationFilter(parsed.location || '');
      setDateFrom(parsed.dateFrom || '');
      setDateTo(parsed.dateTo || '');
      setStatusFilter(
        REPORT_STATUSES.includes(parsed.status as ReportStatus)
          ? (parsed.status as ReportStatus)
          : ''
      );
      setAiSummary(
        parsed.interpretationSummary || `Applied structured filters for "${cleaned}".`
      );
    } catch (err) {
      // Fallback: apply raw query as keyword text search while transparently showing the error
      setKeywords(cleaned);
      setParseError(
        err instanceof Error
          ? `${err.message} Falling back to direct text search.`
          : 'Could not interpret natural-language filters. Showing direct keyword results.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSmartSearch(nlQuery);
  };

  const clearAllFilters = () => {
    setNlQuery('');
    setKeywords('');
    setTypeFilter('');
    setCategoryFilter('');
    setColorFilter('');
    setLocationFilter('');
    setDateFrom('');
    setDateTo('');
    setStatusFilter('');
    setAiSummary(null);
    setParseError(null);
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (typeFilter && r.type !== typeFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;

      if (colorFilter.trim()) {
        const needle = colorFilter.trim().toLowerCase();
        const colorHaystack = [
          ...r.colors,
          r.title,
          r.description,
        ]
          .join(' ')
          .toLowerCase();
        if (!colorHaystack.includes(needle)) return false;
      }

      if (locationFilter.trim()) {
        const needle = locationFilter.trim().toLowerCase();
        const locHaystack = `${r.location} ${r.keptAt ?? ''} ${r.notes}`.toLowerCase();
        if (!locHaystack.includes(needle)) return false;
      }

      if (dateFrom) {
        const itemDate = r.dateTime.slice(0, 10);
        if (itemDate < dateFrom) return false;
      }

      if (dateTo) {
        const itemDate = r.dateTime.slice(0, 10);
        if (itemDate > dateTo) return false;
      }

      if (keywords.trim()) {
        const tokens = keywords
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter((t) => t.length > 1);
        const fullText = [
          r.title,
          r.category,
          r.brand,
          r.material,
          r.size,
          r.description,
          r.location,
          r.notes,
          ...r.colors,
          ...r.distinguishingFeatures,
        ]
          .join(' ')
          .toLowerCase();
        const matchesAll = tokens.every((tok) => fullText.includes(tok));
        if (!matchesAll) return false;
      }

      return true;
    });
  }, [
    reports,
    typeFilter,
    categoryFilter,
    statusFilter,
    colorFilter,
    locationFilter,
    dateFrom,
    dateTo,
    keywords,
  ]);

  const hasActiveFilters = Boolean(
    keywords ||
      typeFilter ||
      categoryFilter ||
      colorFilter ||
      locationFilter ||
      dateFrom ||
      dateTo ||
      statusFilter
  );

  const countMatchesFor = (reportId: string) =>
    matches.filter(
      (m) =>
        m.status !== 'dismissed' &&
        m.score >= 60 &&
        (m.lostReportId === reportId || m.foundReportId === reportId)
    ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Search & Browse Reports
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1">
          Describe what you are looking for in plain English or refine with manual filters below.
        </p>
      </div>

      {/* Natural Language AI Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 mb-6"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder='Try: "black wallet lost near library last week" or "navy earbuds in student union"'
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
            />
          </div>
          <button
            type="submit"
            disabled={isParsing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Interpreting...
              </>
            ) : (
              'AI Smart Search'
            )}
          </button>
        </div>

        {/* Example natural-language prompts */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Examples:</span>
          {EXAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setNlQuery(q);
                void runSmartSearch(q);
              }}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-medium transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {aiSummary && (
          <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-3.5 py-2.5 text-xs text-[#1B365D] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="font-semibold">Gemini filter interpretation: </strong>
              {aiSummary}
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-semibold underline hover:no-underline whitespace-nowrap"
            >
              Reset
            </button>
          </div>
        )}

        {parseError && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Manual Filters */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              Manual Filters
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Keyword filter */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Keywords
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="Title, brand, sticker..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            {/* Type */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Report Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as '' | ReportType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              >
                <option value="">All Types</option>
                <option value="lost">Lost Items</option>
                <option value="found">Found Items</option>
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as '' | ItemCategory)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              >
                <option value="">All Categories</option>
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as '' | ReportStatus)
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              >
                <option value="">All Statuses</option>
                {REPORT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Color */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Color
              </label>
              <input
                type="text"
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                placeholder="e.g., Black, Navy, Amber"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            {/* Location */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Location
              </label>
              <input
                type="text"
                list="search-locations-list"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Building or area"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
              <datalist id="search-locations-list">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            {/* Date From */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Date From
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Date To
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Results Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-600">
          Showing{' '}
          <span className="font-semibold font-mono tabular-nums text-slate-900">
            {filteredReports.length}
          </span>{' '}
          of{' '}
          <span className="font-mono tabular-nums">{reports.length}</span> campus reports
        </p>
      </div>

      {/* Results Grid / Skeleton / Empty State */}
      {isParsing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
                <div className="h-5 w-3/4 bg-slate-200 rounded animate-pulse" />
                <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-14 px-6 text-center">
          <p className="text-base font-semibold text-slate-900">
            No matching campus reports found
          </p>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Try broadening your color, location, or date filters, or clear filters to browse all items.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              matchCount={countMatchesFor(report.id)}
              onSelect={openReportDetail}
            />
          ))}
        </div>
      )}
    </div>
  );
}
