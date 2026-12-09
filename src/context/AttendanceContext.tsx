import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import type { AttendanceHistoryDbRow } from '@/lib/supabaseMappers';
import {
  approveRecapRpc,
  bulkUpdateStudentsRecord,
  createClassRecord,
  createLeaveRecord,
  deleteClassRpc,
  deleteLeaveRecord,
  fetchDashboardBootstrap,
  markStudentAttendanceRpc,
  notifyGuardianRpc,
  renameClassRpc,
  reviewLeaveRpc,
  updateBellScheduleRpc,
  updateGateSettings,
  updateStudentRecord,
  type EditableStudentFields,
} from '@/services/attendanceService';
import {
  bulkDeleteStudentAccounts,
  createStaffAccount,
  createStudentAccount,
  deleteStaffAccount,
  deleteStudentAccount,
  importStudentAccounts,
  resetStudentPassword,
} from '@/services/adminService';
import {
  restoreStaffSession,
  sendStaffPasswordReset,
  signInStaff,
  signOutStaff,
} from '@/services/authService';
import { deriveClassShortLabel, formatAlphaCutoffLabel, formatBellCutoffLabel } from '@/lib/attendanceMetrics';
import type {
  AttendanceStatus,
  BellSchedule,
  LeaveRequest,
  NavPage,
  QrScanEvent,
  QrStation,
  SchoolClass,
  StaffMember,
  StaffRole,
  Student,
  UserGender,
} from '@/types/attendance';

export interface AddStaffInput {
  name: string;
  email: string;
  role: StaffRole;
  password: string;
  gender?: UserGender;
}

export interface AddStudentInput {
  name: string;
  homeroom: string;
  classGroup: Student['classGroup'];
  email: string;
  allowedZones: string[];
  guardianName?: string;
  guardianPhone?: string;
  password?: string;
  gender?: UserGender;
}

export interface AddClassInput {
  name: string;
  shortLabel?: string;
  homeroomTeacher?: string;
  room?: string;
}

export interface AddLeaveInput {
  studentId: string;
  leaveType: LeaveRequest['leaveType'];
  startDate?: string;
  endDate?: string;
  dateRange: string;
  days: number;
  reason: string;
  attachmentName?: string;
  attachmentUrl?: string;
  autoApprove?: boolean;
}

const DEFAULT_BELL_SCHEDULE: BellSchedule = {
  startTimeMin: 7 * 60,
  graceMinutes: 0,
  alphaCutoffMin: 12 * 60,
};

const EMPTY_STAFF: StaffMember = {
  id: '',
  name: 'Staff',
  email: '',
  role: 'Coordinator',
  portraitSeed: 1,
  gender: 'Female',
};

