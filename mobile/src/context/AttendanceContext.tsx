import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  computeAttendanceSummary,
  DEFAULT_SHIFT_POLICY,
  formatDateKey,
  parseQrPayload,
} from '../lib/attendance-engine';
import { supabase } from '../lib/supabase';
import { buildStudentNotifications } from '../lib/supabaseMappers';
import {
  fetchStudentPortalData,
  insertStudentLeave,
  restoreStudentSession,
  sendStudentPasswordReset,
  signInStudent,
  signOutStudent,
  submitQrScanRpc,
  uploadLeaveAttachment,
  type GateRuntimePolicy,
} from '../services/studentService';
import type {
  AttendanceRecord,
  AttendanceSummary,
  LeaveRequest,
  LeaveType,
  NotificationItem,
  UserProfile,
} from '../types/attendance';

const READ_NOTIFS_KEY = 'hellosense_read_notifs_v1';

const EMPTY_USER: UserProfile = {
  id: '',
  name: '',
  role: 'Siswa',
  department: '',
  email: '',
  employeeCode: '',
  avatarInitials: 'HS',
  accountStatus: 'Active',
};

const DEFAULT_GATE_POLICY: GateRuntimePolicy = {
  ...DEFAULT_SHIFT_POLICY,
  qrMode: 'Dynamic 5s',
  status: 'Online',
  gateName: 'Main Gate QR A1',
};

export interface ScanQrResult {
  success: boolean;
  action?: 'check_in';
  record?: AttendanceRecord;
  error?: string;
}

