import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  SEED_EVENTS,
  SEED_LEAVE_REQUESTS,
  SEED_STATIONS,
  SEED_STUDENTS,
} from '@/data/seedData';
import {
  AttendanceStatus,
  LeaveRequest,
  NavPage,
  QrScanEvent,
  QrStation,
  Student,
} from '@/types/attendance';
import { getCurrentClockLabel } from '@/lib/utils';
import { normalizeStudentsWithAlpha } from '@/lib/attendanceMetrics';

interface AttendanceState {
  students: Student[];
  stations: QrStation[];
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
}

interface AddStudentInput {
  name: string;
  homeroom: string;
  classGroup: Student['classGroup'];
  email: string;
  allowedZones: string[];
}

interface ScanSimulationInput {
  studentCode: string;
  stationId: string;
  directionOverride?: 'auto' | 'Check-In' | 'Check-Out';
  scanMethod?: QrScanEvent['scanMethod'];
}

interface AttendanceContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  students: Student[];
  stations: QrStation[];
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
  scanModalOpen: boolean;
  setScanModalOpen: (open: boolean) => void;
  addStudentModalOpen: boolean;
  setAddStudentModalOpen: (open: boolean) => void;
  kioskOpen: boolean;
  setKioskOpen: (open: boolean) => void;
  selectedStudentId: string | null;
  setSelectedStudentId: (id: string | null, tab?: 'overview' | 'account') => void;
  selectedStudentTab: 'overview' | 'account';
  simulateQrScan: (input: ScanSimulationInput) => QrScanEvent | null;
  addStudent: (input: AddStudentInput) => Student;
  updateStudent: (
    studentId: string,
    updates: Partial<
      Pick<
        Student,
        'name' | 'email' | 'classGroup' | 'homeroom' | 'accountStatus' | 'allowedZones' | 'presence' | 'status' | 'notes'
      >
    >
  ) => void;
  setStudentPassword: (studentId: string, newPassword: string) => boolean;
  toggleStationStatus: (stationId: string) => void;
  setStationMode: (stationId: string, mode: QrStation['directionMode']) => void;
  setStationQrMode: (stationId: string, qrMode: QrStation['qrMode']) => void;
  setStationRefreshInterval: (stationId: string, sec: number) => void;
  setAllStationsStatus: (status: 'Online' | 'Offline') => void;
  updateLeaveStatus: (leaveId: string, approvalStatus: 'Approved' | 'Declined') => void;
  approveRecap: (studentId: string) => void;
  resetDemoData: () => void;
  unreadAlertsCount: number;
  clearUnreadAlerts: () => void;
}

const STORAGE_KEY = 'hiresense_student_qr_v4';

