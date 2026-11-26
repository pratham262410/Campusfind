import React from 'react';
import { CampusFindProvider, useCampusFind } from './context/CampusFindContext';
import { AdminDashboard } from './components/AdminDashboard';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ReportDetail } from './components/ReportDetail';
import { ReportForm } from './components/ReportForm';
import { SearchPage } from './components/SearchPage';
import { ToastContainer } from './components/ToastContainer';

function CampusFindShell() {
  const { activePage, navigate, role, setRole } = useCampusFind();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1">
        {activePage === 'home' && <HomePage />}
        {activePage === 'report' && <ReportForm />}
        {activePage === 'search' && <SearchPage />}
        {activePage === 'detail' && <ReportDetail />}
        {activePage === 'admin' && <AdminDashboard />}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
            <span className="font-semibold text-[#1B365D]">CampusFind</span>
            <span aria-hidden="true">·</span>
            <span>University Lost & Found Prototype</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('report', { presetType: 'lost' })}
              className="hover:text-slate-900 transition-colors"
            >
              Report Lost
            </button>
            <button
              type="button"
              onClick={() => navigate('search')}
              className="hover:text-slate-900 transition-colors"
            >
              Search Items
            </button>
            <button
              type="button"
              onClick={() => setRole(role === 'admin' ? 'student' : 'admin')}
              className="hover:text-slate-900 transition-colors"
            >
              {role === 'admin' ? 'Switch to Student View' : 'Admin Office Portal'}
            </button>
          </div>

          <p className="text-xs text-slate-500 whitespace-nowrap">
            Powered by Gemini
          </p>
        </div>
      </footer>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <CampusFindProvider>
      <CampusFindShell />
    </CampusFindProvider>
  );
}