interface AttendanceContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
  policy: GateRuntimePolicy;
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
  notifications: NotificationItem[];
  unreadCount: number;
  todayRecord: AttendanceRecord | undefined;
  summaryThisMonth: AttendanceSummary;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  refreshData: () => Promise<void>;
  scanQrAttendance: (rawQr: string) => Promise<ScanQrResult>;
  submitLeaveRequest: (input: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachmentName?: string;
    attachmentUri?: string;
    attachmentMimeType?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export function AttendanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile>(EMPTY_USER);
  const [policy, setPolicy] = useState<GateRuntimePolicy>(DEFAULT_GATE_POLICY);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadPortalData = useCallback(async (uid: string, studentId: string) => {
    const portal = await fetchStudentPortalData(uid, studentId);
    setUser(portal.profile);
    setPolicy(portal.policy);
    setRecords(portal.records);
    setLeaves(portal.leaves);
  }, []);

  const refreshData = useCallback(async () => {
    if (!authUserId || !user.id) return;
    try {
      await loadPortalData(authUserId, user.id);
    } catch {
      // Keep current snapshot on transient network hiccup
    }
  }, [authUserId, user.id, loadPortalData]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rawReads = await AsyncStorage.getItem(READ_NOTIFS_KEY);
        if (rawReads && mounted) {
          setReadNotifIds(new Set(JSON.parse(rawReads) as string[]));
        }
      } catch {
        // Ignore storage error
      }

      try {
        const session = await restoreStudentSession();
        if (session && mounted) {
          const portal = await fetchStudentPortalData(session.authUserId, session.profile.id);
          if (!mounted) return;
          setAuthUserId(portal.authUserId);
          setUser(portal.profile);
          setPolicy(portal.policy);
          setRecords(portal.records);
          setLeaves(portal.leaves);
        }
      } catch {
        if (mounted) {
          setAuthUserId(null);
          setUser(EMPTY_USER);
        }
      } finally {
        if (mounted) setHydrated(true);
      }
    })();

    if (!supabase) return () => { mounted = false; };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAuthUserId(null);
        setUser(EMPTY_USER);
        setRecords([]);
        setLeaves([]);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadPortalData]);

  useEffect(() => {
    if (!authUserId || !user.id || !supabase) return;

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        refreshData();
      }, 250);
    };

    const channel = supabase
      .channel(`hellosense-student-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance',
          filter: `student_id=eq.${user.id}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leaves',
          filter: `student_id=eq.${user.id}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
          filter: `id=eq.${user.id}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      supabase?.removeChannel(channel);
    };
  }, [authUserId, user.id, refreshData]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await signInStudent(email, password);
      if (!res.ok || !res.profile || !res.authUserId) {
        return { ok: false, error: res.error || 'Gagal login.' };
      }
      try {
        const portal = await fetchStudentPortalData(res.authUserId, res.profile.id);
        setAuthUserId(portal.authUserId);
        setUser(portal.profile);
        setPolicy(portal.policy);
        setRecords(portal.records);
        setLeaves(portal.leaves);
      } catch (err) {
        await signOutStudent();
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Gagal memuat data presensi siswa.',
        };
      }
      return { ok: true };
    },
    []
  );

  const logout = useCallback(async () => {
    await signOutStudent();
    setAuthUserId(null);
    setUser(EMPTY_USER);
    setRecords([]);
    setLeaves([]);
  }, []);

  const scanQrAttendance = useCallback(
    async (rawQr: string): Promise<ScanQrResult> => {
      if (user.accountStatus === 'Suspended') {
        return {
          success: false,
          error: 'Akun siswa berstatus Suspended. Hubungi admin sekolah.',
        };
      }

      const requireDynamic = policy.qrMode !== 'Static Poster';
      const parsed = parseQrPayload(rawQr, new Date(), { requireDynamic });
      if (!parsed.valid) {
        return { success: false, error: parsed.error };
      }

      const rpcRes = await submitQrScanRpc(parsed);
      if (!rpcRes.ok) {
        return {
          success: false,
          error: rpcRes.error || 'Presensi QR ditolak oleh server.',
        };
      }

      await refreshData();

      const scanDateKey = formatDateKey(new Date());
      const isLate = rpcRes.status === 'Late Check-in';

      const freshRecord: AttendanceRecord = {
        date: scanDateKey,
        status: isLate ? 'terlambat' : 'hadir',
        checkInTime:
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(new Date(rpcRes.checkedInAt || Date.now())) + ' WIB',
        qrLocation: parsed.location || policy.gateName,
        qrCodeValue: parsed.code,
        note: isLate
          ? `Check-in melewati batas ${policy.onTimeLimit} WIB`
          : 'Presensi QR tercatat tepat waktu',
        autoGenerated: false,
      };

      return { success: true, action: 'check_in', record: freshRecord };
    },
    [user.accountStatus, policy.qrMode, policy.gateName, policy.onTimeLimit, refreshData]
  );

  const submitLeaveRequest = useCallback(
    async (input: {
      type: LeaveType;
      startDate: string;
      endDate: string;
      reason: string;
      attachmentName?: string;
      attachmentUri?: string;
      attachmentMimeType?: string;
    }) => {
      if (!authUserId || !user.id) {
        return { ok: false, error: 'Sesi siswa tidak aktif.' };
      }
      if (!input.startDate || !input.endDate) {
        return { ok: false, error: 'Tanggal mulai dan selesai wajib diisi.' };
      }
      if (input.endDate < input.startDate) {
        return {
          ok: false,
          error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
        };
      }
      if (input.reason.trim().length < 5) {
        return {
          ok: false,
          error: 'Mohon isi keterangan minimal 5 karakter.',
        };
      }

      try {
        let attachmentPath: string | undefined;
        if (input.attachmentUri) {
          attachmentPath = await uploadLeaveAttachment(
            authUserId,
            input.attachmentUri,
            input.attachmentName,
            input.attachmentMimeType
          );
        }

        await insertStudentLeave({
          studentId: user.id,
          type: input.type,
          startDate: input.startDate,
          endDate: input.endDate,
          reason: input.reason,
          attachmentName: input.attachmentName,
          attachmentPath,
        });

        await refreshData();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Gagal mengirim pengajuan.',
        };
      }
    },
    [authUserId, user.id, refreshData]
  );

  const persistReadSet = useCallback((next: Set<string>) => {
    AsyncStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(Array.from(next))).catch(() => {});
  }, []);

  const notifications = useMemo(
    () => buildStudentNotifications(records, leaves, policy, readNotifIds),
    [records, leaves, policy, readNotifIds]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setReadNotifIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        persistReadSet(next);
        return next;
      });
    },
    [persistReadSet]
  );

  const markAllNotificationsRead = useCallback(() => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      for (const n of notifications) next.add(n.id);
      persistReadSet(next);
      return next;
    });
  }, [notifications, persistReadSet]);

  const todayKey = formatDateKey(new Date());
  const todayRecord = useMemo(
    () => records.find((r) => r.date === todayKey),
    [records, todayKey]
  );

  const monthPrefix = todayKey.slice(0, 7);
  const summaryThisMonth = useMemo(
    () => computeAttendanceSummary(records, monthPrefix),
    [records, monthPrefix]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo<AttendanceContextValue>(
    () => ({
      hydrated,
      isAuthenticated: Boolean(authUserId && user.id),
      user,
      policy,
      records,
      leaves,
      notifications,
      unreadCount,
      todayRecord,
      summaryThisMonth,
      login,
      logout,
      sendPasswordReset: sendStudentPasswordReset,
      refreshData,
      scanQrAttendance,
      submitLeaveRequest,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      hydrated,
      authUserId,
      user,
      policy,
      records,
      leaves,
      notifications,
      unreadCount,
      todayRecord,
      summaryThisMonth,
      login,
      logout,
      refreshData,
      scanQrAttendance,
      submitLeaveRequest,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return (
    <AttendanceContext.Provider value={value}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) {
    throw new Error('useAttendance must be used within AttendanceProvider');
  }
  return ctx;
}
