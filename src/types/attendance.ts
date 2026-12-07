export type NavPage =
  | 'dashboard'
  | 'students'
  | 'stations'
  | 'attendance'
  | 'recap'
  | 'insights';

export type PresenceState = 'Check-In' | 'Check-Out' | 'Absent';

export type AttendanceStatus =
  | 'Punctual'
  | 'Late Check-in'
  | 'Excused'
  | 'Sick Leave'
  | 'Alpha';

export type StudentStatus = 'Active' | 'Suspended' | 'Graduated';

export type StationStatus = 'Online' | 'Degraded' | 'Offline';

export type ClassGroup =
  | 'Grade 10 · Science'
  | 'Grade 11 · Science'
  | 'Grade 11 · Arts'
  | 'Grade 12 · Science'
  | 'Grade 12 · Social';

export interface Student {
  id: string;
  studentCode: string;
  name: string;
  homeroom: string;
  classGroup: ClassGroup;
  email: string;
  portraitSeed: number;
  accountStatus: StudentStatus;
  allowedZones: string[];
  presence: PresenceState;
  checkInTime: string;
  checkOutTime: string;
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
  directionMode: 'Bidirectional' | 'Entry Gate' | 'Exit Gate';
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
  direction: 'Check-In' | 'Check-Out' | 'Denied';
  scanMethod: 'Mobile App' | 'Classroom Kiosk';
  result:
    | 'Granted'
    | 'Denied - Expired QR'
    | 'Denied - Suspended Account'
    | 'Denied - Unknown Student';
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  homeroom: string;
  classGroup: ClassGroup;
  portraitSeed: number;
  leaveType: 'Excused Leave' | 'Sick Leave' | 'School Activity' | 'Half-Day Pass';
  dateRange: string;
  days: number;
  reason: string;
  approvalStatus: 'Pending' | 'Approved' | 'Declined';
}

export interface InsightSlide {
  id: string;
  metric: string;
  subtitle: string;
  description: string;
  category: 'Forecast' | 'Stations' | 'Attendance';
  ctaLabel: string;
  targetPage: NavPage;
}

export interface MonthlyTrendPoint {
  month: string;
  avgCheckInMin: number;
  avgCheckOutMin: number;
  checkInLabel: string;
  checkOutLabel: string;
}

export interface WeekdayRatePoint {
  day: string;
  fullDay: string;
  rate: number;
  highlight?: boolean;
}
