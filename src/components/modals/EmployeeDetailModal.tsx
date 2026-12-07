import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Check,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  PhoneCall,
  Plus,
  QrCode,
  ScanLine,
  ShieldBan,
  ShieldCheck,
  Trash2,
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AttendanceStatus } from '@/types/attendance';

const ROLL_CALL_STATUSES: Array<{ status: AttendanceStatus; label: string }> = [
  { status: 'Punctual', label: 'Present' },
  { status: 'Late Check-in', label: 'Late' },
  { status: 'Excused', label: 'Excused' },
  { status: 'Sick Leave', label: 'Sick' },
  { status: 'Alpha', label: 'Alpha' },
];

export const EmployeeDetailModal: React.FC = () => {
  const {
    selectedStudentId,
    setSelectedStudentId,
    selectedStudentTab,
    students,
    classes,
    events,
    leaveRequests,
    stations,
    updateStudent,
    deleteStudent,
    markStudentAttendance,
    notifyGuardian,
    openAddLeaveModal,
    setStudentPassword,
    updateLeaveStatus,
    simulateQrScan,
  } = useAttendance();

  const student = students.find((s) => s.id === selectedStudentId) ?? null;

  const [activeTab, setActiveTab] = useState<'overview' | 'account' | 'activity' | 'leaves'>('overview');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editClass, setEditClass] = useState<string>(classes[0]?.name ?? 'Grade 12 · Science');
  const [editGuardianName, setEditGuardianName] = useState('');
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  useEffect(() => {
    if (student) {
      setActiveTab(selectedStudentTab);
      setEditName(student.name);
      setEditEmail(student.email);
      setEditClass(student.classGroup);
      setEditGuardianName(student.guardianName ?? '');
      setEditGuardianPhone(student.guardianPhone ?? '');
      setNoteDraft(student.notes);
      setEditingNote(false);
      setConfirmDelete(false);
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
      guardianName: editGuardianName.trim() || undefined,
      guardianPhone: editGuardianPhone.trim() || undefined,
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
      <div className="flex flex-col gap-4">
        {/* Identity & Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-secondary/60 p-3.5">
          <div className="flex items-center gap-3">
            <PortraitAvatar seed={student.portraitSeed} name={student.name} size="lg" />
            <div className="flex flex-col gap-1">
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
                {student.parentNotifiedAt && (
                  <Badge variant="outline" className="border-[#93C5FD] text-[#1D4ED8]">
                    Guardian notified {student.parentNotifiedAt}
                  </Badge>
                )}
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
            <span className="text-[11px] font-medium text-[#64748B]">Check-In Time</span>
            <p className="mt-1 text-[18px] font-semibold text-[#0F172A] tabular-nums">
              {student.checkInTime === '—' ? '—' : student.checkInTime}
            </p>
            <p className="truncate text-[11px] text-[#64748B]">
              {student.checkInTime === '—' ? 'No check-in today' : student.lastStation}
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

          <TabsContent value="overview" className="mt-3 flex flex-col gap-3">
            {/* Teacher Roll-Call Quick Override */}
            <div className="rounded-[16px] border border-border bg-secondary/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11.5px] font-semibold text-foreground">
                  Teacher Roll-Call Override
                </span>
                <span className="text-[11px] text-muted-foreground">Click to update today</span>
              </div>
              <ToggleGroup
                type="single"
                value={student.status}
                onValueChange={(val) => {
                  if (val) markStudentAttendance(student.id, val as AttendanceStatus);
                }}
                className="grid w-full grid-cols-5 bg-card/70"
              >
                {ROLL_CALL_STATUSES.map((opt) => (
                  <ToggleGroupItem
                    key={opt.status}
                    value={opt.status}
                    className="px-2 py-1.5 text-[11px] data-[state=on]:bg-primary data-[state=on]:text-white"
                  >
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {/* Details & Editable Note */}
            <div className="rounded-[16px] border border-[#E6EAF0] bg-white px-4 py-2 text-[13px]">
              <div className="flex items-center justify-between py-2">
                <span className="text-[#64748B]">Guardian Contact</span>
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-medium text-[#0F172A]">
                    {student.guardianName
                      ? `${student.guardianName}${student.guardianPhone ? ` · ${student.guardianPhone}` : ''}`
                      : 'Not set'}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => notifyGuardian(student.id)}
                    className="h-6.5 px-2 text-[11px] text-[#0F8F76]"
                  >
                    <PhoneCall className="size-3" />
                    Notify
                  </Button>
                </div>
              </div>
              <Separator />
              <div className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="shrink-0 text-[#64748B]">Teacher Note</span>
                  {!editingNote && (
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-right text-[12.5px] text-[#0F172A]">
                        {student.notes}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft(student.notes);
                          setEditingNote(true);
                        }}
                        aria-label="Edit teacher attendance note"
                        className="rounded-md p-1 text-[#64748B] hover:bg-[#F4F6FA] hover:text-[#2D73DB]"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {editingNote && (
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add attendance observation..."
                      className="h-8 flex-1 text-[12px]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        updateStudent(student.id, { notes: noteDraft.trim() || student.notes });
                        setEditingNote(false);
                      }}
                      className="h-8 gap-1 px-2.5 text-[11.5px]"
                    >
                      <Check className="size-3.5" />
                      Save
                    </Button>
                  </div>
                )}
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2">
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

              {!confirmDelete ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete student"
                  className="border-[#FECACA] text-[#D13B38] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => deleteStudent(student.id)}
                  className="bg-[#D13B38] text-white hover:bg-[#B91C1C]"
                >
                  Confirm Delete
                </Button>
              )}
            </div>
          </TabsContent>

          {/* Account Settings & Guardian Contact Tab */}
          <TabsContent value="account" className="mt-3 flex flex-col gap-4">
            <form
              onSubmit={handleSaveAccount}
              className="rounded-[16px] border border-border bg-card p-4"
            >
              <FieldGroup className="gap-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="acc-name" className="text-[11px]">Full Name</FieldLabel>
                    <Input
                      id="acc-name"
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel className="text-[11px]">Class</FieldLabel>
                    <Select value={editClass} onValueChange={setEditClass}>
                      <SelectTrigger className="h-[34px] rounded-[10px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {classes.map((cg) => (
                            <SelectItem key={cg.id} value={cg.name}>
                              {cg.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="acc-guardian" className="text-[11px]">
                      Guardian Name
                    </FieldLabel>
                    <Input
                      id="acc-guardian"
                      type="text"
                      value={editGuardianName}
                      onChange={(e) => setEditGuardianName(e.target.value)}
                      placeholder="Parent / guardian name"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="acc-phone" className="text-[11px]">
                      Guardian Phone
                    </FieldLabel>
                    <Input
                      id="acc-phone"
                      type="tel"
                      value={editGuardianPhone}
                      onChange={(e) => setEditGuardianPhone(e.target.value)}
                      placeholder="(555) 000-0000"
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="acc-email" className="text-[11px]">School Email</FieldLabel>
                  <div className="flex gap-2">
                    <Input
                      id="acc-email"
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="flex-1"
                    />
                    <Button type="submit" size="sm">
                      Save Changes
                    </Button>
                  </div>
                </Field>
              </FieldGroup>
            </form>

            {/* Set Password Form */}
            <form
              onSubmit={handleSetPassword}
              className="flex flex-col gap-2.5 rounded-[16px] border border-border bg-secondary/60 p-4"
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
                <Empty className="py-8">
                  <EmptyHeader>
                    <EmptyMedia>
                      <QrCode />
                    </EmptyMedia>
                    <EmptyTitle>No gate scans recorded today</EmptyTitle>
                    <EmptyDescription>
                      Use Simulate Gate Scan in Overview to test a check-in.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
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

          <TabsContent value="leaves" className="mt-3 flex flex-col gap-2.5">
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedStudentId(null);
                  openAddLeaveModal(student.id);
                }}
              >
                <Plus data-icon="inline-start" />
                Record Leave / Izin
              </Button>
            </div>
            <ScrollArea className="h-[195px] pr-2">
              {studentLeaves.length === 0 ? (
                <Empty className="py-8">
                  <EmptyHeader>
                    <EmptyMedia>
                      <CalendarCheck2 />
                    </EmptyMedia>
                    <EmptyTitle>No excused or sick leave requests</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="flex flex-col gap-2.5">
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
