import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivePage,
  ADMIN_PROFILE,
  AppNotification,
  ItemMatch,
  ItemReport,
  ReportStatus,
  ReportType,
  STUDENT_PROFILE,
  ToastItem,
  UserRole,
} from '../types';
import {
  createSeedMatches,
  createSeedNotifications,
  createSeedReports,
} from '../data/seedData';
import { scoreReportMatches } from '../services/aiService';

const STORAGE_KEYS = {
  reports: 'campusfind_v1_reports',
  matches: 'campusfind_v1_matches',
  notifications: 'campusfind_v1_notifications',
  role: 'campusfind_v1_role',
};

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

interface CampusFindContextValue {
  reports: ItemReport[];
  matches: ItemMatch[];
  notifications: AppNotification[];
  role: UserRole;
  activePage: ActivePage;
  selectedReportId: string | null;
  reportFormPresetType: ReportType;
  toasts: ToastItem[];
  isMatchingRunning: boolean;
  setRole: (role: UserRole) => void;
  navigate: (page: ActivePage, options?: { reportId?: string; presetType?: ReportType }) => void;
  openReportDetail: (reportId: string) => void;
  submitReport: (
    draft: Omit<ItemReport, 'id' | 'createdAt' | 'status'>
  ) => Promise<{ report: ItemReport; newMatches: ItemMatch[]; aiError?: string }>;
  runMatchCheckForReport: (
    reportId: string
  ) => Promise<{ newMatches: ItemMatch[]; aiError?: string }>;
  updateReport: (reportId: string, updates: Partial<ItemReport>) => void;
  updateReportStatus: (reportId: string, nextStatus: ReportStatus, byAdmin?: boolean) => void;
  deleteReport: (reportId: string) => void;
  flagReport: (reportId: string, reason: string) => void;
  unflagReport: (reportId: string) => void;
  claimMatch: (matchId: string) => void;
  confirmMatchAdmin: (matchId: string) => void;
  dismissMatch: (matchId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  dismissToast: (toastId: string) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  resetDemoData: () => void;
}

const CampusFindContext = createContext<CampusFindContextValue | null>(null);

export function CampusFindProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<ItemReport[]>(() =>
    loadFromStorage(STORAGE_KEYS.reports, createSeedReports)
  );
  const [matches, setMatches] = useState<ItemMatch[]>(() =>
    loadFromStorage(STORAGE_KEYS.matches, createSeedMatches)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.notifications, createSeedNotifications)
  );
  const [role, setRoleState] = useState<UserRole>(() =>
    loadFromStorage<UserRole>(STORAGE_KEYS.role, () => 'student')
  );
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportFormPresetType, setReportFormPresetType] = useState<ReportType>('lost');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isMatchingRunning, setIsMatchingRunning] = useState(false);

  // Persist to localStorage safely
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports));
    } catch {
      // Storage quota exceeded; keep in-memory state working smoothly
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.matches, JSON.stringify(matches));
    } catch {
      // Ignore quota errors
    }
  }, [matches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // Ignore quota errors
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.role, JSON.stringify(role));
    } catch {
      // Ignore
    }
  }, [role]);

  const dismissToast = useCallback((toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const addNotification = useCallback(
    (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      const created: AppNotification = {
        ...notif,
        id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const setRole = useCallback(
    (nextRole: UserRole) => {
      setRoleState(nextRole);
      if (nextRole === 'admin') {
        setActivePage('admin');
        pushToast({
          title: `Switched to ${ADMIN_PROFILE.label}`,
          description: 'Admin dashboard, moderation, and match review tools unlocked.',
          variant: 'info',
        });
      } else {
        setActivePage((prev) => (prev === 'admin' ? 'home' : prev));
        pushToast({
          title: `Switched to ${STUDENT_PROFILE.label}`,
          description: 'Viewing CampusFind as a university student.',
          variant: 'info',
        });
      }
    },
    [pushToast]
  );

  const navigate = useCallback(
    (page: ActivePage, options?: { reportId?: string; presetType?: ReportType }) => {
      if (options?.presetType) {
        setReportFormPresetType(options.presetType);
      }
      if (options?.reportId) {
        setSelectedReportId(options.reportId);
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const openReportDetail = useCallback((reportId: string) => {
    setSelectedReportId(reportId);
    setActivePage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const executeMatchingAgainstPool = useCallback(
    async (
      sourceReport: ItemReport,
      pool: ItemReport[],
      existingMatches: ItemMatch[]
    ): Promise<{ newMatches: ItemMatch[]; aiError?: string }> => {
      const oppositeType: ReportType = sourceReport.type === 'lost' ? 'found' : 'lost';
      const candidates = pool.filter(
        (r) =>
          r.id !== sourceReport.id &&
          r.type === oppositeType &&
          r.status !== 'Rejected' &&
          r.status !== 'Returned'
      );

      if (candidates.length === 0) {
        return { newMatches: [] };
      }

      setIsMatchingRunning(true);
      try {
        const scored = await scoreReportMatches(sourceReport, candidates);
        const createdMatches: ItemMatch[] = [];
        const matchedReportIds = new Set<string>();

        for (const result of scored) {
          if (result.score < 60) continue;
          const candidate = candidates.find((c) => c.id === result.candidateId);
          if (!candidate) continue;

          const lostReport = sourceReport.type === 'lost' ? sourceReport : candidate;
          const foundReport = sourceReport.type === 'found' ? sourceReport : candidate;

          const alreadyExists = existingMatches.some(
            (m) =>
              m.lostReportId === lostReport.id && m.foundReportId === foundReport.id
          );
          if (alreadyExists) continue;

          const newMatch: ItemMatch = {
            id: `MATCH-${Date.now().toString().slice(-5)}-${Math.random()
              .toString(36)
              .slice(2, 5)
              .toUpperCase()}`,
            lostReportId: lostReport.id,
            foundReportId: foundReport.id,
            score: result.score,
            reasoning: result.reasoning,
            matchingAttributes: result.matching_attributes,
            status: 'pending',
            createdAt: new Date().toISOString(),
          };

          createdMatches.push(newMatch);
          matchedReportIds.add(lostReport.id);
          matchedReportIds.add(foundReport.id);

          addNotification({
            reportId: lostReport.id,
            matchId: newMatch.id,
            recipientRole: 'all',
            title: `Potential match found (${newMatch.score}%)`,
            message: `Possible match found for lost "${lostReport.title}" (${newMatch.score}% match).`,
            kind: 'match',
          });

          const recipientEmail =
            lostReport.contactInfo.match(/[^\s]+@[^\s]+/)?.[0] ?? STUDENT_PROFILE.email;
          pushToast({
            title: `Email sent to ${recipientEmail}`,
            description: `Possible match found for your lost "${lostReport.title}" (${newMatch.score}% match).`,
            variant: 'email',
          });
        }

        if (createdMatches.length > 0) {
          setMatches((prev) => [...createdMatches, ...prev]);
          setReports((prev) =>
            prev.map((r) =>
              matchedReportIds.has(r.id) &&
              (r.status === 'Active' || r.status === 'Pending Review')
                ? { ...r, status: 'Matched' }
                : r
            )
          );
        }

        return { newMatches: createdMatches };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'AI matching engine unavailable.';
        return { newMatches: [], aiError: message };
      } finally {
        setIsMatchingRunning(false);
      }
    },
    [addNotification, pushToast]
  );

  const submitReport = useCallback(
    async (draft: Omit<ItemReport, 'id' | 'createdAt' | 'status'>) => {
      const nextNum = 1010 + reports.length;
      const newReport: ItemReport = {
        ...draft,
        id: `CF-${nextNum}`,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };

      const nextPool = [newReport, ...reports];
      setReports(nextPool);

      addNotification({
        reportId: newReport.id,
        recipientRole: 'admin',
        title: `New ${newReport.type} report filed`,
        message: `${newReport.reporterName} reported "${newReport.title}" near ${newReport.location}.`,
        kind: 'status',
      });

      const { newMatches, aiError } = await executeMatchingAgainstPool(
        newReport,
        nextPool,
        matches
      );

      if (newMatches.length === 0 && !aiError) {
        pushToast({
          title: 'Report published to CampusFind',
          description: `Your ${newReport.type} report "${newReport.title}" is now live. We will alert you when a match appears.`,
          variant: 'success',
        });
      } else if (aiError) {
        pushToast({
          title: 'Report saved (AI matching paused)',
          description: aiError,
          variant: 'error',
        });
      }

      return { report: newReport, newMatches, aiError };
    },
    [reports, matches, addNotification, executeMatchingAgainstPool, pushToast]
  );

  const runMatchCheckForReport = useCallback(
    async (reportId: string) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target) return { newMatches: [], aiError: 'Report not found.' };
      const res = await executeMatchingAgainstPool(target, reports, matches);
      if (res.aiError) {
        pushToast({
          title: 'AI Match Check Failed',
          description: res.aiError,
          variant: 'error',
        });
      } else if (res.newMatches.length === 0) {
        pushToast({
          title: 'Match scan complete',
          description: 'No new opposite-type reports scored 60% or above.',
          variant: 'info',
        });
      }
      return res;
    },
    [reports, matches, executeMatchingAgainstPool, pushToast]
  );

  const updateReport = useCallback(
    (reportId: string, updates: Partial<ItemReport>) => {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, ...updates } : r))
      );
      pushToast({
        title: 'Report updated',
        description: `Changes saved for report ${reportId}.`,
        variant: 'success',
      });
    },
    [pushToast]
  );

  const updateReportStatus = useCallback(
    (reportId: string, nextStatus: ReportStatus, byAdmin = true) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target) return;

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
      );

      if (byAdmin) {
        addNotification({
          reportId,
          recipientRole: 'student',
          title: `Report marked as ${nextStatus}`,
          message: `Lost & Found Office updated "${target.title}" to ${nextStatus}.`,
          kind: 'status',
        });

        const recipientEmail =
          target.contactInfo.match(/[^\s]+@[^\s]+/)?.[0] ?? STUDENT_PROFILE.email;
        pushToast({
          title: `Email sent to ${recipientEmail}`,
          description: `Status update: "${target.title}" is now marked as ${nextStatus}.`,
          variant: 'email',
        });
      }
    },
    [reports, addNotification, pushToast]
  );

  const deleteReport = useCallback(
    (reportId: string) => {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      setMatches((prev) =>
        prev.filter((m) => m.lostReportId !== reportId && m.foundReportId !== reportId)
      );
      if (selectedReportId === reportId) {
        setSelectedReportId(null);
        setActivePage(role === 'admin' ? 'admin' : 'home');
      }
      pushToast({
        title: 'Report deleted',
        description: `Report ${reportId} was permanently removed.`,
        variant: 'info',
      });
    },
    [selectedReportId, role, pushToast]
  );

  const flagReport = useCallback(
    (reportId: string, reason: string) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target) return;
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, flagged: true, flagReason: reason } : r
        )
      );
      addNotification({
        reportId,
        recipientRole: 'admin',
        title: 'Report flagged for moderation',
        message: `"${target.title}" was flagged: ${reason}`,
        kind: 'flag',
      });
      pushToast({
        title: 'Report flagged',
        description: 'Sent to the Lost & Found Office moderation queue.',
        variant: 'info',
      });
    },
    [reports, addNotification, pushToast]
  );

  const unflagReport = useCallback(
    (reportId: string) => {
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, flagged: false, flagReason: undefined } : r
        )
      );
      pushToast({
        title: 'Flag cleared',
        description: `Report ${reportId} cleared from moderation queue.`,
        variant: 'success',
      });
    },
    [pushToast]
  );

  const claimMatch = useCallback(
    (matchId: string) => {
      const match = matches.find((m) => m.id === matchId);
      if (!match) return;

      const lostReport = reports.find((r) => r.id === match.lostReportId);
      const foundReport = reports.find((r) => r.id === match.foundReportId);

      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, status: 'claimed' } : m))
      );

      setReports((prev) =>
        prev.map((r) =>
          r.id === match.lostReportId || r.id === match.foundReportId
            ? { ...r, status: 'Claimed' }
            : r
        )
      );

      addNotification({
        reportId: match.foundReportId,
        matchId: match.id,
        recipientRole: 'admin',
        title: 'Student claimed matched item',
        message: `Claim submitted linking "${lostReport?.title ?? match.lostReportId}" and "${foundReport?.title ?? match.foundReportId}".`,
        kind: 'claim',
      });

      const recipientEmail =
        lostReport?.contactInfo.match(/[^\s]+@[^\s]+/)?.[0] ?? STUDENT_PROFILE.email;
      pushToast({
        title: `Email sent to ${recipientEmail}`,
        description: `Claim confirmed! Pick up instructions sent for "${foundReport?.keptAt ?? 'Lost & Found Office'}".`,
        variant: 'email',
      });
    },
    [matches, reports, addNotification, pushToast]
  );

  const confirmMatchAdmin = useCallback(
    (matchId: string) => {
      const match = matches.find((m) => m.id === matchId);
      if (!match) return;
      const lostReport = reports.find((r) => r.id === match.lostReportId);

      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, status: 'confirmed' } : m))
      );
      setReports((prev) =>
        prev.map((r) =>
          r.id === match.lostReportId || r.id === match.foundReportId
            ? { ...r, status: 'Matched' }
            : r
        )
      );

      addNotification({
        reportId: match.lostReportId,
        matchId: match.id,
        recipientRole: 'student',
        title: 'Match confirmed by Lost & Found Office',
        message: `Admin confirmed the ${match.score}% match for "${lostReport?.title ?? match.lostReportId}". Ready for pickup verification.`,
        kind: 'match',
      });

      const recipientEmail =
        lostReport?.contactInfo.match(/[^\s]+@[^\s]+/)?.[0] ?? STUDENT_PROFILE.email;
      pushToast({
        title: `Email sent to ${recipientEmail}`,
        description: `The Lost & Found Office confirmed your match (${match.score}%) for "${lostReport?.title ?? 'your item'}".`,
        variant: 'email',
      });
    },
    [matches, reports, addNotification, pushToast]
  );

  const dismissMatch = useCallback(
    (matchId: string) => {
      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, status: 'dismissed' } : m))
      );
      pushToast({
        title: 'Match dismissed',
        description: 'This candidate pair has been removed from suggested matches.',
        variant: 'info',
      });
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resetDemoData = useCallback(() => {
    const freshReports = createSeedReports();
    const freshMatches = createSeedMatches();
    const freshNotifications = createSeedNotifications();
    setReports(freshReports);
    setMatches(freshMatches);
    setNotifications(freshNotifications);
    localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(freshReports));
    localStorage.setItem(STORAGE_KEYS.matches, JSON.stringify(freshMatches));
    localStorage.setItem(
      STORAGE_KEYS.notifications,
      JSON.stringify(freshNotifications)
    );
    pushToast({
      title: 'Demo data restored',
      description: 'Reset to 9 sample campus reports, 2 AI matches, and initial alerts.',
      variant: 'success',
    });
  }, [pushToast]);

  return (
    <CampusFindContext.Provider
      value={{
        reports,
        matches,
        notifications,
        role,
        activePage,
        selectedReportId,
        reportFormPresetType,
        toasts,
        isMatchingRunning,
        setRole,
        navigate,
        openReportDetail,
        submitReport,
        runMatchCheckForReport,
        updateReport,
        updateReportStatus,
        deleteReport,
        flagReport,
        unflagReport,
        claimMatch,
        confirmMatchAdmin,
        dismissMatch,
        markNotificationRead,
        markAllNotificationsRead,
        dismissToast,
        pushToast,
        resetDemoData,
      }}
    >
      {children}
    </CampusFindContext.Provider>
  );
}

export function useCampusFind() {
  const ctx = useContext(CampusFindContext);
  if (!ctx) {
    throw new Error('useCampusFind must be used inside CampusFindProvider');
  }
  return ctx;
}