const defaultState: AttendanceState = {
  students: SEED_STUDENTS,
  stations: SEED_STATIONS,
  events: SEED_EVENTS,
  leaveRequests: SEED_LEAVE_REQUESTS,
};

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<NavPage>('attendance');
  const [globalSearch, setGlobalSearch] = useState('');
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [addStudentModalOpen, setAddStudentModalOpen] = useState(false);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentIdState] = useState<string | null>(null);
  const [selectedStudentTab, setSelectedStudentTab] = useState<'overview' | 'account'>('overview');
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(3);

  const setSelectedStudentId = (id: string | null, tab: 'overview' | 'account' = 'overview') => {
    setSelectedStudentTab(tab);
    setSelectedStudentIdState(id);
  };

  const [state, setState] = useState<AttendanceState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AttendanceState;
        if (parsed.students?.length && parsed.stations?.length) {
          return {
            ...parsed,
            students: normalizeStudentsWithAlpha(parsed.students, parsed.leaveRequests ?? []),
            stations: parsed.stations.map((s) => {
              const rawMode = s.qrMode as string;
              const normalizedMode: QrStation['qrMode'] =
                rawMode === 'Dynamic 30s' ? 'Dynamic 5s' : s.qrMode;
              const normalizedInterval =
                normalizedMode === 'Static Poster'
                  ? 0
                  : rawMode === 'Dynamic 30s' || s.refreshIntervalSec === 30 || !s.refreshIntervalSec
                  ? 5
                  : s.refreshIntervalSec;
              return {
                ...s,
                qrMode: normalizedMode,
                refreshIntervalSec: normalizedInterval,
              };
            }),
          };
        }
      }
    } catch {
      // Ignore storage errors and use seeded demo state
    }
    return defaultState;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const simulateQrScan = ({
    studentCode,
    stationId,
    directionOverride = 'auto',
    scanMethod = 'Mobile App',
  }: ScanSimulationInput): QrScanEvent | null => {
    const cleanCode = studentCode.trim().toUpperCase();
    const station = state.stations.find((s) => s.id === stationId) ?? state.stations[0];
    if (!station) return null;

    if (station.status === 'Offline') {
      toast.error(`${station.name} is offline`, {
        description: 'Switch station online or pick an active QR check-in station.',
      });
      return null;
    }

    const matched = state.students.find((s) => s.studentCode.toUpperCase() === cleanCode);
    const nowClock = getCurrentClockLabel();

    if (!matched) {
      const isExpired = cleanCode.includes('EXP');
      const deniedEvent: QrScanEvent = {
        id: `evt-${Date.now()}`,
        timeLabel: nowClock,
        dateLabel: 'Today',
        stationCode: station.id.toUpperCase(),
        studentId: null,
        studentName: isExpired ? 'Expired QR Screenshot' : 'Unrecognized Student',
        studentCode: 'UNKNOWN',
        stationId: station.id,
        stationName: station.name,
        zone: station.zone,
        direction: 'Denied',
        scanMethod,
        result: isExpired ? 'Denied - Expired QR' : 'Denied - Unknown Student',
      };

      setState((prev) => ({
        ...prev,
        events: [deniedEvent, ...prev.events].slice(0, 50),
        stations: prev.stations.map((s) =>
          s.id === station.id ? { ...s, scansToday: s.scansToday + 1 } : s
        ),
      }));
      setUnreadAlertsCount((c) => c + 1);
      toast.error(isExpired ? 'Expired QR Code Rejected' : `Unknown Student · ${cleanCode}`, {
        description: `Blocked at ${station.name}.`,
      });
      return deniedEvent;
    }

    if (matched.accountStatus === 'Suspended') {
      const suspendedEvent: QrScanEvent = {
        id: `evt-${Date.now()}`,
        timeLabel: nowClock,
        dateLabel: 'Today',
        stationCode: station.id.toUpperCase(),
        studentId: matched.id,
        studentName: matched.name,
        studentCode: matched.studentCode,
        stationId: station.id,
        stationName: station.name,
        zone: station.zone,
        direction: 'Denied',
        scanMethod,
        result: 'Denied - Suspended Account',
      };

      setState((prev) => ({
        ...prev,
        events: [suspendedEvent, ...prev.events].slice(0, 50),
        stations: prev.stations.map((s) =>
          s.id === station.id ? { ...s, scansToday: s.scansToday + 1 } : s
        ),
      }));
      setUnreadAlertsCount((c) => c + 1);
      toast.error(`Account Suspended · ${matched.name}`, {
        description: `Student ${matched.studentCode} blocked at ${station.name}.`,
      });
      return suspendedEvent;
    }

    const nextDirection: 'Check-In' | 'Check-Out' =
      directionOverride === 'auto'
        ? station.directionMode === 'Entry Gate'
          ? 'Check-In'
          : station.directionMode === 'Exit Gate'
          ? 'Check-Out'
          : matched.presence === 'Check-In'
          ? 'Check-Out'
          : 'Check-In'
        : directionOverride;

    const now = new Date();
    const minutesOfDay = now.getHours() * 60 + now.getMinutes();
    let nextStatus: AttendanceStatus = 'Punctual';
    let nextNote = `Verified QR ${nextDirection.toLowerCase()} · ${station.name}`;

    if (nextDirection === 'Check-In') {
      if (minutesOfDay > 7 * 60 && minutesOfDay <= 10 * 60) {
        nextStatus = 'Late Check-in';
        const minsLate = minutesOfDay - 7 * 60;
        nextNote = `Arrived ${minsLate} mins late · ${station.name}`;
      } else {
        nextStatus = 'Punctual';
        nextNote = `Verified QR check-in · ${station.name}`;
      }
    } else {
      nextNote = `Checked out cleanly · ${station.name}`;
    }

    const grantedEvent: QrScanEvent = {
      id: `evt-${Date.now()}`,
      timeLabel: nowClock,
      dateLabel: 'Today',
      stationCode: station.id.toUpperCase(),
      studentId: matched.id,
      studentName: matched.name,
      studentCode: matched.studentCode,
      stationId: station.id,
      stationName: station.name,
      zone: station.zone,
      direction: nextDirection,
      scanMethod,
      result: 'Granted',
    };

    setState((prev) => ({
      ...prev,
      events: [grantedEvent, ...prev.events].slice(0, 50),
      stations: prev.stations.map((s) =>
        s.id === station.id ? { ...s, scansToday: s.scansToday + 1 } : s
      ),
      students: prev.students.map((st) => {
        if (st.id !== matched.id) return st;
        return {
          ...st,
          presence: nextDirection,
          checkInTime: nextDirection === 'Check-In' ? nowClock : st.checkInTime,
          checkOutTime: nextDirection === 'Check-Out' ? nowClock : st.checkOutTime,
          status: nextStatus,
          notes: nextNote,
          lastStation: station.name,
          lastScanTime: nowClock,
          presentDays: nextDirection === 'Check-In' ? Math.min(10, st.presentDays + 1) : st.presentDays,
        };
      }),
    }));

    toast.success(`${matched.name} · ${nextDirection}`, {
      description: `Scanned ${station.name} via ${scanMethod} (${nowClock})`,
    });

    return grantedEvent;
  };

  const addStudent = (input: AddStudentInput): Student => {
    const codeNumber = 2026111 + state.students.length;
    const nowClock = getCurrentClockLabel();

    const created: Student = {
      id: `std-${Date.now()}`,
      studentCode: `STD${codeNumber}`,
      name: input.name.trim(),
      homeroom: input.homeroom.trim(),
      classGroup: input.classGroup,
      email: input.email.trim(),
      portraitSeed: (state.students.length % 10) + 1,
      accountStatus: 'Active',
      allowedZones: input.allowedZones.length ? input.allowedZones : ['Main Gate'],
      presence: 'Check-In',
      checkInTime: nowClock,
      checkOutTime: '—',
      status: 'Punctual',
      notes: 'Enrolled & verified via Main Gate QR A1',
      lastStation: 'Main Gate QR A1',
      lastScanTime: nowClock,
      presentDays: 1,
      lateCountMonth: 0,
      recapStatus: 'QR Verified',
    };

    const enrollEvent: QrScanEvent = {
      id: `evt-${Date.now()}-enroll`,
      timeLabel: nowClock,
      dateLabel: 'Today',
      stationCode: 'MAIN-A1',
      studentId: created.id,
      studentName: created.name,
      studentCode: created.studentCode,
      stationId: 'st-a1',
      stationName: 'Main Gate QR A1',
      zone: 'Main Gate',
      direction: 'Check-In',
      scanMethod: 'Mobile App',
      result: 'Granted',
    };

    setState((prev) => ({
      ...prev,
      students: [created, ...prev.students],
      events: [enrollEvent, ...prev.events].slice(0, 50),
      stations: prev.stations.map((s) =>
        s.id === 'st-a1' ? { ...s, scansToday: s.scansToday + 1 } : s
      ),
    }));

    toast.success(`${created.name} enrolled`, {
      description: `Student ID ${created.studentCode} · ${created.classGroup}`,
    });

    return created;
  };

  const updateStudent = (
    studentId: string,
    updates: Partial<
      Pick<
        Student,
        'name' | 'email' | 'classGroup' | 'homeroom' | 'accountStatus' | 'allowedZones' | 'presence' | 'status' | 'notes'
      >
    >
  ) => {
    setState((prev) => ({
      ...prev,
      students: normalizeStudentsWithAlpha(
        prev.students.map((st) =>
          st.id === studentId ? { ...st, ...updates } : st
        ),
        prev.leaveRequests
      ),
    }));
    toast.success('Student account updated');
  };

  const setStudentPassword = (studentId: string, newPassword: string): boolean => {
    const clean = newPassword.trim();
    if (clean.length < 6) {
      toast.error('Password must be at least 6 characters');
      return false;
    }
    const target = state.students.find((s) => s.id === studentId);
    toast.success(`Password updated for ${target?.name ?? 'student'}`, {
      description: 'New mobile app password saved.',
    });
    return true;
  };

  const toggleStationStatus = (stationId: string) => {
    const target = state.stations.find((s) => s.id === stationId);
    const nextStatus = target?.status === 'Online' ? 'Offline' : 'Online';
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) => {
        if (s.id !== stationId) return s;
        return {
          ...s,
          status: nextStatus,
          latencyMs: nextStatus === 'Online' ? 34 : 0,
          scanSuccessRate: nextStatus === 'Online' ? (s.scanSuccessRate || 99.4) : 0,
        };
      }),
    }));
    if (target) {
      toast.success(`${target.name} is now ${nextStatus}`);
    }
  };

  const setStationMode = (stationId: string, mode: QrStation['directionMode']) => {
    const target = state.stations.find((s) => s.id === stationId);
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) =>
        s.id === stationId ? { ...s, directionMode: mode } : s
      ),
    }));
    if (target) {
      toast.success(`${target.name} set to ${mode}`);
    }
  };

  const setStationQrMode = (stationId: string, qrMode: QrStation['qrMode']) => {
    const target = state.stations.find((s) => s.id === stationId);
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) =>
        s.id === stationId
          ? {
              ...s,
              qrMode,
              refreshIntervalSec: qrMode === 'Static Poster' ? 0 : 5,
            }
          : s
      ),
    }));
    if (target) {
      toast.success(`${target.name} QR mode set to ${qrMode}`);
    }
  };

  const setStationRefreshInterval = (stationId: string, sec: number) => {
    const target = state.stations.find((s) => s.id === stationId);
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) =>
        s.id === stationId ? { ...s, refreshIntervalSec: sec } : s
      ),
    }));
    if (target) {
      toast.success(`${target.name} refresh set to ${sec}s`);
    }
  };

  const setAllStationsStatus = (status: 'Online' | 'Offline') => {
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) => ({
        ...s,
        status,
        latencyMs: status === 'Online' ? s.latencyMs || 34 : 0,
        scanSuccessRate: status === 'Online' ? s.scanSuccessRate || 99.2 : 0,
      })),
    }));
    toast.success(`All QR stations switched ${status}`);
  };

  const updateLeaveStatus = (leaveId: string, approvalStatus: 'Approved' | 'Declined') => {
    const targetLeave = state.leaveRequests.find((lv) => lv.id === leaveId);
    setState((prev) => {
      const nextLeaves = prev.leaveRequests.map((lv) =>
        lv.id === leaveId ? { ...lv, approvalStatus } : lv
      );
      const nextStudents = prev.students.map((st) => {
        if (!targetLeave || st.id !== targetLeave.studentId || st.presence !== 'Absent') {
          return st;
        }
        if (approvalStatus === 'Approved') {
          return {
            ...st,
            status:
              targetLeave.leaveType === 'Sick Leave'
                ? ('Sick Leave' as const)
                : ('Excused' as const),
            notes: `${targetLeave.leaveType} approved · ${targetLeave.dateRange}`,
          };
        }
        return st;
      });
      return {
        ...prev,
        leaveRequests: nextLeaves,
        students: normalizeStudentsWithAlpha(nextStudents, nextLeaves),
      };
    });
    toast.success(
      approvalStatus === 'Declined' &&
        targetLeave &&
        state.students.find((s) => s.id === targetLeave.studentId)?.presence === 'Absent'
        ? `Leave declined — ${targetLeave.studentName} marked Alpha`
        : `Leave request ${approvalStatus.toLowerCase()}`
    );
  };

  const approveRecap = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.id === studentId ? { ...st, recapStatus: 'Approved' } : st
      ),
    }));
    toast.success('Student attendance recap approved');
  };

  const resetDemoData = () => {
    setState(defaultState);
    localStorage.removeItem(STORAGE_KEY);
    setUnreadAlertsCount(3);
    toast.success('Demo student attendance reset');
  };

  const value = useMemo<AttendanceContextValue>(
    () => ({
      activePage,
      setActivePage,
      globalSearch,
      setGlobalSearch,
      students: state.students,
      stations: state.stations,
      events: state.events,
      leaveRequests: state.leaveRequests,
      scanModalOpen,
      setScanModalOpen,
      addStudentModalOpen,
      setAddStudentModalOpen,
      kioskOpen,
      setKioskOpen,
      selectedStudentId,
      setSelectedStudentId,
      selectedStudentTab,
      simulateQrScan,
      addStudent,
      updateStudent,
      setStudentPassword,
      toggleStationStatus,
      setStationMode,
      setStationQrMode,
      setStationRefreshInterval,
      setAllStationsStatus,
      updateLeaveStatus,
      approveRecap,
      resetDemoData,
      unreadAlertsCount,
      clearUnreadAlerts: () => setUnreadAlertsCount(0),
    }),
    [
      activePage,
      globalSearch,
      state,
      scanModalOpen,
      addStudentModalOpen,
      kioskOpen,
      selectedStudentId,
      selectedStudentTab,
      unreadAlertsCount,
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
