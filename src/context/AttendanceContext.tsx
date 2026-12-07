import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  DEFAULT_BELL_SCHEDULE,
  SEED_CLASSES,
  SEED_EVENTS,
  SEED_LEAVE_REQUESTS,
  SEED_STATIONS,
  SEED_STUDENTS,
} from '@/data/seedData';
import {
  AttendanceStatus,
  BellSchedule,
  LeaveRequest,
  NavPage,
  QrScanEvent,
  QrStation,
  SchoolClass,
  Student,
} from '@/types/attendance';
import { getCurrentClockLabel } from '@/lib/utils';
import {
  deriveClassShortLabel,
  formatBellCutoffLabel,
  normalizeStudentsWithAlpha,
  parseClockMinutes,
} from '@/lib/attendanceMetrics';

interface AttendanceState {
  students: Student[];
  classes: SchoolClass[];
  stations: QrStation[];
  events: QrScanEvent[];
  leaveRequests: LeaveRequest[];
  bellSchedule: BellSchedule;
}

export interface AddStudentInput {
  name: string;
  homeroom: string;
  classGroup: Student['classGroup'];
  email: string;
  allowedZones: string[];
  guardianName?: string;
  guardianPhone?: string;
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
  dateRange: string;
  days: number;
  reason: string;
  autoApprove?: boolean;
}

export interface AddStationInput {
  name: string;
  zone: string;
  location: string;
  qrMode: QrStation['qrMode'];
}

interface ScanSimulationInput {
  studentCode: string;
  stationId: string;
  scanMethod?: QrScanEvent['scanMethod'];
}

type EditableStudentFields = Partial<
  Pick<
    Student,
    | 'name'
    | 'email'
    | 'classGroup'
    | 'homeroom'
    | 'accountStatus'
    | 'allowedZones'
    | 'presence'
    | 'status'
    | 'notes'
    | 'guardianName'
    | 'guardianPhone'
    | 'parentNotifiedAt'
    | 'checkInTime'
  >
>;

interface AttendanceContextValue {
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
  scanModalOpen: boolean;
  setScanModalOpen: (open: boolean) => void;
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
  simulateQrScan: (input: ScanSimulationInput) => QrScanEvent | null;
  addStudent: (input: AddStudentInput) => Student;
  importStudentsBatch: (rows: AddStudentInput[]) => number;
  updateStudent: (studentId: string, updates: EditableStudentFields) => void;
  deleteStudent: (studentId: string) => void;
  bulkDeleteStudents: (studentIds: string[]) => void;
  bulkUpdateStudents: (
    studentIds: string[],
    updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
  ) => void;
  markStudentAttendance: (
    studentId: string,
    status: AttendanceStatus,
    customNote?: string
  ) => void;
  bulkMarkAttendance: (studentIds: string[], status: AttendanceStatus) => void;
  notifyGuardian: (studentId: string, noteOverride?: string) => void;
  addClass: (input: AddClassInput) => SchoolClass | null;
  updateClass: (classId: string, updates: Partial<Omit<SchoolClass, 'id'>>) => boolean;
  deleteClass: (classId: string, reassignToClassName?: string) => boolean;
  setStudentPassword: (studentId: string, newPassword: string) => boolean;
  addStation: (input: AddStationInput) => QrStation;
  updateStation: (
    stationId: string,
    updates: Partial<Pick<QrStation, 'name' | 'zone' | 'location' | 'qrMode' | 'refreshIntervalSec'>>
  ) => void;
  deleteStation: (stationId: string) => boolean;
  toggleStationStatus: (stationId: string) => void;
  setStationMode: (stationId: string, mode: QrStation['directionMode']) => void;
  setStationQrMode: (stationId: string, qrMode: QrStation['qrMode']) => void;
  setStationRefreshInterval: (stationId: string, sec: number) => void;
  setAllStationsStatus: (status: 'Online' | 'Offline') => void;
  addLeaveRequest: (input: AddLeaveInput) => LeaveRequest | null;
  updateLeaveStatus: (leaveId: string, approvalStatus: 'Approved' | 'Declined') => void;
  approveAllPendingLeaves: () => void;
  deleteLeaveRequest: (leaveId: string) => void;
  updateBellSchedule: (next: BellSchedule, recalculateToday?: boolean) => void;
  approveRecap: (studentId: string) => void;
  approveAllVerifiedRecaps: () => void;
  resetDemoData: () => void;
  unreadAlertsCount: number;
  clearUnreadAlerts: () => void;
}

