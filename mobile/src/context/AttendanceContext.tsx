import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildInitialSeedData,
  DEMO_ARTICLES,
  DEMO_USER,
} from '../data/seed';
import {
  computeAttendanceSummary,
  DEFAULT_SHIFT_POLICY,
  determineCheckInStatus,
  evaluateAlphaRecords,
  formatDateKey,
  formatIndonesianDate,
  formatWibTime,
  parseQrPayload,
} from '../lib/attendance-engine';
import type {
  ArticleItem,
  AttendanceRecord,
  AttendanceSummary,
  LeaveRequest,
  LeaveType,
  NotificationItem,
  ShiftPolicy,
  UserProfile,
} from '../types/attendance';

const STORAGE_KEY = 'hellosense_student_state_v2';

interface PersistedState {
  isAuthenticated: boolean;
  user: UserProfile;
  policy: ShiftPolicy;
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
  notifications: NotificationItem[];
}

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
  policy: ShiftPolicy;
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
  articles: ArticleItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  todayRecord: AttendanceRecord | undefined;
  summaryThisMonth: AttendanceSummary;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  updatePolicy: (next: Partial<ShiftPolicy>) => void;
  scanQrAttendance: (rawQr: string, customNow?: Date) => ScanQrResult;
  submitLeaveRequest: (input: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachmentName?: string;
    attachmentUri?: string;
  }) => { ok: boolean; error?: string };
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  simulateAlphaToday: () => void;
  resetDemoData: () => Promise<void>;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export function AttendanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile>(DEMO_USER);
  const [policy, setPolicy] = useState<ShiftPolicy>(DEFAULT_SHIFT_POLICY);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const persistState = useCallback(async (next: PersistedState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors in restricted web/private contexts
    }
  }, []);

  const hydrate = useCallback(async () => {
    const now = new Date();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const activePolicy = parsed.policy || DEFAULT_SHIFT_POLICY;
        const activeLeaves = parsed.leaves || [];
        const alphaEval = evaluateAlphaRecords(
          parsed.records || [],
          now,
          activePolicy,
          [],
          false,
          activeLeaves
        );
        const nextNotifs = [...(parsed.notifications || [])];
        if (alphaEval.newlyMarkedAlphaDates.length > 0) {
          nextNotifs.unshift({
            id: `notif-alpha-${Date.now()}`,
            title: 'Status Alpha Otomatis',
            subtitle: `${alphaEval.newlyMarkedAlphaDates.length} hari kerja tanpa presensi QR ditandai Alpha.`,
            dateLabel: 'Baru saja',
            type: 'alpha',
            read: false,
          });
        }
        setIsAuthenticated(Boolean(parsed.isAuthenticated));
        setUser(parsed.user ? { ...DEMO_USER, ...parsed.user } : DEMO_USER);
        setPolicy(activePolicy);
        setRecords(alphaEval.records);
        setLeaves(activeLeaves);
        setNotifications(nextNotifs);
        setHydrated(true);
        return;
      }
    } catch {
      // Fall back to fresh seed data
    }

    const seeded = buildInitialSeedData(now);
    const evaluated = evaluateAlphaRecords(
      seeded.records,
      now,
      DEFAULT_SHIFT_POLICY,
      [],
      false,
      seeded.leaves
    );
    setIsAuthenticated(false);
    setUser(DEMO_USER);
    setPolicy(DEFAULT_SHIFT_POLICY);
    setRecords(evaluated.records);
    setLeaves(seeded.leaves);
    setNotifications(seeded.notifications);
    setHydrated(true);
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    persistState({
      isAuthenticated,
      user,
      policy,
      records,
      leaves,
      notifications,
    });
  }, [
    hydrated,
    isAuthenticated,
    user,
    policy,
    records,
    leaves,
    notifications,
    persistState,
  ]);

  const login = useCallback((email: string, password: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Masukkan alamat email yang valid.' };
    }
    if (password.trim().length < 6) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }
    setUser((prev) => ({
      ...prev,
      email: cleanEmail,
    }));
    setIsAuthenticated(true);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
  }, []);

  const updatePolicy = useCallback(
    (next: Partial<ShiftPolicy>) => {
      setPolicy((prev) => {
        const merged = { ...prev, ...next };
        const evaluated = evaluateAlphaRecords(
          records.filter((r) => !(r.date === formatDateKey(new Date()) && r.status === 'alpha' && r.autoGenerated)),
          new Date(),
          merged,
          [],
          false,
          leaves
        );
        setRecords(evaluated.records);
        return merged;
      });
    },
    [records, leaves]
  );

  const scanQrAttendance = useCallback(
    (rawQr: string, customNow?: Date): ScanQrResult => {
      if (user.accountStatus === 'Suspended') {
        return {
          success: false,
          error: 'Akun siswa berstatus Suspended. Hubungi admin sekolah.',
        };
      }

      const now = customNow || new Date();
      const parsed = parseQrPayload(rawQr, now, { requireDynamic: true });
      if (!parsed.valid) {
        return { success: false, error: parsed.error };
      }

      const todayKey = formatDateKey(now);
      const timeLabel = formatWibTime(now);
      const existing = records.find((r) => r.date === todayKey);

      const approvedLeaveToday = leaves.find(
        (lv) =>
          lv.status === 'Disetujui' &&
          todayKey >= lv.startDate &&
          todayKey <= lv.endDate
      );

      if (
        approvedLeaveToday ||
        (existing && (existing.status === 'izin' || existing.status === 'sakit'))
      ) {
        const leaveLabel =
          approvedLeaveToday?.type ?? (existing?.status === 'sakit' ? 'sakit' : 'izin');
        return {
          success: false,
          error: `Hari ini Anda sedang tercatat ${leaveLabel.toUpperCase()} yang disetujui.`,
        };
      }

      if (existing && existing.checkInTime) {
        return {
          success: false,
          error: `Anda sudah melakukan Absen Masuk hari ini (${existing.checkInTime}).`,
        };
      }

      const status = determineCheckInStatus(now, policy);
      const newRecord: AttendanceRecord = {
        date: todayKey,
        status,
        checkInTime: timeLabel,
        qrLocation: parsed.location,
        qrCodeValue: parsed.code,
        note:
          status === 'terlambat'
            ? `Check-in melewati batas ${policy.onTimeLimit} WIB`
            : 'Presensi QR tercatat tepat waktu',
        autoGenerated: false,
      };

      setRecords((prev) => {
        const filtered = prev.filter((r) => r.date !== todayKey);
        return [newRecord, ...filtered].sort((a, b) =>
          b.date.localeCompare(a.date)
        );
      });

      setNotifications((prev) => [
        {
          id: `notif-in-${Date.now()}`,
          title:
            status === 'hadir'
              ? 'Absen Masuk Berhasil'
              : 'Absen Masuk (Terlambat)',
          subtitle: `Scan QR di ${parsed.location} • ${timeLabel}`,
          dateLabel: 'Baru saja',
          type: status === 'hadir' ? 'success' : 'warning',
          read: false,
        },
        ...prev,
      ]);

      return { success: true, action: 'check_in', record: newRecord };
    },
    [records, leaves, policy, user.accountStatus]
  );

  const submitLeaveRequest = useCallback(
    (input: {
      type: LeaveType;
      startDate: string;
      endDate: string;
      reason: string;
      attachmentName?: string;
      attachmentUri?: string;
    }) => {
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

      const now = new Date();
      const newLeave: LeaveRequest = {
        id: `lv-${Date.now()}`,
        type: input.type,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason.trim(),
        attachmentName: input.attachmentName,
        attachmentUri: input.attachmentUri,
        status: 'Menunggu',
        createdAt: `${formatIndonesianDate(now)} • ${formatWibTime(now)}`,
      };

      setLeaves((prev) => [newLeave, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-lv-${Date.now()}`,
          title: `Pengajuan ${input.type === 'izin' ? 'Izin' : 'Sakit'} Terkirim`,
          subtitle: `Tanggal ${input.startDate}${
            input.endDate !== input.startDate ? ` s/d ${input.endDate}` : ''
          } menunggu persetujuan wali kelas/admin.`,
          dateLabel: 'Baru saja',
          type: 'info',
          read: false,
        },
        ...prev,
      ]);
      return { ok: true };
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const simulateAlphaToday = useCallback(() => {
    const now = new Date();
    const todayKey = formatDateKey(now);
    const hasToday = records.some((r) => r.date === todayKey);
    if (hasToday) return;

    const alphaRecord: AttendanceRecord = {
      date: todayKey,
      status: 'alpha',
      note: `Simulasi melewati batas ${policy.alphaCutoff} WIB tanpa scan QR`,
      autoGenerated: true,
    };

    setRecords((prev) =>
      [alphaRecord, ...prev].sort((a, b) => b.date.localeCompare(a.date))
    );
    setNotifications((prev) => [
      {
        id: `notif-alpha-sim-${Date.now()}`,
        title: 'Peringatan Alpha Hari Ini',
        subtitle: `Anda tidak melakukan scan QR sebelum ${policy.alphaCutoff} WIB.`,
        dateLabel: 'Baru saja',
        type: 'alpha',
        read: false,
      },
      ...prev,
    ]);
  }, [records, policy.alphaCutoff]);

  const resetDemoData = useCallback(async () => {
    const now = new Date();
    const seeded = buildInitialSeedData(now);
    const evaluated = evaluateAlphaRecords(
      seeded.records,
      now,
      policy,
      [],
      false,
      seeded.leaves
    );
    setPolicy(DEFAULT_SHIFT_POLICY);
    setRecords(evaluated.records);
    setLeaves(seeded.leaves);
    setNotifications(seeded.notifications);
  }, [policy]);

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
      isAuthenticated,
      user,
      policy,
      records,
      leaves,
      articles: DEMO_ARTICLES,
      notifications,
      unreadCount,
      todayRecord,
      summaryThisMonth,
      login,
      logout,
      updatePolicy,
      scanQrAttendance,
      submitLeaveRequest,
      markNotificationRead,
      markAllNotificationsRead,
      simulateAlphaToday,
      resetDemoData,
    }),
    [
      hydrated,
      isAuthenticated,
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
      updatePolicy,
      scanQrAttendance,
      submitLeaveRequest,
      markNotificationRead,
      markAllNotificationsRead,
      simulateAlphaToday,
      resetDemoData,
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
