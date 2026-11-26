import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Edit3,
  Eye,
  Flag,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampusFind } from '../context/CampusFindContext';
import {
  ITEM_CATEGORIES,
  ItemCategory,
  ItemReport,
  REPORT_STATUSES,
  ReportStatus,
  ReportType,
} from '../types';
import { formatShortDate } from '../utils/imageUtils';
import { ItemImage, ScoreBadge, StatusBadge, TypeLabel } from './StatusBadge';

type AdminTab = 'reports' | 'matches' | 'flagged';
type SortKey = 'dateTime' | 'title' | 'category' | 'status';

const PIE_COLORS = [
  '#1B365D',
  '#D97706',
  '#2563EB',
  '#0F766E',
  '#475569',
  '#6366F1',
  '#B45309',
  '#64748B',
  '#94A3B8',
];

export function AdminDashboard() {
  const {
    reports,
    matches,
    openReportDetail,
    updateReport,
    updateReportStatus,
    deleteReport,
    flagReport,
    unflagReport,
    confirmMatchAdmin,
    dismissMatch,
    resetDemoData,
  } = useCampusFind();

  const [activeTab, setActiveTab] = useState<AdminTab>('reports');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | ReportType>('');
  const [statusFilter, setStatusFilter] = useState<'' | ReportStatus>('');
  const [sortKey, setSortKey] = useState<SortKey>('dateTime');
  const [sortAsc, setSortAsc] = useState(false);

  const [editingReport, setEditingReport] = useState<ItemReport | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // KPI metrics
  const stats = useMemo(() => {
    const activeLost = reports.filter(
      (r) => r.type === 'lost' && (r.status === 'Active' || r.status === 'Matched')
    ).length;
    const activeFound = reports.filter(
      (r) => r.type === 'found' && (r.status === 'Active' || r.status === 'Matched')
    ).length;
    const matchesPending = matches.filter(
      (m) => m.score >= 60 && m.status === 'pending'
    ).length;
    const returned = reports.filter((r) => r.status === 'Returned').length;
    return {
      total: reports.length,
      activeLost,
      activeFound,
      matchesPending,
      returned,
    };
  }, [reports, matches]);

  // Chart 1: Reports over last 7 days
  const reportsOverTimeData = useMemo(() => {
    const buckets: Array<{ dateKey: string; label: string; Lost: number; Found: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateKey = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets.push({ dateKey, label, Lost: 0, Found: 0 });
    }

    for (const r of reports) {
      const key = r.dateTime.slice(0, 10);
      const bucket = buckets.find((b) => b.dateKey === key);
      if (bucket) {
        if (r.type === 'lost') bucket.Lost += 1;
        else bucket.Found += 1;
      }
    }
    return buckets;
  }, [reports]);

  // Chart 2: Reports by Category
  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of reports) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [reports]);

  // Filtered + sorted table rows
  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (activeTab === 'flagged' && !r.flagged) return false;
        if (typeFilter && r.type !== typeFilter) return false;
        if (statusFilter && r.status !== statusFilter) return false;
        if (q) {
          const hay =
            `${r.id} ${r.title} ${r.location} ${r.category} ${r.reporterName} ${r.status}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const av = String(a[sortKey] ?? '');
        const bv = String(b[sortKey] ?? '');
        const cmp = av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
  }, [reports, activeTab, typeFilter, statusFilter, searchQuery, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(key !== 'dateTime');
    }
  };

  const reviewableMatches = useMemo(() => {
    return matches
      .filter((m) => m.score >= 60)
      .map((match) => ({
        match,
        lost: reports.find((r) => r.id === match.lostReportId),
        found: reports.find((r) => r.id === match.foundReportId),
      }))
      .filter(
        (entry): entry is { match: typeof entry.match; lost: ItemReport; found: ItemReport } =>
          Boolean(entry.lost && entry.found)
      )
      .sort((a, b) => b.match.score - a.match.score);
  }, [matches, reports]);

  const flaggedCount = reports.filter((r) => r.flagged).length;

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    updateReport(editingReport.id, {
      title: editingReport.title.trim(),
      category: editingReport.category,
      location: editingReport.location.trim(),
      keptAt: editingReport.keptAt?.trim() || undefined,
      status: editingReport.status,
      notes: editingReport.notes,
    });
    setEditingReport(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Lost & Found Operations
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review incoming reports, verify Gemini match suggestions, and coordinate student returns.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset demo data
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs">
              <span className="font-medium text-amber-900">Restore sample dataset?</span>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold hover:bg-amber-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded text-slate-600 hover:bg-amber-100"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5 KPI Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Reports', value: stats.total, accent: 'text-slate-900' },
          { label: 'Active Lost', value: stats.activeLost, accent: 'text-amber-700' },
          { label: 'Active Found', value: stats.activeFound, accent: 'text-[#1B365D]' },
          {
            label: 'Matches Pending',
            value: stats.matchesPending,
            accent: 'text-indigo-700',
          },
          { label: 'Items Returned', value: stats.returned, accent: 'text-emerald-700' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-4"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p
              className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums mt-1.5 ${kpi.accent}`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Analytics Charts (Recharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Reports Over Time (Last 7 Days)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily volume of lost vs. found campus submissions
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={reportsOverTimeData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Lost" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Found" fill="#1B365D" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Reports by Category</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribution across campus item classifications
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {categoryChartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'reports'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Reports ({reports.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('matches')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'matches'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Match Review ({reviewableMatches.filter((m) => m.match.status === 'pending').length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('flagged')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'flagged'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Moderation ({flaggedCount})
            </button>
          </div>
        </div>

        {/* Reports & Moderation Table View */}
        {(activeTab === 'reports' || activeTab === 'flagged') && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {/* Table filter toolbar */}
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, title, student, location..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#1B365D]"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as '' | ReportType)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700"
              >
                <option value="">All Types</option>
                <option value="lost">Lost</option>
                <option value="found">Found</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as '' | ReportStatus)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700"
              >
                <option value="">All Statuses</option>
                {REPORT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {filteredReports.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  {activeTab === 'flagged'
                    ? 'No flagged reports in moderation queue'
                    : 'No reports match your table filters'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {activeTab === 'flagged'
                    ? 'Suspicious or reported items will appear here for staff review.'
                    : 'Adjust your search or status filter above.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 px-4 whitespace-nowrap">Item</th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('category')}
                          className="inline-flex items-center gap-1 hover:text-slate-800"
                        >
                          Category
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">Location</th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('dateTime')}
                          className="inline-flex items-center gap-1 hover:text-slate-800"
                        >
                          Date
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleSort('status')}
                          className="inline-flex items-center gap-1 hover:text-slate-800"
                        >
                          Status
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {filteredReports.map((r) => (
                      <tr
                        key={r.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          r.flagged ? 'bg-red-50/30' : ''
                        }`}
                      >
                        <td className="py-3 px-4 min-w-[240px]">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-9 rounded-md overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                              <ItemImage src={r.imageUrl} alt={r.title} />
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openReportDetail(r.id)}
                                className="font-semibold text-slate-900 hover:text-[#1B365D] text-left line-clamp-1"
                              >
                                {r.title}
                              </button>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                                <span className="font-mono tabular-nums">{r.id}</span>
                                <span aria-hidden="true">·</span>
                                <TypeLabel type={r.type} />
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-[110px]">
                                  {r.reporterName}
                                </span>
                                {r.flagged && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-red-600">
                                      Flagged
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {r.category}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-[170px] truncate">
                          {r.location}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatShortDate(r.dateTime)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <select
                            aria-label={`Change status for ${r.title}`}
                            value={r.status}
                            onChange={(e) =>
                              updateReportStatus(
                                r.id,
                                e.target.value as ReportStatus,
                                true
                              )
                            }
                            className="px-2 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1B365D]"
                          >
                            {REPORT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {r.status === 'Pending Review' && (
                              <>
                                <button
                                  type="button"
                                  title="Approve report"
                                  onClick={() => updateReportStatus(r.id, 'Active', true)}
                                  className="px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  title="Reject report"
                                  onClick={() =>
                                    updateReportStatus(r.id, 'Rejected', true)
                                  }
                                  className="px-2 py-1 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-100"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              title="View details"
                              onClick={() => openReportDetail(r.id)}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              title="Edit report"
                              onClick={() => setEditingReport({ ...r })}
                              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              title={r.flagged ? 'Clear flag' : 'Flag report'}
                              onClick={() =>
                                r.flagged
                                  ? unflagReport(r.id)
                                  : flagReport(r.id, 'Flagged by Lost & Found Office')
                              }
                              className={`p-1.5 rounded-md border transition-colors ${
                                r.flagged
                                  ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'border-slate-200 text-slate-500 hover:text-amber-700 hover:bg-amber-50'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>

                            {confirmDeleteId === r.id ? (
                              <span className="inline-flex items-center gap-1 ml-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteReport(r.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="p-1 text-slate-400 hover:text-slate-700"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                title="Delete report"
                                onClick={() => setConfirmDeleteId(r.id)}
                                className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Match Review Tab */}
        {activeTab === 'matches' && (
          <div className="space-y-5">
            {reviewableMatches.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white py-12 px-6 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  No AI-suggested matches to review
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Opposite-type reports scoring 60% or above will appear here automatically.
                </p>
              </div>
            ) : (
              reviewableMatches.map(({ match, lost, found }) => (
                <div
                  key={match.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <ScoreBadge score={match.score} />
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {match.id}
                      </span>
                      <span className="text-xs font-semibold capitalize text-slate-700">
                        Status: {match.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {match.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => confirmMatchAdmin(match.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Confirm Match
                        </button>
                      )}

                      {match.status !== 'dismissed' &&
                        (lost.status !== 'Returned' || found.status !== 'Returned') && (
                          <button
                            type="button"
                            onClick={() => {
                              updateReportStatus(lost.id, 'Returned', true);
                              updateReportStatus(found.id, 'Returned', true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Mark Both Returned
                          </button>
                        )}

                      {match.status !== 'dismissed' && (
                        <button
                          type="button"
                          onClick={() => dismissMatch(match.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" />
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-start gap-4">
                      <div className="w-28 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                        <ItemImage src={lost.imageUrl} alt={lost.title} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <TypeLabel type="lost" />
                          <StatusBadge status={lost.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => openReportDetail(lost.id)}
                          className="text-sm font-semibold text-slate-900 hover:text-[#1B365D] text-left block"
                        >
                          {lost.title}
                        </button>
                        <p className="text-xs text-slate-500">
                          {lost.reporterName} · {lost.location} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatShortDate(lost.dateTime)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="w-28 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                        <ItemImage src={found.imageUrl} alt={found.title} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <TypeLabel type="found" />
                          <StatusBadge status={found.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => openReportDetail(found.id)}
                          className="text-sm font-semibold text-slate-900 hover:text-[#1B365D] text-left block"
                        >
                          {found.title}
                        </button>
                        <p className="text-xs text-slate-500">
                          {found.location} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatShortDate(found.dateTime)}
                          </span>
                          {found.keptAt ? ` · Kept at ${found.keptAt}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-4">
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
                      <strong className="font-semibold text-slate-800">
                        Gemini reasoning:{' '}
                      </strong>
                      {match.reasoning}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Report Modal */}
      {editingReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit report"
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleEditSave}
            className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Edit Report ({editingReport.id})
              </h3>
              <button
                type="button"
                onClick={() => setEditingReport(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editingReport.title}
                  onChange={(e) =>
                    setEditingReport({ ...editingReport, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#1B365D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editingReport.category}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        category: e.target.value as ItemCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editingReport.status}
                    onChange={(e) =>
                      setEditingReport({
                        ...editingReport,
                        status: e.target.value as ReportStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {REPORT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={editingReport.location}
                  onChange={(e) =>
                    setEditingReport({ ...editingReport, location: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>

              {editingReport.type === 'found' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Currently Kept At
                  </label>
                  <input
                    type="text"
                    value={editingReport.keptAt ?? ''}
                    onChange={(e) =>
                      setEditingReport({ ...editingReport, keptAt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={editingReport.notes}
                  onChange={(e) =>
                    setEditingReport({ ...editingReport, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingReport(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