const STORAGE_KEY = 'hiresense_student_qr_v6';

const defaultState: AttendanceState = {
  students: SEED_STUDENTS,
  classes: SEED_CLASSES,
  stations: SEED_STATIONS,
  events: SEED_EVENTS,
  leaveRequests: SEED_LEAVE_REQUESTS,
  bellSchedule: DEFAULT_BELL_SCHEDULE,
};

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

function normalizeStation(s: QrStation): QrStation {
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
}

function buildManualStudentState(
  st: Student,
  status: AttendanceStatus,
  nowClock: string,
  customNote?: string
): Student {
  const isPresent = status === 'Punctual' || status === 'Late Check-in';
  const wasAbsent = st.presence === 'Absent';

  if (isPresent) {
    const checkInTime = st.checkInTime && st.checkInTime !== '—' ? st.checkInTime : nowClock;
    const defaultNote =
      status === 'Late Check-in'
        ? `Marked by teacher · Late arrival (${checkInTime})`
        : `Marked by teacher · Present (${checkInTime})`;
    return {
      ...st,
      presence: 'Check-In',
      checkInTime,
      status,
      lastStation: 'Teacher Roll-Call',
      lastScanTime: checkInTime,
      presentDays: wasAbsent ? Math.min(10, st.presentDays + 1) : st.presentDays,
      lateCountMonth:
        status === 'Late Check-in' && st.status !== 'Late Check-in'
          ? st.lateCountMonth + 1
          : st.lateCountMonth,
      notes: customNote?.trim() || defaultNote,
    };
  }

  const defaultAbsentNote =
    status === 'Sick Leave'
      ? 'Marked by teacher · Sick Leave'
      : status === 'Excused'
      ? 'Marked by teacher · Excused (Izin)'
      : 'Marked by teacher · Alpha (Unexcused)';

  return {
    ...st,
    presence: 'Absent',
    checkInTime: '—',
    status,
    notes: customNote?.trim() || defaultAbsentNote,
  };
}

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<NavPage>('attendance');
  const [globalSearch, setGlobalSearch] = useState('');
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [addStudentModalOpen, setAddStudentModalOpen] = useState(false);
  const [manageClassesModalOpen, setManageClassesModalOpen] = useState(false);
  const [importStudentsModalOpen, setImportStudentsModalOpen] = useState(false);
  const [addLeaveModalOpen, setAddLeaveModalOpen] = useState(false);
  const [addLeaveStudentId, setAddLeaveStudentId] = useState<string | null>(null);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentIdState] = useState<string | null>(null);
  const [selectedStudentTab, setSelectedStudentTab] = useState<'overview' | 'account'>('overview');
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(3);

  const setSelectedStudentId = (id: string | null, tab: 'overview' | 'account' = 'overview') => {
    setSelectedStudentTab(tab);
    setSelectedStudentIdState(id);
  };

  const openAddLeaveModal = (studentId?: string) => {
    setAddLeaveStudentId(studentId ?? null);
    setAddLeaveModalOpen(true);
  };

  const [state, setState] = useState<AttendanceState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AttendanceState>;
        if (parsed.students?.length && parsed.stations?.length) {
          return {
            students: normalizeStudentsWithAlpha(parsed.students, parsed.leaveRequests ?? []),
            classes: parsed.classes?.length ? parsed.classes : SEED_CLASSES,
            stations: parsed.stations.map(normalizeStation),
            events: parsed.events ?? SEED_EVENTS,
            leaveRequests: parsed.leaveRequests ?? SEED_LEAVE_REQUESTS,
            bellSchedule: parsed.bellSchedule ?? DEFAULT_BELL_SCHEDULE,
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

    const now = new Date();
    const minutesOfDay = now.getHours() * 60 + now.getMinutes();
    const cutoffMin = state.bellSchedule.startTimeMin + state.bellSchedule.graceMinutes;
    let nextStatus: AttendanceStatus = 'Punctual';
    let nextNote = `Verified QR check-in · ${station.name}`;

    if (minutesOfDay > cutoffMin && minutesOfDay <= 11 * 60) {
      nextStatus = 'Late Check-in';
      const minsLate = minutesOfDay - cutoffMin;
      nextNote = `Arrived ${minsLate} mins after cutoff · ${station.name}`;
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
      direction: 'Check-In',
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
        const alreadyCheckedIn = st.presence === 'Check-In';
        return {
          ...st,
          presence: 'Check-In',
          checkInTime: nowClock,
          status: nextStatus,
          notes: nextNote,
          lastStation: station.name,
          lastScanTime: nowClock,
          presentDays: alreadyCheckedIn ? st.presentDays : Math.min(10, st.presentDays + 1),
        };
      }),
    }));

    toast.success(`${matched.name} · Check-In`, {
      description: `Scanned ${station.name} via ${scanMethod} (${nowClock})`,
    });

    return grantedEvent;
  };

  const addStudent = (input: AddStudentInput): Student => {
    const maxNumeric = state.students.reduce((max, s) => {
      const m = s.studentCode.match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 2026110);
    const codeNumber = maxNumeric + 1;
    const nowClock = getCurrentClockLabel();
    const defaultStation = state.stations[0];

    const created: Student = {
      id: `std-${Date.now()}`,
      studentCode: `STD${codeNumber}`,
      name: input.name.trim(),
      homeroom: input.homeroom.trim(),
      classGroup: input.classGroup,
      email: input.email.trim(),
      guardianName: input.guardianName?.trim() || undefined,
      guardianPhone: input.guardianPhone?.trim() || undefined,
      portraitSeed: (state.students.length % 10) + 1,
      accountStatus: 'Active',
      allowedZones: input.allowedZones.length ? input.allowedZones : ['Main Gate'],
      presence: 'Check-In',
      checkInTime: nowClock,
      status: 'Punctual',
      notes: `Enrolled & verified via ${defaultStation?.name ?? 'Main Gate QR A1'}`,
      lastStation: defaultStation?.name ?? 'Main Gate QR A1',
      lastScanTime: nowClock,
      presentDays: 1,
      lateCountMonth: 0,
      recapStatus: 'QR Verified',
    };

    const enrollEvent: QrScanEvent = {
      id: `evt-${Date.now()}-enroll`,
      timeLabel: nowClock,
      dateLabel: 'Today',
      stationCode: (defaultStation?.id ?? 'st-a1').toUpperCase(),
      studentId: created.id,
      studentName: created.name,
      studentCode: created.studentCode,
      stationId: defaultStation?.id ?? 'st-a1',
      stationName: defaultStation?.name ?? 'Main Gate QR A1',
      zone: defaultStation?.zone ?? 'Main Gate',
      direction: 'Check-In',
      scanMethod: 'Mobile App',
      result: 'Granted',
    };

    setState((prev) => ({
      ...prev,
      students: [created, ...prev.students],
      events: [enrollEvent, ...prev.events].slice(0, 50),
      stations: prev.stations.map((s) =>
        s.id === (defaultStation?.id ?? 'st-a1') ? { ...s, scansToday: s.scansToday + 1 } : s
      ),
    }));

    toast.success(`${created.name} enrolled`, {
      description: `Student ID ${created.studentCode} · ${created.classGroup}`,
    });

    return created;
  };

  const importStudentsBatch = (rows: AddStudentInput[]): number => {
    if (!rows.length) return 0;
    const nowClock = getCurrentClockLabel();
    const defaultStationName = state.stations[0]?.name ?? 'Main Gate QR A1';

    let nextCode = state.students.reduce((max, s) => {
      const m = s.studentCode.match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 2026110);

    const newStudents: Student[] = rows.map((row, idx) => {
      nextCode += 1;
      return {
        id: `std-${Date.now()}-${idx}`,
        studentCode: `STD${nextCode}`,
        name: row.name.trim(),
        homeroom: row.homeroom.trim(),
        classGroup: row.classGroup,
        email: row.email.trim(),
        guardianName: row.guardianName?.trim() || undefined,
        guardianPhone: row.guardianPhone?.trim() || undefined,
        portraitSeed: ((state.students.length + idx) % 10) + 1,
        accountStatus: 'Active',
        allowedZones: row.allowedZones.length ? row.allowedZones : ['Main Gate'],
        presence: 'Check-In',
        checkInTime: nowClock,
        status: 'Punctual',
        notes: `Imported to roster · ${defaultStationName}`,
        lastStation: defaultStationName,
        lastScanTime: nowClock,
        presentDays: 1,
        lateCountMonth: 0,
        recapStatus: 'QR Verified',
      };
    });

    setState((prev) => ({
      ...prev,
      students: [...newStudents, ...prev.students],
    }));

    toast.success(`Imported ${newStudents.length} student${newStudents.length === 1 ? '' : 's'}`, {
      description: 'Added to student roster and class cohorts.',
    });
    return newStudents.length;
  };

  const updateStudent = (studentId: string, updates: EditableStudentFields) => {
    setState((prev) => ({
      ...prev,
      students: normalizeStudentsWithAlpha(
        prev.students.map((st) => (st.id === studentId ? { ...st, ...updates } : st)),
        prev.leaveRequests
      ),
    }));
    toast.success('Student profile updated');
  };

  const deleteStudent = (studentId: string) => {
    const target = state.students.find((s) => s.id === studentId);
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      leaveRequests: prev.leaveRequests.filter((lv) => lv.studentId !== studentId),
    }));
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
    }
    if (target) {
      toast.success(`Removed ${target.name} from roster`);
    }
  };

  const bulkDeleteStudents = (studentIds: string[]) => {
    if (!studentIds.length) return;
    const idSet = new Set(studentIds);
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => !idSet.has(s.id)),
      leaveRequests: prev.leaveRequests.filter((lv) => !idSet.has(lv.studentId)),
    }));
    if (selectedStudentId && idSet.has(selectedStudentId)) {
      setSelectedStudentId(null);
    }
    toast.success(`Removed ${studentIds.length} selected student${studentIds.length === 1 ? '' : 's'}`);
  };

  const bulkUpdateStudents = (
    studentIds: string[],
    updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
  ) => {
    if (!studentIds.length) return;
    const idSet = new Set(studentIds);
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        idSet.has(st.id) ? { ...st, ...updates } : st
      ),
      leaveRequests: updates.classGroup
        ? prev.leaveRequests.map((lv) =>
            idSet.has(lv.studentId)
              ? { ...lv, classGroup: updates.classGroup!, homeroom: updates.classGroup! }
              : lv
          )
        : prev.leaveRequests,
    }));
    toast.success(
      `Updated ${studentIds.length} student${studentIds.length === 1 ? '' : 's'}`
    );
  };

  const markStudentAttendance = (
    studentId: string,
    status: AttendanceStatus,
    customNote?: string
  ) => {
    const target = state.students.find((s) => s.id === studentId);
    const nowClock = getCurrentClockLabel();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.id === studentId ? buildManualStudentState(st, status, nowClock, customNote) : st
      ),
    }));
    if (target) {
      toast.success(`${target.name} marked ${status}`);
    }
  };

  const bulkMarkAttendance = (studentIds: string[], status: AttendanceStatus) => {
    if (!studentIds.length) return;
    const idSet = new Set(studentIds);
    const nowClock = getCurrentClockLabel();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        idSet.has(st.id) ? buildManualStudentState(st, status, nowClock) : st
      ),
    }));
    toast.success(
      `Marked ${studentIds.length} student${studentIds.length === 1 ? '' : 's'} as ${status}`
    );
  };

  const notifyGuardian = (studentId: string, noteOverride?: string) => {
    const target = state.students.find((s) => s.id === studentId);
    if (!target) return;
    const nowClock = getCurrentClockLabel();
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.id === studentId
          ? {
              ...st,
              parentNotifiedAt: nowClock,
              notes: noteOverride?.trim()
                ? noteOverride.trim()
                : st.notes.includes('Guardian notified')
                ? st.notes
                : `${st.notes} · Guardian notified (${nowClock})`,
            }
          : st
      ),
    }));
    const guardianLabel = target.guardianName
      ? `${target.guardianName}${target.guardianPhone ? ` (${target.guardianPhone})` : ''}`
      : 'guardian on file';
    toast.success(`Guardian notice logged for ${target.name}`, {
      description: `Contacted ${guardianLabel} at ${nowClock}.`,
    });
  };

  const addClass = (input: AddClassInput): SchoolClass | null => {
    const cleanName = input.name.trim();
    if (!cleanName) {
      toast.error('Class name is required');
      return null;
    }
    if (state.classes.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      toast.error(`Class "${cleanName}" already exists`);
      return null;
    }
    const created: SchoolClass = {
      id: `cls-${Date.now()}`,
      name: cleanName,
      shortLabel: input.shortLabel?.trim() || deriveClassShortLabel(cleanName),
      homeroomTeacher: input.homeroomTeacher?.trim() || 'Homeroom Teacher',
      room: input.room?.trim() || 'Room TBD',
    };
    setState((prev) => ({
      ...prev,
      classes: [...prev.classes, created],
    }));
    toast.success(`Added class ${created.name}`);
    return created;
  };

  const updateClass = (
    classId: string,
    updates: Partial<Omit<SchoolClass, 'id'>>
  ): boolean => {
    const existing = state.classes.find((c) => c.id === classId);
    if (!existing) return false;

    const nextName = updates.name?.trim() || existing.name;
    const duplicate = state.classes.some(
      (c) => c.id !== classId && c.name.toLowerCase() === nextName.toLowerCase()
    );
    if (duplicate) {
      toast.error(`Another class named "${nextName}" already exists`);
      return false;
    }

    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === classId
          ? {
              ...c,
              ...updates,
              name: nextName,
              shortLabel:
                updates.shortLabel?.trim() ||
                (updates.name ? deriveClassShortLabel(nextName) : c.shortLabel),
            }
          : c
      ),
      students: prev.students.map((st) =>
        st.classGroup === existing.name
          ? { ...st, classGroup: nextName, homeroom: nextName }
          : st
      ),
      leaveRequests: prev.leaveRequests.map((lv) =>
        lv.classGroup === existing.name
          ? { ...lv, classGroup: nextName, homeroom: nextName }
          : lv
      ),
    }));
    toast.success(`Updated class ${nextName}`);
    return true;
  };

  const deleteClass = (classId: string, reassignToClassName?: string): boolean => {
    if (state.classes.length <= 1) {
      toast.error('At least one class must remain in the directory');
      return false;
    }
    const target = state.classes.find((c) => c.id === classId);
    if (!target) return false;

    const fallbackClass =
      reassignToClassName &&
      reassignToClassName !== target.name &&
      state.classes.some((c) => c.name === reassignToClassName)
        ? reassignToClassName
        : state.classes.find((c) => c.id !== classId)?.name ?? target.name;

    const movedCount = state.students.filter((s) => s.classGroup === target.name).length;

    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
      students: prev.students.map((st) =>
        st.classGroup === target.name
          ? { ...st, classGroup: fallbackClass, homeroom: fallbackClass }
          : st
      ),
      leaveRequests: prev.leaveRequests.map((lv) =>
        lv.classGroup === target.name
          ? { ...lv, classGroup: fallbackClass, homeroom: fallbackClass }
          : lv
      ),
    }));

    toast.success(`Deleted ${target.name}`, {
      description: movedCount
        ? `Moved ${movedCount} student${movedCount === 1 ? '' : 's'} to ${fallbackClass}.`
        : 'Class removed from directory.',
    });
    return true;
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

  const addStation = (input: AddStationInput): QrStation => {
    const created: QrStation = {
      id: `st-${Date.now()}`,
      name: input.name.trim(),
      zone: input.zone.trim() || 'Classroom',
      location: input.location.trim() || 'Main Building',
      qrMode: input.qrMode,
      refreshIntervalSec: input.qrMode === 'Static Poster' ? 0 : 5,
      scanSuccessRate: 99.5,
      status: 'Online',
      latencyMs: 30,
      scansToday: 0,
      directionMode: 'Entry Gate',
    };
    setState((prev) => ({
      ...prev,
      stations: [...prev.stations, created],
    }));
    toast.success(`Added QR station ${created.name}`);
    return created;
  };

  const updateStation = (
    stationId: string,
    updates: Partial<Pick<QrStation, 'name' | 'zone' | 'location' | 'qrMode' | 'refreshIntervalSec'>>
  ) => {
    setState((prev) => ({
      ...prev,
      stations: prev.stations.map((s) => (s.id === stationId ? { ...s, ...updates } : s)),
    }));
    toast.success('QR station details updated');
  };

  const deleteStation = (stationId: string): boolean => {
    if (state.stations.length <= 1) {
      toast.error('Keep at least one active QR station');
      return false;
    }
    const target = state.stations.find((s) => s.id === stationId);
    setState((prev) => ({
      ...prev,
      stations: prev.stations.filter((s) => s.id !== stationId),
    }));
    if (target) {
      toast.success(`Removed station ${target.name}`);
    }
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
          scanSuccessRate: nextStatus === 'Online' ? s.scanSuccessRate || 99.4 : 0,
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

  const addLeaveRequest = (input: AddLeaveInput): LeaveRequest | null => {
    const student = state.students.find((s) => s.id === input.studentId);
    if (!student) return null;

    const approved = input.autoApprove !== false;
    const created: LeaveRequest = {
      id: `lv-${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      studentCode: student.studentCode,
      homeroom: student.homeroom,
      classGroup: student.classGroup,
      portraitSeed: student.portraitSeed,
      leaveType: input.leaveType,
      dateRange: input.dateRange.trim() || 'Today',
      days: Math.max(0.5, input.days),
      reason: input.reason.trim() || 'Logged by teacher',
      approvalStatus: approved ? 'Approved' : 'Pending',
    };

    setState((prev) => {
      const nextLeaves = [created, ...prev.leaveRequests];
      const nextStudents = prev.students.map((st) => {
        if (st.id !== student.id) return st;
        if (approved && (input.leaveType === 'Sick Leave' || input.leaveType === 'Excused Leave')) {
          return {
            ...st,
            presence: 'Absent' as const,
            checkInTime: '—',
            status:
              input.leaveType === 'Sick Leave' ? ('Sick Leave' as const) : ('Excused' as const),
            notes: `${input.leaveType} approved · ${created.dateRange}`,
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

    toast.success(`${created.leaveType} recorded for ${student.name}`, {
      description: approved ? 'Approved and synced with attendance.' : 'Added to pending queue.',
    });
    return created;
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
        return {
          ...st,
          status: 'Alpha' as const,
          notes: 'Leave declined · Marked Alpha',
        };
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

  const approveAllPendingLeaves = () => {
    const pending = state.leaveRequests.filter((lv) => lv.approvalStatus === 'Pending');
    if (pending.length === 0) {
      toast.success('All leave requests have already been reviewed');
      return;
    }

    setState((prev) => {
      const nextLeaves = prev.leaveRequests.map((lv) =>
        lv.approvalStatus === 'Pending' ? { ...lv, approvalStatus: 'Approved' as const } : lv
      );
      const pendingByStudent = new Map(pending.map((lv) => [lv.studentId, lv]));
      const nextStudents = prev.students.map((st) => {
        const matched = pendingByStudent.get(st.id);
        if (!matched || st.presence !== 'Absent') return st;
        return {
          ...st,
          status:
            matched.leaveType === 'Sick Leave' ? ('Sick Leave' as const) : ('Excused' as const),
          notes: `${matched.leaveType} approved · ${matched.dateRange}`,
        };
      });
      return {
        ...prev,
        leaveRequests: nextLeaves,
        students: normalizeStudentsWithAlpha(nextStudents, nextLeaves),
      };
    });

    toast.success(`Approved ${pending.length} pending leave request${pending.length === 1 ? '' : 's'}`);
  };

  const deleteLeaveRequest = (leaveId: string) => {
    const target = state.leaveRequests.find((lv) => lv.id === leaveId);
    setState((prev) => {
      const nextLeaves = prev.leaveRequests.filter((lv) => lv.id !== leaveId);
      return {
        ...prev,
        leaveRequests: nextLeaves,
        students: normalizeStudentsWithAlpha(prev.students, nextLeaves),
      };
    });
    if (target) {
      toast.success(`Removed leave request for ${target.studentName}`);
    }
  };

  const updateBellSchedule = (next: BellSchedule, recalculateToday = true) => {
    const cutoffMin = next.startTimeMin + next.graceMinutes;
    const cutoffStr = formatBellCutoffLabel(next);

    setState((prev) => ({
      ...prev,
      bellSchedule: next,
      students: recalculateToday
        ? prev.students.map((st) => {
            if (st.presence !== 'Check-In') return st;
            if (st.status === 'Excused' || st.status === 'Sick Leave') return st;
            const mins = parseClockMinutes(st.checkInTime);
            if (mins === null) return st;
            const isLate = mins > cutoffMin;
            return {
              ...st,
              status: isLate ? 'Late Check-in' : 'Punctual',
              notes: isLate
                ? `Arrived ${mins - cutoffMin} mins after ${cutoffStr} · ${st.lastStation}`
                : `On schedule (before ${cutoffStr}) · ${st.lastStation}`,
            };
          })
        : prev.students,
    }));

    toast.success(`Bell cutoff set to ${cutoffStr}`, {
      description:
        next.graceMinutes > 0
          ? `Includes ${next.graceMinutes}m grace window.`
          : 'No grace window applied.',
    });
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

  const approveAllVerifiedRecaps = () => {
    const count = state.students.filter((st) => st.recapStatus === 'QR Verified').length;
    if (count === 0) {
      toast.success('All QR-verified recaps are already approved');
      return;
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.recapStatus === 'QR Verified' ? { ...st, recapStatus: 'Approved' } : st
      ),
    }));
    toast.success(`Approved ${count} QR-verified student recap${count === 1 ? '' : 's'}`);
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
      classes: state.classes,
      stations: state.stations,
      events: state.events,
      leaveRequests: state.leaveRequests,
      bellSchedule: state.bellSchedule,
      scanModalOpen,
      setScanModalOpen,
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
      simulateQrScan,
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
      addStation,
      updateStation,
      deleteStation,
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
      manageClassesModalOpen,
      importStudentsModalOpen,
      addLeaveModalOpen,
      addLeaveStudentId,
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
