import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  CalendarPlus,
  Check,
  CheckCheck,
  ClipboardCheck,
  Download,
  FileText,
  HeartPulse,
  MoreHorizontal,
  PhoneCall,
  PlaneTakeoff,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { getSignedLeaveAttachmentUrl } from '@/services/attendanceService';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { computeSchoolSnapshot } from '@/lib/attendanceMetrics';
import { LeaveRequest } from '@/types/attendance';

type ApprovalFilter = 'All' | LeaveRequest['approvalStatus'];
type LeaveTypeFilter = 'All' | LeaveRequest['leaveType'];

const LEAVE_TYPE_OPTIONS: LeaveRequest['leaveType'][] = [
  'Sick Leave',
  'Excused Leave',
  'School Activity',
  'Half-Day Pass',
];

function getLeaveTypeBadgeVariant(type: LeaveRequest['leaveType']) {
  switch (type) {
    case 'Sick Leave':
      return 'softDestructive' as const;
    case 'Excused Leave':
      return 'softPrimary' as const;
    case 'School Activity':
      return 'softSuccess' as const;
    case 'Half-Day Pass':
      return 'softWarning' as const;
  }
}

function getApprovalBadgeVariant(status: LeaveRequest['approvalStatus']) {
  switch (status) {
    case 'Approved':
      return 'softSuccess' as const;
    case 'Declined':
      return 'softDestructive' as const;
    case 'Pending':
      return 'warning' as const;
  }
}

