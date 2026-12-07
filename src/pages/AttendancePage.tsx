import React, { useMemo, useState } from 'react';
import {
  Check,
  History,
  MoreVertical,
  Plus,
  ScanLine,
  UserCheck,
  X,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { AvgCheckInChart } from '@/components/charts/AvgCheckInChart';
import { OnTimeSparkline } from '@/components/charts/OnTimeSparkline';
import { AttendanceInsightCard } from '@/components/charts/AttendanceInsightCard';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { AttendanceStatusPill, PresencePill } from '@/components/ui/StatusPills';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { computeCampusSnapshot } from '@/lib/attendanceMetrics';

type HistoryTab = 'today' | 'absent' | 'leave';

export const AttendancePage: React.FC = () => {
  const {
    students,
    stations,
    leaveRequests,
    globalSearch,
    setAddStudentModalOpen,
    setSelectedStudentId,
    simulateQrScan,
    updateLeaveStatus,
  } = useAttendance();

  const [activeTab, setActiveTab] = useState<HistoryTab>('today');
  const [viewAll, setViewAll] = useState(false);

  const firstOnlineStation = stations.find((s) => s.status === 'Online') ?? stations[0];

  const snapshot = useMemo(
    () => computeCampusSnapshot(students, leaveRequests, stations, []),
    [students, leaveRequests, stations]
  );

  const filteredStudents = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const base =
      activeTab === 'absent'
        ? students.filter((s) => s.presence === 'Absent')
        : students;

    const searched = q
      ? base.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q) ||
            s.homeroom.toLowerCase().includes(q) ||
            s.classGroup.toLowerCase().includes(q)
        )
      : base;

    if (activeTab === 'today' && !viewAll && !q) {
      return searched.slice(0, 4);
    }
    return searched;
  }, [students, activeTab, globalSearch, viewAll]);

  const filteredLeaves = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return leaveRequests;
    return leaveRequests.filter(
      (lv) =>
        lv.studentName.toLowerCase().includes(q) ||
        lv.studentCode.toLowerCase().includes(q) ||
        lv.classGroup.toLowerCase().includes(q) ||
        lv.leaveType.toLowerCase().includes(q) ||
        lv.reason.toLowerCase().includes(q)
    );
  }, [leaveRequests, globalSearch]);

  return (
    <div className="space-y-5">
      {/* Top 3-Column Asymmetric Bento Grid matching Reference */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <AvgCheckInChart
            avgCheckInLabel={snapshot.avgCheckInLabel}
            avgCheckOutLabel={snapshot.avgCheckOutLabel}
          />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <OnTimeSparkline onTimePercent={snapshot.onTimeRatePct} deltaLabel="+2.3%" />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <AttendanceInsightCard onOpenLeaveTab={() => setActiveTab('leave')} />
        </div>
      </div>

      {/* Bottom Check-in/out History Card */}
      <section className="hs-card w-full max-w-full overflow-x-hidden p-5 sm:p-6">
        {/* Card Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardIconHeader
            icon={<History className="h-4 w-4" />}
            title="Check-in/out History"
          />

          <div className="flex items-center gap-3">
            <Button
              type="button"
              onClick={() => setAddStudentModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add New Student
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setViewAll((v) => !v)}
              className="text-[#0F172A] hover:text-[#2D73DB]"
            >
              {viewAll ? 'Show Compact' : 'View All'}
            </Button>
          </div>
        </div>

        {/* Sub-Filter Pill Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as HistoryTab)}>
            <TabsList aria-label="Attendance table filter">
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="absent">Absent</TabsTrigger>
              <TabsTrigger value="leave">Request Leave</TabsTrigger>
            </TabsList>
          </Tabs>

          {globalSearch && (
            <span className="text-[12px] text-[#64748B]">
              Filtering by &ldquo;{globalSearch}&rdquo;
            </span>
          )}
        </div>

        {/* Responsive Mobile Card List + Desktop Table Content */}
        {activeTab !== 'leave' ? (
          <>
            {/* Mobile (< md) Card List */}
            <div className="mt-4 flex flex-col gap-3 md:hidden">
              {filteredStudents.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#64748B]">
                  No attendance records match the current filter.
                </p>
              ) : (
                filteredStudents.map((st) => (
                  <div
                    key={st.id}
                    onClick={() => setSelectedStudentId(st.id)}
                    className="flex flex-col gap-2.5 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5 transition-colors active:bg-[#EFF6FF]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PortraitAvatar seed={st.portraitSeed} name={st.name} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[14px] font-semibold text-[#0F172A]">
                              {st.name}
                            </span>
                            <PresencePill presence={st.presence} />
                          </div>
                          <p className="text-[12px] text-[#64748B]">
                            {st.classGroup} · {st.studentCode}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Simulate QR scan for ${st.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          simulateQrScan({
                            studentCode: st.studentCode,
                            stationId: firstOnlineStation.id,
                          });
                        }}
                        className="h-8 w-8 shrink-0 text-[#2D73DB]"
                      >
                        <ScanLine className="size-4" />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E6EAF0] pt-2.5">
                      <div className="text-[12px] text-[#475569] tabular-nums">
                        <span className="font-medium text-[#0F172A]">{st.checkInTime}</span>
                        {' – '}
                        <span className="font-medium text-[#0F172A]">{st.checkOutTime}</span>
                      </div>
                      <AttendanceStatusPill status={st.status} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop (md+) Table */}
            <div className="mt-4 hidden md:block">
              <Table className="min-w-[780px]">
                <TableHeader>
                  <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                    <TableHead>Name</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Check-in Time</TableHead>
                    <TableHead>Check-out Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">
                      <span className="sr-only">Actions</span>
                      <MoreVertical className="ml-auto h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={7} className="py-10 text-center text-[13px] text-[#64748B]">
                        No attendance records match the current filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredStudents.map((st) => (
                      <TableRow
                        key={st.id}
                        onClick={() => setSelectedStudentId(st.id)}
                        className="group cursor-pointer"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <PortraitAvatar
                              seed={st.portraitSeed}
                              name={st.name}
                              size="md"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[13px] font-semibold text-[#0F172A]">
                                  {st.name}
                                </span>
                                <PresencePill presence={st.presence} />
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                                {st.studentCode}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="text-[13px] font-medium text-[#0F172A]">
                            {st.classGroup}
                          </div>
                        </TableCell>

                        <TableCell className="text-[13px] font-medium text-[#0F172A] tabular-nums">
                          {st.checkInTime}
                        </TableCell>

                        <TableCell className="text-[13px] font-medium text-[#0F172A] tabular-nums">
                          {st.checkOutTime}
                        </TableCell>

                        <TableCell>
                          <AttendanceStatusPill status={st.status} />
                        </TableCell>

                        <TableCell className="text-[13px] text-[#475569]">
                          {st.notes}
                        </TableCell>

                        <TableCell
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for ${st.name}`}
                                className="h-8 w-8 text-[#475569] hover:bg-[#E6EAF0] hover:text-[#0F172A]"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" sideOffset={4} className="w-48">
                              <DropdownMenuItem
                                onSelect={() =>
                                  simulateQrScan({
                                    studentCode: st.studentCode,
                                    stationId: firstOnlineStation.id,
                                  })
                                }
                                className="gap-2 text-[12px] font-medium text-[#0F172A] focus:bg-[#EFF6FF] focus:text-[#2D73DB]"
                              >
                                <ScanLine className="h-3.5 w-3.5 text-[#2D73DB]" />
                                Simulate QR Scan
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setSelectedStudentId(st.id)}
                                className="gap-2 text-[12px] font-medium text-[#0F172A]"
                              >
                                <UserCheck className="h-3.5 w-3.5 text-[#475569]" />
                                Inspect Student Profile
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        ) : (
          <>
            {/* Mobile (< md) Leave Cards */}
            <div className="mt-4 flex flex-col gap-3 md:hidden">
              {filteredLeaves.map((lv) => (
                <div
                  key={lv.id}
                  className="flex flex-col gap-2.5 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <PortraitAvatar seed={lv.portraitSeed} name={lv.studentName} size="md" />
                      <div>
                        <p className="text-[14px] font-semibold text-[#0F172A]">{lv.studentName}</p>
                        <p className="text-[12px] text-[#64748B] tabular-nums">
                          {lv.leaveType} · {lv.dateRange}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        lv.approvalStatus === 'Approved'
                          ? 'success'
                          : lv.approvalStatus === 'Declined'
                          ? 'destructive'
                          : 'warning'
                      }
                    >
                      {lv.approvalStatus}
                    </Badge>
                  </div>
                  <p className="text-[12px] text-[#475569]">{lv.reason}</p>
                  {lv.approvalStatus === 'Pending' && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                        className="h-7 bg-[#ECFDF5] px-3 text-[12px] text-[#0D8A5A] hover:bg-[#0D8A5A] hover:text-white"
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                        className="h-7 bg-[#FEF2F2] px-3 text-[12px] text-[#D13B38] hover:bg-[#D13B38] hover:text-white"
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop (md+) Leave Table */}
            <div className="mt-4 hidden md:block">
              <Table className="min-w-[760px]">
                <TableHeader>
                  <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                    <TableHead>Student</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Date Range</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead className="text-right">Review</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeaves.map((lv) => (
                    <TableRow key={lv.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <PortraitAvatar
                            seed={lv.portraitSeed}
                            name={lv.studentName}
                            size="md"
                          />
                          <div>
                            <div className="text-[13px] font-semibold text-[#0F172A]">
                              {lv.studentName}
                            </div>
                            <div className="text-[11px] text-[#64748B] tabular-nums">
                              {lv.studentCode} · {lv.classGroup}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px] font-medium text-[#0F172A]">
                        {lv.leaveType}
                        <span className="block text-[11px] text-[#64748B]">
                          {lv.days} {lv.days === 1 ? 'day' : 'days'}
                        </span>
                      </TableCell>
                      <TableCell className="text-[13px] font-medium text-[#0F172A] tabular-nums">
                        {lv.dateRange}
                      </TableCell>
                      <TableCell className="max-w-xs text-[12px] text-[#475569]">
                        {lv.reason}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            lv.approvalStatus === 'Approved'
                              ? 'success'
                              : lv.approvalStatus === 'Declined'
                              ? 'destructive'
                              : 'warning'
                          }
                        >
                          {lv.approvalStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {lv.approvalStatus === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                              aria-label={`Approve ${lv.studentName}`}
                              className="h-8 w-8 bg-[#ECFDF5] text-[#0D8A5A] hover:bg-[#0D8A5A] hover:text-white"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                              aria-label={`Decline ${lv.studentName}`}
                              className="h-8 w-8 bg-[#FEF2F2] text-[#D13B38] hover:bg-[#D13B38] hover:text-white"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[12px] text-[#64748B]">Reviewed</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