interface AttendanceContextValue {
  isAuthenticated: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  loginStaff: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutStaff: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  students: Student[];
  classes: SchoolClass[];
  stations: QrStation[];
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
  bellSchedule: BellSchedule;
  staff: StaffMember[];
  activeStaff: StaffMember;
  historyRows: AttendanceHistoryDbRow[];
  refreshAll: () => Promise<void>;
  addStaff: (input: AddStaffInput) => Promise<StaffMember | null>;
  removeStaff: (staffId: string) => Promise<void>;
  addStudentModalOpen: boolean;
  setAddStudentModalOpen: (open: boolean) => void;
  manageClassesModalOpen: boolean;
  setManageClassesModalOpen: (open: boolean) => void;
  importStudentsModalOpen: boolean;
  setImportStudentsModalOpen: (open: boolean) => void;
  addLeaveModalOpen: boolean;
  setAddLeaveModalOpen: (open: boolean) => void;
  addLeaveStudentId: string | null;
  openAddLeaveModal: (studentId?: string) => void;
  kioskOpen: boolean;
  setKioskOpen: (open: boolean) => void;
  selectedStudentId: string | null;
  setSelectedStudentId: (id: string | null, tab?: 'overview' | 'account') => void;
  selectedStudentTab: 'overview' | 'account';
  addStudent: (
    input: AddStudentInput
  ) => Promise<{ studentId: string; studentCode: string; temporaryPassword?: string } | null>;
  importStudentsBatch: (rows: AddStudentInput[]) => Promise<number>;
  updateStudent: (studentId: string, updates: EditableStudentFields) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  bulkDeleteStudents: (studentIds: string[]) => Promise<void>;
  bulkUpdateStudents: (
    studentIds: string[],
    updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
  ) => Promise<void>;
  markStudentAttendance: (
    studentId: string,
    status: AttendanceStatus,
    customNote?: string
  ) => Promise<void>;
  bulkMarkAttendance: (studentIds: string[], status: AttendanceStatus) => Promise<void>;
  notifyGuardian: (studentId: string, noteOverride?: string) => Promise<void>;
  addClass: (input: AddClassInput) => Promise<SchoolClass | null>;
  updateClass: (classId: string, updates: Partial<Omit<SchoolClass, 'id'>>) => Promise<boolean>;
  deleteClass: (classId: string, reassignToClassName?: string) => Promise<boolean>;
  setStudentPassword: (studentId: string, newPassword: string) => Promise<boolean>;
  updateStation: (
    stationId: string,
    updates: Partial<Pick<QrStation, 'name' | 'zone' | 'location' | 'qrMode' | 'refreshIntervalSec'>>
  ) => Promise<void>;
  toggleStationStatus: (stationId: string) => Promise<void>;
  setStationMode: (stationId: string, mode: QrStation['directionMode']) => Promise<void>;
  setStationQrMode: (stationId: string, qrMode: QrStation['qrMode']) => Promise<void>;
  setStationRefreshInterval: (stationId: string, sec: number) => Promise<void>;
  setAllStationsStatus: (status: 'Online' | 'Offline') => Promise<void>;
  addLeaveRequest: (input: AddLeaveInput) => Promise<boolean>;
  updateLeaveStatus: (leaveId: string, approvalStatus: 'Approved' | 'Declined') => Promise<void>;
  approveAllPendingLeaves: () => Promise<void>;
  deleteLeaveRequest: (leaveId: string) => Promise<void>;
  updateBellSchedule: (next: BellSchedule, recalculateToday?: boolean) => Promise<void>;
  approveRecap: (studentId: string) => Promise<void>;
  approveAllVerifiedRecaps: () => Promise<void>;
  unreadAlertsCount: number;
  clearUnreadAlerts: () => void;
  demoNow: Date | null;
  effectiveNow: Date;
  setDemoNow: (next: Date | null) => Promise<void>;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

function getLocalTodayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [addStudentModalOpen, setAddStudentModalOpen] = useState(false);
  const [manageClassesModalOpen, setManageClassesModalOpen] = useState(false);
  const [importStudentsModalOpen, setImportStudentsModalOpen] = useState(false);
  const [addLeaveModalOpen, setAddLeaveModalOpen] = useState(false);
  const [addLeaveStudentId, setAddLeaveStudentId] = useState<string | null>(null);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentIdState] = useState<string | null>(null);
  const [selectedStudentTab, setSelectedStudentTab] = useState<'overview' | 'account'>('overview');
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [demoNow, setDemoNowState] = useState<Date | null>(() => {
    try {
      const saved = localStorage.getItem('hellosense_demo_now');
      if (!saved) return null;
      const parsed = new Date(saved);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    } catch {
      return null;
    }
  });

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [stations, setStations] = useState<QrStation[]>([]);
  const [events, setEvents] = useState<QrScanEvent[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [bellSchedule, setBellSchedule] = useState<BellSchedule>(DEFAULT_BELL_SCHEDULE);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [historyRows, setHistoryRows] = useState<AttendanceHistoryDbRow[]>([]);

  const refreshTimerRef = useRef<number | null>(null);

  const setSelectedStudentId = (id: string | null, tab: 'overview' | 'account' = 'overview') => {
    setSelectedStudentTab(tab);
    setSelectedStudentIdState(id);
  };

  const openAddLeaveModal = (studentId?: string) => {
    setAddLeaveStudentId(studentId ?? null);
    setAddLeaveModalOpen(true);
  };

  const refreshAll = useCallback(async () => {
    setDataLoading(true);
    try {
      const snap = await fetchDashboardBootstrap();
      setStudents(snap.students);
      setClasses(snap.classes);
      setStations([snap.station]);
      setEvents(snap.events);
      setLeaveRequests(snap.leaveRequests);
      setBellSchedule(snap.bellSchedule);
      setStaff(snap.staff);
      setHistoryRows(snap.historyRows);
    } catch (err) {
      toast.error('Failed to sync with Supabase', {
        description: err instanceof Error ? err.message : 'Check network and Supabase env.',
      });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    restoreStaffSession()
      .then((member) => {
        if (!active) return;
        setActiveStaff(member);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setActiveStaff(null);
        setStudents([]);
        setEvents([]);
        setLeaveRequests([]);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!activeStaff) return;
    refreshAll();
  }, [activeStaff, refreshAll]);

  useEffect(() => {
    if (!activeStaff || !supabase) return;

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = window.setTimeout(() => {
        refreshAll();
      }, 250);
    };

    const channel = supabase
      .channel('hellosense-staff-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scans' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setUnreadAlertsCount((c) => c + 1);
          const row = (payload.new ?? {}) as {
            student_name?: string | null;
            scanned_student_code?: string | null;
            result?: string | null;
            station_name?: string | null;
            scan_method?: string | null;
          };
          const who = row.student_name || row.scanned_student_code || 'Student';
          const where = row.station_name || 'Main Gate QR A1';
          const via = row.scan_method || 'Mobile App';
          if (row.result === 'Granted') {
            toast.success(`${who} checked in`, {
              description: `${where} · ${via}`,
            });
          } else if (row.result) {
            toast.error(`${who} — ${row.result}`, {
              description: `${where} · ${via}`,
            });
          }
        }
        scheduleRefresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaves' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gate' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'classes' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current);
      }
      supabase?.removeChannel(channel);
    };
  }, [activeStaff, refreshAll]);

  const setDemoNow = useCallback(
    async (next: Date | null) => {
      setDemoNowState(next);
      try {
        if (next) {
          localStorage.setItem('hellosense_demo_now', next.toISOString());
        } else {
          localStorage.removeItem('hellosense_demo_now');
        }
      } catch {
        // ignore storage errors
      }
      if (supabase) {
        try {
          await supabase.rpc('set_demo_clock', {
            p_demo_now_iso: next ? next.toISOString() : null,
          });
        } catch {
          // 006_demo_clock.sql not yet applied on remote DB; local demo clock still works
        }
      }
      if (next) {
        toast.success(
          `Demo Clock set to ${next.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })} ${next.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })}`
        );
      } else {
        toast.success('Demo Clock reset to Live time');
      }
      if (activeStaff) {
        await refreshAll();
      }
    },
    [activeStaff, refreshAll]
  );

  const loginStaff = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await signInStaff(email, password);
    if (res.ok && res.staff) {
      setActiveStaff(res.staff);
      setActivePage('dashboard');
      toast.success(`Signed in as ${res.staff.name}`);
      return { ok: true };
    }
    return { ok: false, error: res.error ?? 'Unable to sign in.' };
  };

  const logoutStaff = async () => {
    await signOutStaff();
    setActiveStaff(null);
    setActivePage('dashboard');
    toast.success('Signed out of HelloSense Dashboard');
  };

  const addStudent = async (input: AddStudentInput) => {
    try {
      const created = await createStudentAccount(input);
      await refreshAll();
      toast.success(`${input.name.trim()} enrolled (${created.studentCode})`, {
        description: created.temporaryPassword
          ? `Mobile temp password: ${created.temporaryPassword}`
          : 'Mobile account provisioned.',
      });
      return created;
    } catch (err) {
      toast.error('Failed to add student', {
        description: err instanceof Error ? err.message : undefined,
      });
      return null;
    }
  };

  const importStudentsBatch = async (rows: AddStudentInput[]): Promise<number> => {
    if (!rows.length) return 0;
    try {
      const res = await importStudentAccounts(rows);
      await refreshAll();
      if (res.createdCount > 0) {
        toast.success(
          `Imported ${res.createdCount} student${res.createdCount === 1 ? '' : 's'}`,
          {
            description:
              res.errors.length > 0
                ? `${res.errors.length} row(s) skipped.`
                : 'Accounts provisioned in Supabase Auth.',
          }
        );
      } else {
        toast.error('No students imported', {
          description: res.errors[0] || 'Check CSV emails and classes.',
        });
      }
      return res.createdCount;
    } catch (err) {
      toast.error('Batch import failed', {
        description: err instanceof Error ? err.message : undefined,
      });
      return 0;
    }
  };

  const updateStudent = async (studentId: string, updates: EditableStudentFields) => {
    try {
      await updateStudentRecord(studentId, updates);
      await refreshAll();
      toast.success('Student profile updated');
    } catch (err) {
      toast.error('Failed to update student', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const deleteStudent = async (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    try {
      await deleteStudentAccount(studentId);
      if (selectedStudentId === studentId) setSelectedStudentId(null);
      await refreshAll();
      if (target) toast.success(`Removed ${target.name} from roster`);
    } catch (err) {
      toast.error('Failed to delete student', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const bulkDeleteStudents = async (studentIds: string[]) => {
    if (!studentIds.length) return;
    try {
      await bulkDeleteStudentAccounts(studentIds);
      if (selectedStudentId && studentIds.includes(selectedStudentId)) {
        setSelectedStudentId(null);
      }
      await refreshAll();
      toast.success(
        `Removed ${studentIds.length} selected student${studentIds.length === 1 ? '' : 's'}`
      );
    } catch (err) {
      toast.error('Bulk delete failed', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const bulkUpdateStudents = async (
    studentIds: string[],
    updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
  ) => {
    if (!studentIds.length) return;
    try {
      await bulkUpdateStudentsRecord(studentIds, updates);
      await refreshAll();
      toast.success(
        `Updated ${studentIds.length} student${studentIds.length === 1 ? '' : 's'}`
      );
    } catch (err) {
      toast.error('Bulk update failed', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const markStudentAttendance = async (
    studentId: string,
    status: AttendanceStatus,
    customNote?: string
  ) => {
    const target = students.find((s) => s.id === studentId);
    try {
      await markStudentAttendanceRpc([studentId], status, customNote);
      await refreshAll();
      if (target) toast.success(`${target.name} marked ${status}`);
    } catch (err) {
      toast.error('Failed to mark attendance', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const bulkMarkAttendance = async (studentIds: string[], status: AttendanceStatus) => {
    if (!studentIds.length) return;
    try {
      await markStudentAttendanceRpc(studentIds, status);
      await refreshAll();
      toast.success(
        `Marked ${studentIds.length} student${studentIds.length === 1 ? '' : 's'} as ${status}`
      );
    } catch (err) {
      toast.error('Bulk roll-call failed', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const notifyGuardian = async (studentId: string, noteOverride?: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    try {
      await notifyGuardianRpc(studentId, noteOverride);
      await refreshAll();
      const guardianLabel = target.guardianName
        ? `${target.guardianName}${target.guardianPhone ? ` (${target.guardianPhone})` : ''}`
        : 'guardian on file';
      toast.success(`Guardian notice logged for ${target.name}`, {
        description: `Recorded outreach to ${guardianLabel}.`,
      });
    } catch (err) {
      toast.error('Failed to log guardian notice', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const addClass = async (input: AddClassInput): Promise<SchoolClass | null> => {
    const cleanName = input.name.trim();
    if (!cleanName) {
      toast.error('Class name is required');
      return null;
    }
    if (classes.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      toast.error(`Class "${cleanName}" already exists`);
      return null;
    }
    try {
      const created = await createClassRecord({
        name: cleanName,
        shortLabel: input.shortLabel?.trim() || deriveClassShortLabel(cleanName),
        homeroomTeacher: input.homeroomTeacher?.trim() || 'Homeroom Teacher',
        room: input.room?.trim() || 'Room TBD',
      });
      await refreshAll();
      toast.success(`Added class ${created.name}`);
      return created;
    } catch (err) {
      toast.error('Failed to create class', {
        description: err instanceof Error ? err.message : undefined,
      });
      return null;
    }
  };

  const updateClass = async (
    classId: string,
    updates: Partial<Omit<SchoolClass, 'id'>>
  ): Promise<boolean> => {
    const existing = classes.find((c) => c.id === classId);
    if (!existing) return false;
    const nextName = updates.name?.trim() || existing.name;
    try {
      await renameClassRpc(classId, {
        name: nextName,
        shortLabel:
          updates.shortLabel?.trim() ||
          (updates.name ? deriveClassShortLabel(nextName) : existing.shortLabel),
        homeroomTeacher: updates.homeroomTeacher?.trim() || existing.homeroomTeacher,
        room: updates.room?.trim() || existing.room,
      });
      await refreshAll();
      toast.success(`Updated class ${nextName}`);
      return true;
    } catch (err) {
      toast.error('Failed to update class', {
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }
  };

  const deleteClass = async (
    classId: string,
    reassignToClassName?: string
  ): Promise<boolean> => {
    const target = classes.find((c) => c.id === classId);
    if (!target) return false;
    try {
      const movedCount = await deleteClassRpc(classId, reassignToClassName);
      await refreshAll();
      toast.success(`Deleted ${target.name}`, {
        description: movedCount
          ? `Moved ${movedCount} student${movedCount === 1 ? '' : 's'} to another class.`
          : 'Class removed from directory.',
      });
      return true;
    } catch (err) {
      toast.error('Failed to delete class', {
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }
  };

  const setStudentPassword = async (
    studentId: string,
    newPassword: string
  ): Promise<boolean> => {
    const clean = newPassword.trim();
    if (clean.length < 6) {
      toast.error('Password must be at least 6 characters');
      return false;
    }
    const target = students.find((s) => s.id === studentId);
    try {
      await resetStudentPassword(studentId, clean);
      toast.success(`Password updated for ${target?.name ?? 'student'}`, {
        description: 'New mobile app password saved in Supabase Auth.',
      });
      return true;
    } catch (err) {
      toast.error('Failed to reset password', {
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }
  };

  const updateStation = async (
    _stationId: string,
    updates: Partial<Pick<QrStation, 'name' | 'zone' | 'location' | 'qrMode' | 'refreshIntervalSec'>>
  ) => {
    try {
      await updateGateSettings({
        name: updates.name,
        zone: updates.zone,
        location: updates.location,
        qr_mode: updates.qrMode,
        refresh_interval_sec: updates.refreshIntervalSec,
      });
      await refreshAll();
      toast.success('QR station details updated');
    } catch (err) {
      toast.error('Failed to update QR station', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const toggleStationStatus = async (_stationId: string) => {
    const current = stations[0];
    const nextStatus = current?.status === 'Online' ? 'Offline' : 'Online';
    try {
      await updateGateSettings({
        status: nextStatus,
        latency_ms: nextStatus === 'Online' ? 32 : 0,
      });
      await refreshAll();
      toast.success(`${current?.name ?? 'Main Gate QR A1'} is now ${nextStatus}`);
    } catch (err) {
      toast.error('Failed to toggle gate status', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const setStationMode = async (_stationId: string, mode: QrStation['directionMode']) => {
    toast.success(`Gate direction locked to ${mode}`);
  };

  const setStationQrMode = async (_stationId: string, qrMode: QrStation['qrMode']) => {
    try {
      await updateGateSettings({
        qr_mode: qrMode,
        refresh_interval_sec: qrMode === 'Static Poster' ? 0 : 5,
      });
      await refreshAll();
      toast.success(`Gate QR mode set to ${qrMode}`);
    } catch (err) {
      toast.error('Failed to update QR mode', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const setStationRefreshInterval = async (_stationId: string, sec: number) => {
    try {
      await updateGateSettings({ refresh_interval_sec: sec });
      await refreshAll();
      toast.success(`Gate QR refresh set to ${sec}s`);
    } catch (err) {
      toast.error('Failed to update refresh interval', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const setAllStationsStatus = async (status: 'Online' | 'Offline') => {
    try {
      await updateGateSettings({
        status,
        latency_ms: status === 'Online' ? 32 : 0,
      });
      await refreshAll();
      toast.success(`Gate switched ${status}`);
    } catch (err) {
      toast.error('Failed to update gate status', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const addLeaveRequest = async (input: AddLeaveInput): Promise<boolean> => {
    const student = students.find((s) => s.id === input.studentId);
    if (!student) return false;
    const todayKey = getLocalTodayKey();
    try {
      await createLeaveRecord({
        studentId: student.id,
        leaveType: input.leaveType,
        startDate: input.startDate || todayKey,
        endDate: input.endDate || input.startDate || todayKey,
        dateRange: input.dateRange.trim() || todayKey,
        days: Math.max(0.5, input.days),
        reason: input.reason.trim() || 'Logged by teacher',
        attachmentName: input.attachmentName,
        attachmentUrl: input.attachmentUrl,
        autoApprove: input.autoApprove !== false,
      });
      await refreshAll();
      toast.success(`${input.leaveType} recorded for ${student.name}`);
      return true;
    } catch (err) {
      toast.error('Failed to record leave', {
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }
  };

  const updateLeaveStatus = async (
    leaveId: string,
    approvalStatus: 'Approved' | 'Declined'
  ) => {
    try {
      await reviewLeaveRpc(leaveId, approvalStatus);
      await refreshAll();
      toast.success(`Leave request ${approvalStatus.toLowerCase()}`);
    } catch (err) {
      toast.error('Failed to update leave status', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const approveAllPendingLeaves = async () => {
    const pending = leaveRequests.filter((lv) => lv.approvalStatus === 'Pending');
    if (pending.length === 0) {
      toast.success('All leave requests have already been reviewed');
      return;
    }
    try {
      await Promise.all(pending.map((lv) => reviewLeaveRpc(lv.id, 'Approved')));
      await refreshAll();
      toast.success(
        `Approved ${pending.length} pending leave request${pending.length === 1 ? '' : 's'}`
      );
    } catch (err) {
      toast.error('Failed to approve pending leaves', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const deleteLeaveRequest = async (leaveId: string) => {
    const target = leaveRequests.find((lv) => lv.id === leaveId);
    try {
      await deleteLeaveRecord(leaveId);
      await refreshAll();
      if (target) toast.success(`Removed leave request for ${target.studentName}`);
    } catch (err) {
      toast.error('Failed to delete leave request', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const updateBellSchedule = async (next: BellSchedule, recalculateToday = true) => {
    const cutoffStr = formatBellCutoffLabel(next);
    const alphaStr = formatAlphaCutoffLabel(next);
    try {
      await updateBellScheduleRpc(next, recalculateToday);
      await refreshAll();
      toast.success(`Bell ${cutoffStr} · Alpha ${alphaStr}`, {
        description:
          next.graceMinutes > 0
            ? `Includes ${next.graceMinutes}m grace window.`
            : 'School schedule policy updated.',
      });
    } catch (err) {
      toast.error('Failed to update bell schedule', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const approveRecap = async (studentId: string) => {
    try {
      await approveRecapRpc([studentId]);
      await refreshAll();
      toast.success('Student attendance recap approved');
    } catch (err) {
      toast.error('Failed to approve recap', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const approveAllVerifiedRecaps = async () => {
    const ids = students
      .filter((st) => st.recapStatus === 'QR Verified')
      .map((st) => st.id);
    if (ids.length === 0) {
      toast.success('All QR-verified recaps are already approved');
      return;
    }
    try {
      await approveRecapRpc(ids);
      await refreshAll();
      toast.success(`Approved ${ids.length} QR-verified student recap${ids.length === 1 ? '' : 's'}`);
    } catch (err) {
      toast.error('Failed to approve verified recaps', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const addStaff = async (input: AddStaffInput): Promise<StaffMember | null> => {
    try {
      const created = await createStaffAccount(input);
      await refreshAll();
      toast.success(`Added ${created.name} (${created.role})`);
      return created;
    } catch (err) {
      toast.error('Failed to add staff member', {
        description: err instanceof Error ? err.message : undefined,
      });
      return null;
    }
  };

  const removeStaff = async (staffId: string) => {
    const target = staff.find((s) => s.id === staffId);
    try {
      await deleteStaffAccount(staffId);
      await refreshAll();
      if (target) toast.success(`Removed ${target.name}`);
    } catch (err) {
      toast.error('Failed to remove staff member', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const value = useMemo<AttendanceContextValue>(
    () => ({
      isAuthenticated: Boolean(activeStaff),
      authLoading,
      dataLoading,
      loginStaff,
      logoutStaff,
      sendPasswordReset: sendStaffPasswordReset,
      activePage,
      setActivePage,
      globalSearch,
      setGlobalSearch,
      students,
      classes,
      stations,
      events,
      leaveRequests,
      bellSchedule,
      staff,
      activeStaff: activeStaff ?? EMPTY_STAFF,
      historyRows,
      refreshAll,
      addStaff,
      removeStaff,
      addStudentModalOpen,
      setAddStudentModalOpen,
      manageClassesModalOpen,
      setManageClassesModalOpen,
      importStudentsModalOpen,
      setImportStudentsModalOpen,
      addLeaveModalOpen,
      setAddLeaveModalOpen,
      addLeaveStudentId,
      openAddLeaveModal,
      kioskOpen,
      setKioskOpen,
      selectedStudentId,
      setSelectedStudentId,
      selectedStudentTab,
      addStudent,
      importStudentsBatch,
      updateStudent,
      deleteStudent,
      bulkDeleteStudents,
      bulkUpdateStudents,
      markStudentAttendance,
      bulkMarkAttendance,
      notifyGuardian,
      addClass,
      updateClass,
      deleteClass,
      setStudentPassword,
      updateStation,
      toggleStationStatus,
      setStationMode,
      setStationQrMode,
      setStationRefreshInterval,
      setAllStationsStatus,
      addLeaveRequest,
      updateLeaveStatus,
      approveAllPendingLeaves,
      deleteLeaveRequest,
      updateBellSchedule,
      approveRecap,
      approveAllVerifiedRecaps,
      unreadAlertsCount,
      clearUnreadAlerts: () => setUnreadAlertsCount(0),
      demoNow,
      effectiveNow: demoNow ?? new Date(),
      setDemoNow,
    }),
    [
      activeStaff,
      authLoading,
      dataLoading,
      activePage,
      globalSearch,
      students,
      classes,
      stations,
      events,
      leaveRequests,
      bellSchedule,
      staff,
      historyRows,
      refreshAll,
      addStudentModalOpen,
      manageClassesModalOpen,
      importStudentsModalOpen,
      addLeaveModalOpen,
      addLeaveStudentId,
      kioskOpen,
      selectedStudentId,
      selectedStudentTab,
      unreadAlertsCount,
      demoNow,
      setDemoNow,
    ]
  );

  return <AttendanceContext.Provider value={value}>{children}</AttendanceContext.Provider>;
};

export function useAttendance(): AttendanceContextValue {
  const ctx = useContext(AttendanceContext);
  if (!ctx) {
    throw new Error('useAttendance must be used inside AttendanceProvider');
  }
  return ctx;
}