export const LeavesPage: React.FC = () => {
  const {
    leaveRequests,
    students,
    stations,
    events,
    classes,
    globalSearch,
    openAddLeaveModal,
    updateLeaveStatus,
    approveAllPendingLeaves,
    deleteLeaveRequest,
    setSelectedStudentId,
    notifyGuardian,
  } = useAttendance();

  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('All');
  const [typeFilter, setTypeFilter] = useState<LeaveTypeFilter>('All');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingLeaveId, setInspectingLeaveId] = useState<string | null>(null);

  const snapshot = useMemo(
    () => computeSchoolSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const counts = useMemo(() => {
    const pending = leaveRequests.filter((l) => l.approvalStatus === 'Pending').length;
    const approved = leaveRequests.filter((l) => l.approvalStatus === 'Approved').length;
    const declined = leaveRequests.filter((l) => l.approvalStatus === 'Declined').length;
    const sick = leaveRequests.filter((l) => l.leaveType === 'Sick Leave').length;
    const excused = leaveRequests.filter((l) => l.leaveType === 'Excused Leave').length;
    const activity = leaveRequests.filter((l) => l.leaveType === 'School Activity').length;
    const halfDay = leaveRequests.filter((l) => l.leaveType === 'Half-Day Pass').length;
    const totalDays = leaveRequests
      .filter((l) => l.approvalStatus !== 'Declined')
      .reduce((sum, l) => sum + l.days, 0);
    const reviewedRate =
      leaveRequests.length > 0
        ? Math.round(((approved + declined) / leaveRequests.length) * 100)
        : 100;

    return {
      pending,
      approved,
      declined,
      sick,
      excused,
      activity,
      halfDay,
      totalDays,
      reviewedRate,
    };
  }, [leaveRequests]);

  const unexcusedAlphaStudents = useMemo(
    () =>
      students.filter(
        (st) =>
          st.presence === 'Absent' &&
          st.status === 'Alpha' &&
          !leaveRequests.some(
            (lv) => lv.studentId === st.id && lv.approvalStatus !== 'Declined'
          )
      ),
    [students, leaveRequests]
  );

  const filteredLeaves = useMemo(() => {
    const q = (searchQuery || globalSearch).trim().toLowerCase();
    return leaveRequests.filter((lv) => {
      if (approvalFilter !== 'All' && lv.approvalStatus !== approvalFilter) return false;
      if (typeFilter !== 'All' && lv.leaveType !== typeFilter) return false;
      if (classFilter !== 'All' && lv.classGroup !== classFilter) return false;
      if (!q) return true;
      return (
        lv.studentName.toLowerCase().includes(q) ||
        lv.studentCode.toLowerCase().includes(q) ||
        lv.classGroup.toLowerCase().includes(q) ||
        lv.leaveType.toLowerCase().includes(q) ||
        lv.reason.toLowerCase().includes(q) ||
        lv.dateRange.toLowerCase().includes(q)
      );
    });
  }, [leaveRequests, approvalFilter, typeFilter, classFilter, searchQuery, globalSearch]);

  const inspectingLeave = useMemo(
    () => leaveRequests.find((lv) => lv.id === inspectingLeaveId) ?? null,
    [leaveRequests, inspectingLeaveId]
  );

  const inspectingStudent = useMemo(
    () =>
      inspectingLeave
        ? students.find((s) => s.id === inspectingLeave.studentId) ?? null
        : null,
    [students, inspectingLeave]
  );

  const hasActiveFilters =
    approvalFilter !== 'All' ||
    typeFilter !== 'All' ||
    classFilter !== 'All' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setApprovalFilter('All');
    setTypeFilter('All');
    setClassFilter('All');
    setSearchQuery('');
  };

  const handleExportCsv = () => {
    const headers = [
      'Student Code',
      'Student Name',
      'Class',
      'Leave Type',
      'Date Range',
      'Days',
      'Reason',
      'Status',
    ];
    const rows = filteredLeaves.map((lv) => [
      lv.studentCode,
      lv.studentName,
      lv.classGroup,
      lv.leaveType,
      lv.dateRange,
      String(lv.days),
      `"${lv.reason.replace(/"/g, '""')}"`,
      lv.approvalStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hellosense-leave-requests.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLeaves.length} leave records`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Apple Bento Summary Row */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Hero Cobalt Card: Pending Approval Queue */}
        <section className="hs-insight-hero flex flex-col justify-between p-6 text-white lg:col-span-4">
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-4" />
                <span className="text-[14.5px] font-medium">Leave Approvals</span>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums backdrop-blur-xs">
                {leaveRequests.length} Total
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="apple-display text-[38px] font-normal tabular-nums">
                {counts.pending}
              </span>
              <span className="text-[13px] font-medium text-white/90">
                Pending {counts.pending === 1 ? 'Request' : 'Requests'}
              </span>
            </div>

            <p className="text-[12.5px] leading-relaxed text-white/90">
              {counts.pending > 0
                ? `${counts.pending} student leave notice${counts.pending === 1 ? '' : 's'} awaiting homeroom or coordinator sign-off.`
                : 'All submitted sick notes and excused passes have been reviewed.'}
            </p>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="white"
              size="sm"
              onClick={() => openAddLeaveModal()}
              className="font-semibold text-[#1D4ED8]"
            >
              <CalendarPlus data-icon="inline-start" />
              Record Leave
            </Button>

            {counts.pending > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={approveAllPendingLeaves}
                className="border border-white/30 bg-white/15 text-white shadow-none backdrop-blur-xs hover:bg-white/25"
              >
                <CheckCheck data-icon="inline-start" />
                Approve All ({counts.pending})
              </Button>
            )}
          </div>
        </section>

        {/* Breakdown Bento Card */}
        <Card className="flex flex-col justify-between lg:col-span-8">
          <CardHeader>
            <CardIconHeader
              icon={<CalendarCheck2 />}
              title="Leave & Permission Overview"
              subtitle="Student sick notes, parent-submitted excuses, and school activity passes synced with daily attendance."
              rightSlot={
                <Badge variant="softPrimary" className="tabular-nums">
                  {counts.totalDays} active leave days
                </Badge>
              }
            />
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() =>
                  setTypeFilter((prev) => (prev === 'Sick Leave' ? 'All' : 'Sick Leave'))
                }
                className="apple-press flex flex-col gap-1 rounded-[16px] border border-border bg-secondary/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11.5px] font-medium">Sick Leave</span>
                  <HeartPulse className="size-3.5 text-[#D13B38]" />
                </div>
                <span className="apple-display text-[24px] font-medium text-foreground tabular-nums">
                  {counts.sick}
                </span>
                <span className="text-[11px] text-muted-foreground">Medical &amp; rest notes</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTypeFilter((prev) => (prev === 'Excused Leave' ? 'All' : 'Excused Leave'))
                }
                className="apple-press flex flex-col gap-1 rounded-[16px] border border-border bg-secondary/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11.5px] font-medium">Excused Leave</span>
                  <FileText className="size-3.5 text-[#2D73DB]" />
                </div>
                <span className="apple-display text-[24px] font-medium text-foreground tabular-nums">
                  {counts.excused}
                </span>
                <span className="text-[11px] text-muted-foreground">Parent-approved izin</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTypeFilter((prev) =>
                    prev === 'School Activity' ? 'All' : 'School Activity'
                  )
                }
                className="apple-press flex flex-col gap-1 rounded-[16px] border border-border bg-secondary/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11.5px] font-medium">School Activity</span>
                  <PlaneTakeoff className="size-3.5 text-[#0D8A5A]" />
                </div>
                <span className="apple-display text-[24px] font-medium text-foreground tabular-nums">
                  {counts.activity}
                </span>
                <span className="text-[11px] text-muted-foreground">Competitions &amp; events</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTypeFilter((prev) => (prev === 'Half-Day Pass' ? 'All' : 'Half-Day Pass'))
                }
                className="apple-press flex flex-col gap-1 rounded-[16px] border border-border bg-secondary/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-[11.5px] font-medium">Half-Day Pass</span>
                  <UserCheck className="size-3.5 text-[#CA8A04]" />
                </div>
                <span className="apple-display text-[24px] font-medium text-foreground tabular-nums">
                  {counts.halfDay}
                </span>
                <span className="text-[11px] text-muted-foreground">Early departure pass</span>
              </button>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-medium text-muted-foreground">Review completion</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {counts.reviewedRate}% ({counts.approved} approved · {counts.declined} declined)
                </span>
              </div>
              <Progress value={counts.reviewedRate} className="h-1.5" />
            </div>

            <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
              <span>Unexcused Alpha today:</span>
              <Badge variant={snapshot.alphaStudentsCount > 0 ? 'softDestructive' : 'softSuccess'}>
                {snapshot.alphaStudentsCount}
              </Badge>
            </div>
          </CardFooter>
        </Card>
      </div>

      {/* Unexcused Alpha Callout using shadcn Alert */}
      {unexcusedAlphaStudents.length > 0 && (
        <Alert variant="warning">
          <AlertCircle />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <AlertTitle>
                {unexcusedAlphaStudents.length} absent{' '}
                {unexcusedAlphaStudents.length === 1 ? 'student has' : 'students have'} no leave
                notice on file
              </AlertTitle>
              <AlertDescription>
                {unexcusedAlphaStudents.map((s) => s.name).join(', ')} — currently marked Alpha.
                Log a parent excuse or sick note if received.
              </AlertDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openAddLeaveModal(unexcusedAlphaStudents[0]?.id)}
            >
              <CalendarPlus data-icon="inline-start" />
              Log Leave for {unexcusedAlphaStudents[0]?.name.split(' ')[0]}
            </Button>
          </div>
        </Alert>
      )}

      {/* Main Leave Requests Table Card */}
      <Card className="overflow-hidden">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardIconHeader
              icon={<FileText />}
              title="Student Leave Requests"
              subtitle="Review parent-submitted permissions, verify medical reasons, and sync status with attendance."
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={handleExportCsv}>
                <Download data-icon="inline-start" />
                Export CSV
              </Button>
              <Button type="button" onClick={() => openAddLeaveModal()}>
                <CalendarPlus data-icon="inline-start" />
                New Leave Request
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup
              type="single"
              value={approvalFilter}
              onValueChange={(v) => {
                if (v) setApprovalFilter(v as ApprovalFilter);
              }}
              aria-label="Filter by approval status"
            >
              <ToggleGroupItem value="All">All ({leaveRequests.length})</ToggleGroupItem>
              <ToggleGroupItem value="Pending">Pending ({counts.pending})</ToggleGroupItem>
              <ToggleGroupItem value="Approved">Approved ({counts.approved})</ToggleGroupItem>
              <ToggleGroupItem value="Declined">Declined ({counts.declined})</ToggleGroupItem>
            </ToggleGroup>

            <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
              <InputGroup className="w-full sm:w-[220px]">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student or reason..."
                  aria-label="Search leave requests"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear leave search"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </InputGroup>

              <div className="w-full sm:w-[170px]">
                <Select
                  value={typeFilter}
                  onValueChange={(v) => setTypeFilter(v as LeaveTypeFilter)}
                >
                  <SelectTrigger aria-label="Filter by leave type">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="All">All Leave Types</SelectItem>
                      {LEAVE_TYPE_OPTIONS.map((lt) => (
                        <SelectItem key={lt} value={lt}>
                          {lt}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-[180px]">
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger aria-label="Filter by class">
                    <SelectValue placeholder="All Classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="All">All Classes</SelectItem>
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={c.name}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredLeaves.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia>
                  <ClipboardCheck />
                </EmptyMedia>
                <EmptyTitle>No leave requests found</EmptyTitle>
                <EmptyDescription>
                  {hasActiveFilters
                    ? 'Try clearing your active status, type, or search filters.'
                    : 'No student leave permissions have been submitted yet.'}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                {hasActiveFilters && (
                  <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => openAddLeaveModal()}>
                  <CalendarPlus data-icon="inline-start" />
                  Record Leave
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>Dates &amp; Duration</TableHead>
                  <TableHead>Reason / Note</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeaves.map((lv) => (
                  <TableRow
                    key={lv.id}
                    onClick={() => setInspectingLeaveId(lv.id)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <PortraitAvatar
                          seed={lv.portraitSeed}
                          gender={lv.gender}
                          name={lv.studentName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {lv.studentName}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {lv.studentCode}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary">{lv.classGroup}</Badge>
                    </TableCell>

                    <TableCell>
                      <Badge variant={getLeaveTypeBadgeVariant(lv.leaveType)}>
                        {lv.leaveType}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-[12.5px] font-medium text-foreground tabular-nums">
                          {lv.dateRange}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {lv.days} {lv.days === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="max-w-[240px]">
                      <p className="truncate text-[12.5px] text-muted-foreground" title={lv.reason}>
                        {lv.reason}
                      </p>
                    </TableCell>

                    <TableCell>
                      <Badge variant={getApprovalBadgeVariant(lv.approvalStatus)}>
                        {lv.approvalStatus}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {lv.approvalStatus === 'Pending' && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                              className="h-7.5 border-[#A7F3D0] bg-[#ECFDF5] px-2.5 text-[11px] font-semibold text-[#047857] hover:border-[#0D8A5A] hover:bg-[#0D8A5A] hover:text-white"
                            >
                              <Check data-icon="inline-start" />
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                              className="h-7.5 border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[11px] font-semibold text-[#B91C1C] hover:border-[#D13B38] hover:bg-[#D13B38] hover:text-white"
                            >
                              <X data-icon="inline-start" />
                              Decline
                            </Button>
                          </>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`More actions for ${lv.studentName}`}
                              className="size-7.5"
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onSelect={() => setInspectingLeaveId(lv.id)}>
                                <FileText />
                                Inspect Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => setSelectedStudentId(lv.studentId)}>
                                <UserCheck />
                                View Student Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => notifyGuardian(lv.studentId)}>
                                <PhoneCall />
                                Notify Guardian
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              {lv.approvalStatus !== 'Approved' && (
                                <DropdownMenuItem
                                  onSelect={() => updateLeaveStatus(lv.id, 'Approved')}
                                >
                                  <Check className="text-[#0D8A5A]" />
                                  Mark Approved
                                </DropdownMenuItem>
                              )}
                              {lv.approvalStatus !== 'Declined' && (
                                <DropdownMenuItem
                                  onSelect={() => updateLeaveStatus(lv.id, 'Declined')}
                                >
                                  <X className="text-[#D13B38]" />
                                  Mark Declined
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onSelect={() => deleteLeaveRequest(lv.id)}
                                className="text-destructive focus:bg-[#FEF2F2] focus:text-destructive"
                              >
                                <Trash2 />
                                Delete Request
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Apple-style Translucent Detail Sheet */}
      <Sheet
        open={!!inspectingLeave}
        onOpenChange={(open) => {
          if (!open) setInspectingLeaveId(null);
        }}
      >
        <SheetContent className="justify-between gap-6">
          {inspectingLeave && (
            <>
              <div className="flex flex-col gap-5">
                <SheetHeader>
                  <SheetTitle>Leave Request Details</SheetTitle>
                  <SheetDescription>
                    Submitted for {inspectingLeave.studentName} ({inspectingLeave.studentCode})
                  </SheetDescription>
                </SheetHeader>

                <div className="flex items-center justify-between gap-3 rounded-[18px] border border-border bg-secondary/60 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <PortraitAvatar
                      seed={inspectingLeave.portraitSeed}
                      gender={inspectingLeave.gender}
                      name={inspectingLeave.studentName}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-foreground">
                        {inspectingLeave.studentName}
                      </p>
                      <p className="truncate text-[12px] text-muted-foreground">
                        {inspectingLeave.classGroup}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getApprovalBadgeVariant(inspectingLeave.approvalStatus)}>
                    {inspectingLeave.approvalStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[16px] border border-border bg-card p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Leave Type</p>
                    <div className="mt-1.5">
                      <Badge variant={getLeaveTypeBadgeVariant(inspectingLeave.leaveType)}>
                        {inspectingLeave.leaveType}
                      </Badge>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-border bg-card p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Duration</p>
                    <p className="mt-1 text-[14px] font-semibold text-foreground tabular-nums">
                      {inspectingLeave.dateRange}
                    </p>
                    <p className="text-[11.5px] text-muted-foreground tabular-nums">
                      {inspectingLeave.days} {inspectingLeave.days === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                </div>

                    <div className="flex flex-col gap-1.5 rounded-[16px] border border-border bg-card p-4">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Reason &amp; Supporting Note
                  </span>
                  <p className="text-[13px] leading-relaxed text-foreground">
                    {inspectingLeave.reason}
                  </p>
                  {inspectingLeave.attachmentName && (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-[12px] border border-[#BFDBFE] bg-[#EFF6FF]/60 px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="size-4 shrink-0 text-[#2D73DB]" />
                        <span className="truncate text-[12px] font-medium text-[#1D4ED8]">
                          {inspectingLeave.attachmentName}
                        </span>
                      </div>
                      {inspectingLeave.attachmentUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            const signed = await getSignedLeaveAttachmentUrl(
                              inspectingLeave.attachmentUrl
                            );
                            if (signed) {
                              window.open(signed, '_blank', 'noopener,noreferrer');
                            } else {
                              toast.error('Unable to open proof attachment');
                            }
                          }}
                          className="shrink-0 text-[11.5px] font-semibold text-[#2D73DB] hover:underline"
                        >
                          View Proof
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {inspectingStudent && (
                  <div className="flex items-center justify-between gap-3 rounded-[16px] border border-border bg-secondary/40 p-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Parent / Guardian Contact
                      </p>
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {inspectingStudent.guardianName ?? 'Not listed'}
                      </p>
                      <p className="text-[12px] text-muted-foreground tabular-nums">
                        {inspectingStudent.guardianPhone ?? 'No phone on file'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => notifyGuardian(inspectingStudent.id)}
                    >
                      <PhoneCall data-icon="inline-start" />
                      Notify
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                <Separator />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={() => {
                      updateLeaveStatus(inspectingLeave.id, 'Approved');
                    }}
                  >
                    <Check data-icon="inline-start" />
                    Approve Leave
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 border-[#FECACA] text-[#B91C1C] hover:border-[#D13B38] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    onClick={() => {
                      updateLeaveStatus(inspectingLeave.id, 'Declined');
                    }}
                  >
                    <X data-icon="inline-start" />
                    Decline
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    const sid = inspectingLeave.studentId;
                    setInspectingLeaveId(null);
                    setSelectedStudentId(sid);
                  }}
                >
                  <UserCheck data-icon="inline-start" />
                  Open Full Student Profile
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};
