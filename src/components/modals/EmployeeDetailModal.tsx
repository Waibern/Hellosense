import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  QrCode,
  ScanLine,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { AttendanceStatusPill } from '@/components/ui/StatusPills';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClassGroup } from '@/types/attendance';

const CLASS_GROUPS: ClassGroup[] = [
  'Grade 10 · Science',
  'Grade 11 · Science',
  'Grade 11 · Arts',
  'Grade 12 · Science',
  'Grade 12 · Social',
];

export const EmployeeDetailModal: React.FC = () => {
  const {
    selectedStudentId,
    setSelectedStudentId,
    selectedStudentTab,
    students,
    events,
    leaveRequests,
    stations,
    updateStudent,
    setStudentPassword,
    updateLeaveStatus,
    simulateQrScan,
  } = useAttendance();

  const student = students.find((s) => s.id === selectedStudentId) ?? null;

  const [activeTab, setActiveTab] = useState<'overview' | 'account' | 'activity' | 'leaves'>('overview');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editClass, setEditClass] = useState<ClassGroup>('Grade 12 · Science');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  useEffect(() => {
    if (student) {
      setActiveTab(selectedStudentTab);
      setEditName(student.name);
      setEditEmail(student.email);
      setEditClass(student.classGroup);
      setNewPassword('');
      setShowPassword(false);
      setPasswordSaved(false);
    }
  }, [student?.id, selectedStudentTab]);

  if (!student) return null;

  const studentEvents = events.filter((ev) => ev.studentId === student.id).slice(0, 8);
  const studentLeaves = leaveRequests.filter((lv) => lv.studentId === student.id);
  const mainGate = stations[0];
  const attendancePct = Math.min(100, Math.round((student.presentDays / 10) * 100));

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editEmail.trim()) return;
    updateStudent(student.id, {
      name: editName.trim(),
      email: editEmail.trim(),
      classGroup: editClass,
      homeroom: editClass,
    });
  };

  const handleSetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = setStudentPassword(student.id, newPassword);
    if (ok) {
      setPasswordSaved(true);
      setNewPassword('');
    }
  };

  return (
    <DialogShell
      open={!!student}
      onOpenChange={(open) => {
        if (!open) setSelectedStudentId(null);
      }}
      title={student.name}
      description={`${student.classGroup} · ${student.email}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Identity & Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5">
          <div className="flex items-center gap-3">
            <PortraitAvatar seed={student.portraitSeed} name={student.name} size="lg" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    student.presence === 'Check-In'
                      ? 'success'
                      : student.presence === 'Absent'
                      ? 'destructive'
                      : 'secondary'
                  }
                >
                  {student.presence}
                </Badge>
                <Badge
                  variant={student.accountStatus === 'Active' ? 'softSuccess' : 'softDestructive'}
                >
                  {student.accountStatus}
                </Badge>
              </div>
              <p className="text-[12px] text-[#64748B]">
                Last scan: {student.lastScanTime}
              </p>
            </div>
          </div>

          <AttendanceStatusPill status={student.status} />
        </div>

        {/* Compact 3-Metric Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[14px] border border-[#E6EAF0] bg-white p-3">
            <span className="text-[11px] font-medium text-[#64748B]">Attendance</span>
            <p className="mt-1 text-[18px] font-semibold text-[#0D8A5A] tabular-nums">
              {attendancePct}%
            </p>
            <Progress
              value={attendancePct}
              className="mt-2 h-1.5"
              indicatorClassName="bg-[#0D8A5A]"
            />
          </div>

          <div className="rounded-[14px] border border-[#E6EAF0] bg-white p-3">
            <span className="text-[11px] font-medium text-[#64748B]">Check-In / Out</span>
            <p className="mt-1.5 text-[12px] font-semibold text-[#0F172A] tabular-nums">
              {student.checkInTime === '—' ? 'No check-in' : student.checkInTime}
            </p>
            <p className="text-[11px] text-[#64748B] tabular-nums">
              {student.checkOutTime === '—' ? 'No check-out' : `to ${student.checkOutTime}`}
            </p>
          </div>

          <div className="rounded-[14px] border border-[#E6EAF0] bg-white p-3">
            <span className="text-[11px] font-medium text-[#64748B]">Late This Month</span>
            <p className="mt-1 text-[18px] font-semibold text-[#0F172A] tabular-nums">
              {student.lateCountMonth}
            </p>
            <p className="text-[11px] text-[#64748B]">
              {student.lateCountMonth === 0 ? 'On schedule' : 'Flagged late'}
            </p>
          </div>
        </div>

        {/* Shadcn Tabs: Overview / Account Settings / Gate Logs / Leave */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as typeof activeTab)}
          className="w-full"
        >
          <TabsList className="w-full">
            <TabsTrigger value="overview" className="flex-1">
              Overview
            </TabsTrigger>
            <TabsTrigger value="account" className="flex-1">
              Account
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex-1">
              Logs ({studentEvents.length})
            </TabsTrigger>
            <TabsTrigger value="leaves" className="flex-1">
              Leave ({studentLeaves.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-3 space-y-4">
            <div className="rounded-[16px] border border-[#E6EAF0] bg-white px-4 py-2 text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#64748B]">Class</span>
                <span className="font-medium text-[#0F172A]">{student.classGroup}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#64748B]">Gate Station</span>
                <span className="font-medium text-[#0F172A]">
                  {mainGate?.name ?? 'Main Gate QR A1'}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="shrink-0 text-[#64748B]">Notes</span>
                <span className="truncate text-right text-[#0F172A]">{student.notes}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#64748B]">Attendance Days</span>
                <span className="font-medium text-[#0F172A] tabular-nums">
                  {student.presentDays} / 10 days
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                className="flex-1"
                onClick={() =>
                  mainGate &&
                  simulateQrScan({
                    studentCode: student.studentCode,
                    stationId: mainGate.id,
                    scanMethod: 'Mobile App',
                  })
                }
              >
                <ScanLine className="size-4" />
                Simulate Gate Scan
              </Button>

              <Button
                variant="outline"
                onClick={() =>
                  updateStudent(student.id, {
                    accountStatus:
                      student.accountStatus === 'Suspended' ? 'Active' : 'Suspended',
                  })
                }
              >
                {student.accountStatus === 'Suspended' ? (
                  <>
                    <ShieldCheck className="size-4 text-[#0D8A5A]" />
                    Activate
                  </>
                ) : (
                  <>
                    <ShieldBan className="size-4 text-[#D13B38]" />
                    Suspend
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          {/* Account Settings & Password Reset Tab */}
          <TabsContent value="account" className="mt-3 space-y-4">
            <form
              onSubmit={handleSaveAccount}
              className="space-y-3 rounded-[16px] border border-[#E6EAF0] bg-white p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acc-name"
                    className="mb-1 block text-[11px] font-medium text-[#64748B]"
                  >
                    Full Name
                  </label>
                  <Input
                    id="acc-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#64748B]">
                    Class
                  </span>
                  <Select
                    value={editClass}
                    onValueChange={(v) => setEditClass(v as ClassGroup)}
                  >
                    <SelectTrigger className="h-[34px] rounded-[10px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {CLASS_GROUPS.map((cg) => (
                          <SelectItem key={cg} value={cg}>
                            {cg}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="acc-email"
                  className="mb-1 block text-[11px] font-medium text-[#64748B]"
                >
                  School Email
                </label>
                <div className="flex gap-2">
                  <Input
                    id="acc-email"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                </div>
              </div>
            </form>

            {/* Set Password Form */}
            <form
              onSubmit={handleSetPassword}
              className="space-y-2.5 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-[#2D73DB]" />
                  <span className="text-[13px] font-semibold text-[#0F172A]">
                    Set Mobile App Password
                  </span>
                </div>
                {passwordSaved && <Badge variant="softSuccess">Password Saved</Badge>}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPasswordSaved(false);
                    }}
                    placeholder="Enter new password (min 6 chars)"
                    aria-label="New password"
                    className="pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                  >
                    {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </button>
                </div>
                <Button type="submit" size="sm">
                  Set Password
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="activity" className="mt-3">
            <ScrollArea className="h-[210px] pr-2">
              {studentEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] py-10 text-center">
                  <QrCode className="mb-2 size-6 text-[#94A3B8]" />
                  <p className="text-[13px] font-medium text-[#475569]">
                    No gate scans recorded today
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Use Simulate Gate Scan in Overview to test a check-in.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F1F5F9] rounded-[16px] border border-[#E6EAF0] bg-white px-3.5">
                  {studentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-[12px]"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="size-3.5 text-[#64748B]" />
                        <div>
                          <p className="font-medium text-[#0F172A]">{ev.stationName}</p>
                          <p className="text-[11px] text-[#64748B]">{ev.scanMethod}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#64748B] tabular-nums">
                          {ev.timeLabel}
                        </span>
                        <Badge
                          variant={
                            ev.result === 'Granted'
                              ? ev.direction === 'Check-In'
                                ? 'softSuccess'
                                : 'secondary'
                              : 'softDestructive'
                          }
                        >
                          {ev.result === 'Granted' ? ev.direction : 'Denied'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="leaves" className="mt-3">
            <ScrollArea className="h-[210px] pr-2">
              {studentLeaves.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] py-10 text-center">
                  <CalendarCheck2 className="mb-2 size-6 text-[#94A3B8]" />
                  <p className="text-[13px] font-medium text-[#475569]">
                    No excused or sick leave requests
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {studentLeaves.map((lv) => (
                    <div
                      key={lv.id}
                      className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            lv.leaveType === 'Sick Leave' ? 'softDestructive' : 'cobalt'
                          }
                        >
                          {lv.leaveType}
                        </Badge>
                        <Badge
                          variant={
                            lv.approvalStatus === 'Approved'
                              ? 'softSuccess'
                              : lv.approvalStatus === 'Declined'
                              ? 'softDestructive'
                              : 'warning'
                          }
                        >
                          {lv.approvalStatus}
                        </Badge>
                      </div>
                      <p className="mt-2 text-[12px] font-semibold text-[#0F172A]">
                        {lv.dateRange} ({lv.days} {lv.days === 1 ? 'day' : 'days'})
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#475569]">{lv.reason}</p>
                      {lv.approvalStatus === 'Pending' && (
                        <div className="mt-2.5 flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                          >
                            Decline
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </DialogShell>
  );
};
