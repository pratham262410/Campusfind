import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Compass, Menu, ShieldCheck, User, X } from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import { ActivePage, ADMIN_PROFILE, STUDENT_PROFILE } from '../types';
import { NotificationPanel } from './NotificationPanel';

export function Navbar() {
  const { activePage, navigate, role, setRole, notifications } = useCampusFind();
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(
    (n) => !n.read && (n.recipientRole === 'all' || n.recipientRole === role)
  ).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: Array<{ id: ActivePage; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'report', label: 'Report Item' },
    { id: 'search', label: 'Search' },
    ...(role === 'admin' ? [{ id: 'admin' as ActivePage, label: 'Admin' }] : []),
  ];

  const handleNavClick = (page: ActivePage) => {
    navigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#1B365D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D]"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1B365D] text-white inline-flex items-center justify-center shrink-0">
            <Compass className="w-4.5 h-4.5 text-amber-400" strokeWidth={2.2} />
          </span>
          <span>CampusFind</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D] ${
                  isActive
                    ? 'text-[#1B365D] font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-[#1B365D]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notifications + Role Switcher */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setRoleMenuOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B365D]"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-600 text-white text-[11px] font-mono font-semibold tabular-nums inline-flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && <NotificationPanel onClose={() => setNotifOpen(false)} />}
          </div>

          {/* Profile / Role Switcher */}
          <div className="relative" ref={roleRef}>
            <button
              type="button"
              onClick={() => {
                setRoleMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B365D]"
            >
              {role === 'admin' ? (
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <User className="w-4 h-4 text-[#1B365D] shrink-0" />
              )}
              <span className="max-w-[140px] sm:max-w-[180px] truncate">
                {role === 'admin' ? 'Lost & Found Office' : 'Aarav Sharma'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 py-1.5 z-50"
              >
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <p className="text-xs font-medium text-slate-500">Switch Role</p>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setRole('student');
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors hover:bg-slate-50 ${
                    role === 'student' ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <User className="w-4 h-4 text-[#1B365D] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {STUDENT_PROFILE.label}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {STUDENT_PROFILE.email}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setRole('admin');
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors hover:bg-slate-50 ${
                    role === 'admin' ? 'bg-amber-50/60' : ''
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {ADMIN_PROFILE.label}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Manage reports & match review
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1 shadow-md">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activePage === item.id
                  ? 'bg-[#1B365D] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
