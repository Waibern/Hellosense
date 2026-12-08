export type NavPage =
  | 'dashboard'
  | 'students'
  | 'stations'
  | 'attendance'
  | 'recap'
  | 'leaves';

export type PresenceState = 'Check-In' | 'Absent';

export type AttendanceStatus =
  | 'Punctual'
  | 'Late Check-in'
  | 'Excused'
  | 'Sick Leave'
  | 'Alpha'
  | 'Awaiting QR';

export type StudentStatus = 'Active' | 'Suspended' | 'Graduated';

export type UserGender = 'Male' | 'Female';

export type StationStatus = 'Online' | 'Degraded' | 'Offline';

export type ClassGroup = string;

export interface SchoolClass {
  id: string;
  name: string;
  shortLabel: string;
  homeroomTeacher: string;
  room: string;
}

export interface BellSchedule {
  startTimeMin: number;
  graceMinutes: number;
  alphaCutoffMin: number;
}

export interface Student {
  id: string;
  studentCode: string;
  name: string;
  homeroom: string;
  classGroup: ClassGroup;
  email: string;
  guardianName?: string;
  guardianPhone?: string;
  parentNotifiedAt?: string;
  portraitSeed: number;
  gender: UserGender;
  accountStatus: StudentStatus;
  allowedZones: string[];
  presence: PresenceState;
  checkInTime: string;
  status: AttendanceStatus;
  notes: string;
  lastStation: string;
  lastScanTime: string;
  presentDays: number;
  lateCountMonth: number;
  recapStatus: 'QR Verified' | 'Approved' | 'Needs Review';
}

export interface QrStation {
  id: string;
  name: string;
  zone: string;
  location: string;
  qrMode: 'Dynamic 5s' | 'Static Poster' | 'Kiosk Camera';
  refreshIntervalSec: number;
  scanSuccessRate: number;
  status: StationStatus;
  latencyMs: number;
  scansToday: number;
  directionMode: 'Entry Gate';
}

export interface QrScanEvent {
  id: string;
  timeLabel: string;
  dateLabel: string;
  stationCode: string;
  studentId: string | null;
  studentName: string;
  studentCode: string;
  stationId: string;
  stationName: string;
  zone: string;
  direction: 'Check-In' | 'Denied';
  scanMethod: 'Mobile App' | 'Classroom Kiosk';
  result:
    | 'Granted'
    | 'Denied - Expired QR'
    | 'Denied - Suspended Account'
    | 'Denied - Unknown Student'
    | 'Denied - On Approved Leave';
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  homeroom: string;
  classGroup: ClassGroup;
  portraitSeed: number;
  gender: UserGender;
  leaveType: 'Excused Leave' | 'Sick Leave' | 'School Activity' | 'Half-Day Pass';
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  dateRange: string;
  days: number;
  reason: string;
  attachmentName?: string;
  attachmentUrl?: string;
  approvalStatus: 'Pending' | 'Approved' | 'Declined';
}

export interface MonthlyTrendPoint {
  month: string;
  avgCheckInMin: number;
  checkInLabel: string;
}

export interface WeekdayRatePoint {
  day: string;
  fullDay: string;
  rate: number;
  highlight?: boolean;
}

export type StaffRole = 'Admin' | 'Coordinator' | 'Homeroom Teacher' | 'Gate Officer';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  portraitSeed: number;
  gender: UserGender;
}
