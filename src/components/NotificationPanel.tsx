import React from 'react';
import { Bell, CheckCheck, Flag, GitCompare, Info } from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import { formatRelativeTime } from '../utils/imageUtils';

interface NotificationPanelProps {
  onClose: () => void;
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  const {
    notifications,
    role,
    markNotificationRead,
    markAllNotificationsRead,
    openReportDetail,
  } = useCampusFind();

  const relevantNotifications = notifications.filter(
    (n) => n.recipientRole === 'all' || n.recipientRole === role
  );

  const unreadCount = relevantNotifications.filter((n) => !n.read).length;

  const handleOpen = (notificationId: string, reportId: string) => {
    markNotificationRead(notificationId);
    openReportDetail(reportId);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="Notifications"
      className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 z-50 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {unreadCount} unread
          </span>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1B365D] hover:text-[#24477A] whitespace-nowrap transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
        {relevantNotifications.length === 0 ? (
          <div className="py-10 px-6 text-center">
            <Bell className="w-6 h-6 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">All caught up</p>
            <p className="text-xs text-slate-500 mt-1">
              Match alerts and status updates will appear here.
            </p>
          </div>
        ) : (
          relevantNotifications.map((item) => {
            const Icon =
              item.kind === 'match'
                ? GitCompare
                : item.kind === 'flag'
                ? Flag
                : Info;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpen(item.id, item.reportId)}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors hover:bg-slate-50 ${
                  item.read ? 'bg-white' : 'bg-blue-50/40'
                }`}
              >
                <div
                  className={`mt-0.5 p-1.5 rounded-md shrink-0 ${
                    item.kind === 'match'
                      ? 'bg-amber-50 text-amber-700'
                      : item.kind === 'flag'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-slate-100 text-[#1B365D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p
                      className={`text-xs leading-snug truncate ${
                        item.read
                          ? 'font-medium text-slate-700'
                          : 'font-semibold text-slate-900'
                      }`}
                    >
                      {item.title}
                    </p>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed line-clamp-2">
                    {item.message}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
