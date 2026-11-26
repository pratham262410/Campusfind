import React from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import { HERO_LIBRARY_IMAGE } from '../data/seedData';
import { ReportCard } from './ReportCard';
import { ItemImage } from './StatusBadge';

export function HomePage() {
  const { reports, matches, navigate, openReportDetail } = useCampusFind();

  const recentFound = reports
    .filter((r) => r.type === 'found' && r.status !== 'Rejected')
    .slice(0, 6);

  const activeCount = reports.filter(
    (r) => r.status === 'Active' || r.status === 'Matched'
  ).length;
  const activeMatchesCount = matches.filter(
    (m) => m.score >= 60 && m.status !== 'dismissed'
  ).length;
  const returnedCount = reports.filter((r) => r.status === 'Returned').length;

  const countMatchesFor = (reportId: string) =>
    matches.filter(
      (m) =>
        m.status !== 'dismissed' &&
        m.score >= 60 &&
        (m.lostReportId === reportId || m.foundReportId === reportId)
    ).length;

  return (
    <div>
      {/* Hero Section: Balanced 2-column editorial split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Primary CTAs */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-amber-700 tracking-wide mb-3">
                University Lost & Found Registry
              </p>

              <h1
                className="font-extrabold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Reuniting students with lost campus belongings, faster.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Upload a quick photo of a lost or found item. Gemini extracts
                distinguishing details—patches, stickers, brands, and colors—and
                automatically matches reports across campus buildings.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('report', { presetType: 'lost' })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#1B365D] hover:bg-[#152B4A] text-white text-sm sm:text-base font-semibold whitespace-nowrap transition-colors shadow-sm"
                >
                  I Lost Something
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('report', { presetType: 'found' })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm sm:text-base font-semibold whitespace-nowrap transition-colors"
                >
                  I Found Something
                </button>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => navigate('search')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1B365D] transition-colors"
                >
                  <Search className="w-4 h-4" />
                  Search existing reports with natural language
                </button>
              </div>
            </div>

            {/* Right Architectural Campus Photography */}
            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <ItemImage
                  src={HERO_LIBRARY_IMAGE}
                  alt="University library study atrium overlooking the green campus quad"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Live Campus Metrics Row directly below hero split */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1B365D]">
                {reports.length}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Logged campus reports
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                {activeCount}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Active & matched listings
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-amber-700">
                {activeMatchesCount}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                AI-suggested match pairs
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-700">
                {returnedCount}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Items safely returned
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works: Editorial 3-Step Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How CampusFind Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            No tedious forms or digging through endless bulletin boards—just a single photo gets you started.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="pt-5 border-t-2 border-[#1B365D]">
            <p className="text-xs font-mono font-semibold text-[#1B365D] mb-2">01.</p>
            <h3 className="text-lg font-bold text-slate-900">Upload a Photo</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Snap or drop a photo of the item you lost or found, note the campus
              building, and add where a found item is being stored.
            </p>
          </div>

          <div className="pt-5 border-t-2 border-amber-500">
            <p className="text-xs font-mono font-semibold text-amber-700 mb-2">02.</p>
            <h3 className="text-lg font-bold text-slate-900">AI Analyzes Details</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Gemini reads the image to pre-fill category, brand, colors, material,
              and unique markers like stickers, patches, or engravings.
            </p>
          </div>

          <div className="pt-5 border-t-2 border-slate-300">
            <p className="text-xs font-mono font-semibold text-slate-700 mb-2">03.</p>
            <h3 className="text-lg font-bold text-slate-900">Get Matched & Claim</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Every submission is scored against opposite-type reports. Matches above
              60% alert both students and the Lost & Found Office right away.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Found Items Feed */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Recent Found Items
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Recently logged belongings turned in across campus libraries, halls, and union desks.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('search')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B365D] hover:text-[#24477A] whitespace-nowrap"
          >
            Browse all {reports.length} reports
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentFound.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white py-12 px-6 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No found items logged yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Found something on campus? File a quick report to help reunite it with its owner.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentFound.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                matchCount={countMatchesFor(report.id)}
                onSelect={openReportDetail}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
