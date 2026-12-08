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
  ShieldBan,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import type { UserGender } from '@/types/attendance';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { AttendanceStatusPill } from '@/components/ui/StatusPills';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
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
    updateStudent,
    deleteStudent,
    markStudentAttendance,
    notifyGuardian,
    openAddLeaveModal,
    setStudentPassword,
    updateLeaveStatus,
  } = useAttendance();

  const student = students.find((s) => s.id === selectedStudentId) ?? null;

  const [activeTab, setActiveTab] = useState<'overview' | 'account' | 'activity' | 'leaves'>(
    'overview'
  );
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editGender, setEditGender] = useState<UserGender>('Female');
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
      setEditGender(student.gender);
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
  const attendancePct = Math.min(100, Math.round((student.presentDays / 10) * 100));

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editEmail.trim()) return;
    updateStudent(student.id, {
      name: editName.trim(),
      email: editEmail.trim(),
      gender: editGender,
      classGroup: editClass,
      homeroom: editClass,
      guardianName: editGuardianName.trim() || undefined,
      guardianPhone: editGuardianPhone.trim() || undefined,
    });
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await setStudentPassword(student.id, newPassword);
    if (ok) {
      setPasswordSaved(true);
      setNewPassword('');
    }
  };

  return (
    <Dialog
      open={!!student}
      onOpenChange={(open) => {
        if (!open) setSelectedStudentId(null);
      }}
    >
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-[520px] flex-col gap-0 overflow-hidden p-0">
        {/* Top Apple Sheet Header */}
        <DialogHeader className="px-6 pt-6 pb-4">
          <div className="flex items-start justify-between gap-4 pr-9">
            <div className="flex min-w-0 items-center gap-3.5">
              <PortraitAvatar
                seed={student.portraitSeed}
                gender={student.gender}
                name={student.name}
                size="lg"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <DialogTitle className="truncate text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                    {student.name}
                  </DialogTitle>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium',
                      student.accountStatus === 'Active'
                        ? 'bg-[#ECFDF5] text-[#0D8A5A]'
                        : 'bg-[#FEF2F2] text-[#D13B38]'
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-1.5 rounded-full',
                        student.accountStatus === 'Active' ? 'bg-[#0D8A5A]' : 'bg-[#D13B38]'
                      )}
                    />
                    {student.accountStatus}
                  </span>
                </div>
                <DialogDescription className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                  {student.classGroup} · {student.studentCode}
                </DialogDescription>
              </div>
            </div>

            <div className="shrink-0 pt-0.5">
              <AttendanceStatusPill status={student.status} />
            </div>
          </div>

          {/* Unified Hairline 3-Metric Bar */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-[14px] border border-border bg-secondary/45">
            <div className="px-3.5 py-2.5">
              <p className="text-[10.5px] font-medium text-muted-foreground">Attendance</p>
              <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-[#0D8A5A] tabular-nums">
                {attendancePct}%
              </p>
              <Progress
                value={attendancePct}
                className="mt-1.5 h-1"
                indicatorClassName="bg-[#0D8A5A]"
              />
            </div>

            <div className="px-3.5 py-2.5">
              <p className="text-[10.5px] font-medium text-muted-foreground">Check-In</p>
              <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
                {student.checkInTime}
              </p>
              <p className="truncate text-[10.5px] text-muted-foreground">
                {student.checkInTime === '—' ? 'No scan today' : student.lastStation}
              </p>
            </div>

            <div className="px-3.5 py-2.5">
              <p className="text-[10.5px] font-medium text-muted-foreground">Late (Month)</p>
              <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
                {student.lateCountMonth}
              </p>
              <p className="text-[10.5px] text-muted-foreground">
                {student.lateCountMonth === 0 ? 'On schedule' : 'Flagged late'}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as typeof activeTab)}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 rounded-full bg-secondary/80 p-1">
              <TabsTrigger value="overview" className="rounded-full text-[12px]">
                Overview
              </TabsTrigger>
              <TabsTrigger value="account" className="rounded-full text-[12px]">
                Account
              </TabsTrigger>
              <TabsTrigger value="activity" className="rounded-full text-[12px]">
                Logs ({studentEvents.length})
              </TabsTrigger>
              <TabsTrigger value="leaves" className="rounded-full text-[12px]">
                Leave ({studentLeaves.length})
              </TabsTrigger>
            </TabsList>

            {/* OVERVIEW TAB */}
            <TabsContent value="overview" className="mt-4 flex flex-col gap-3.5">
              {/* Segmented Roll-Call Control */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11.5px] font-semibold tracking-[-0.01em] text-foreground">
                    Roll-Call Override
                  </span>
                  <span className="text-[11px] text-muted-foreground">Tap to update today</span>
                </div>
                <ToggleGroup
                  type="single"
                  value={student.status}
                  onValueChange={(val) => {
                    if (val) markStudentAttendance(student.id, val as AttendanceStatus);
                  }}
                  className="grid w-full grid-cols-5 rounded-[12px] border border-border bg-secondary/50 p-1"
                >
                  {ROLL_CALL_STATUSES.map((opt) => (
                    <ToggleGroupItem
                      key={opt.status}
                      value={opt.status}
                      className="apple-press rounded-[8px] px-2 py-1.5 text-[11.5px] font-medium data-[state=on]:bg-primary data-[state=on]:text-white data-[state=on]:shadow-xs"
                    >
                      {opt.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              {/* Apple Settings-Style Grouped Details */}
              <div className="divide-y divide-border/70 rounded-[14px] border border-border bg-card">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                  <span className="shrink-0 text-muted-foreground">Guardian</span>
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-foreground">
                      {student.guardianName
                        ? `${student.guardianName}${
                            student.guardianPhone ? ` · ${student.guardianPhone}` : ''
                          }`
                        : 'Not set'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => notifyGuardian(student.id)}
                      className="h-6.5 shrink-0 px-2.5 text-[11px] text-[#0F8F76]"
                    >
                      <PhoneCall className="size-3" />
                      {student.parentNotifiedAt ? `Sent ${student.parentNotifiedAt}` : 'Notify'}
                    </Button>
                  </div>
                </div>

                <div className="px-4 py-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-muted-foreground">Teacher Note</span>
                    {!editingNote && (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-right font-medium text-foreground">
                          {student.notes}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setNoteDraft(student.notes);
                            setEditingNote(true);
                          }}
                          aria-label="Edit teacher attendance note"
                          className="size-6.5 shrink-0 rounded-md text-muted-foreground hover:text-primary"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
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
                        className="h-8 px-3 text-[11.5px]"
                      >
                        <Check className="size-3.5" />
                        Save
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                  <span className="text-muted-foreground">Attendance Days</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {student.presentDays} / 10 days
                  </span>
                </div>
              </div>

              {/* Clean Bottom Action Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  className="flex-1"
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
                      <ShieldCheck data-icon="inline-start" className="text-[#0D8A5A]" />
                      Activate
                    </>
                  ) : (
                    <>
                      <ShieldBan data-icon="inline-start" className="text-[#D13B38]" />
                      Suspend
                    </>
                  )}
                </Button>

                {!confirmDelete ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete student"
                    className="border-[#FECACA] text-[#D13B38] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                  >
                    <Trash2 />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => deleteStudent(student.id)}
                  >
                    Confirm Delete
                  </Button>
                )}
              </div>
            </TabsContent>

            {/* ACCOUNT TAB */}
            <TabsContent value="account" className="mt-4 flex flex-col gap-3.5">
              <form
                onSubmit={handleSaveAccount}
                className="rounded-[14px] border border-border bg-card p-4"
              >
                <FieldGroup className="gap-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="acc-name" className="text-[11px]">
                        Full Name
                      </FieldLabel>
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
                        <SelectTrigger className="h-9 rounded-[12px]">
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
                      <FieldLabel className="text-[11px]">Gender</FieldLabel>
                      <Select
                        value={editGender}
                        onValueChange={(v) => setEditGender(v as UserGender)}
                      >
                        <SelectTrigger aria-label="Edit student gender" className="h-9 rounded-[12px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Male">Male</SelectItem>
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
                    <FieldLabel htmlFor="acc-email" className="text-[11px]">
                      School Email
                    </FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id="acc-email"
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="flex-1"
                      />
                      <Button type="submit" size="sm" className="h-9 px-4">
                        Save Changes
                      </Button>
                    </div>
                  </Field>
                </FieldGroup>
              </form>

              <form
                onSubmit={handleSetPassword}
                className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-secondary/45 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="size-4 text-primary" />
                    <span className="text-[12.5px] font-semibold text-foreground">
                      Mobile App Password
                    </span>
                  </div>
                  {passwordSaved && <Badge variant="softSuccess">Password Saved</Badge>}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <InputGroup className="h-9 flex-1 rounded-[12px] bg-card pr-1.5 pl-3">
                    <InputGroupInput
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setPasswordSaved(false);
                      }}
                      placeholder="Enter new password (min 6 chars)"
                      aria-label="New password"
                    />
                    <InputGroupAddon>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="size-7 rounded-md"
                      >
                        {showPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </InputGroupAddon>
                  </InputGroup>
                  <Button type="submit" size="sm" className="h-9 px-4">
                    Set Password
                  </Button>
                </div>
              </form>
            </TabsContent>

            {/* LOGS TAB */}
            <TabsContent value="activity" className="mt-4">
              <ScrollArea className="h-[230px] pr-2">
                {studentEvents.length === 0 ? (
                  <Empty className="py-8">
                    <EmptyHeader>
                      <EmptyMedia>
                        <QrCode />
                      </EmptyMedia>
                      <EmptyTitle>No gate scans recorded today</EmptyTitle>
                      <EmptyDescription>
                        QR check-ins from the student mobile app will appear here in real time.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <div className="divide-y divide-border/70 rounded-[14px] border border-border bg-card px-4">
                    {studentEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-[12px]"
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="size-3.5 text-muted-foreground" />
                          <div>
                            <p className="font-medium text-foreground">{ev.stationName}</p>
                            <p className="text-[11px] text-muted-foreground">{ev.scanMethod}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-muted-foreground tabular-nums">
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

            {/* LEAVES TAB */}
            <TabsContent value="leaves" className="mt-4 flex flex-col gap-2.5">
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
              <ScrollArea className="h-[200px] pr-2">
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
                        className="rounded-[14px] border border-border bg-secondary/45 p-3.5"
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
                        <p className="mt-2 text-[12px] font-semibold text-foreground">
                          {lv.dateRange} ({lv.days} {lv.days === 1 ? 'day' : 'days'})
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">{lv.reason}</p>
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
      </DialogContent>
    </Dialog>
  );
};
