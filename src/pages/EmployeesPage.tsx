import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  KeyRound,
  MoreVertical,
  Plus,
  ScanLine,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { PresencePill, StudentStatusPill } from '@/components/ui/StatusPills';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { computeCampusSnapshot } from '@/lib/attendanceMetrics';
import { ClassGroup, StudentStatus } from '@/types/attendance';

const CLASS_GROUPS: Array<'All' | ClassGroup> = [
  'All',
  'Grade 10 · Science',
  'Grade 11 · Science',
  'Grade 11 · Arts',
  'Grade 12 · Science',
  'Grade 12 · Social',
];

export const EmployeesPage: React.FC = () => {
  const {
    students,
    stations,
    leaveRequests,
    events,
    globalSearch,
    setAddStudentModalOpen,
    setSelectedStudentId,
    updateStudent,
    simulateQrScan,
  } = useAttendance();

  const [groupFilter, setGroupFilter] = useState<'All' | ClassGroup>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StudentStatus>('All');
  const [studentQuery, setStudentQuery] = useState('');

  const firstOnlineStation = stations.find((s) => s.status === 'Online') ?? stations[0];

  const filtered = useMemo(() => {
    const q = (studentQuery || globalSearch).trim().toLowerCase();
    return students.filter((st) => {
      if (groupFilter !== 'All' && st.classGroup !== groupFilter) return false;
      if (statusFilter !== 'All' && st.accountStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.studentCode.toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q) ||
        st.classGroup.toLowerCase().includes(q)
      );
    });
  }, [students, groupFilter, statusFilter, studentQuery, globalSearch]);

  const snapshot = useMemo(
    () => computeCampusSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const activeStudents = snapshot.activeStudents;
  const suspendedStudents = snapshot.suspendedStudents;
  const checkedInToday = snapshot.checkedInCount;
  const checkedInPct = snapshot.onCampusPct;
  const activePct = students.length ? Math.round((activeStudents / students.length) * 100) : 0;
  const suspendedPct = students.length ? Math.round((suspendedStudents / students.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Top Student Asymmetric Bento Row (5 + 4 + 3) matching Attendance height */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Card 1 (5 cols): Enrolled Students + Campus Split + Today Check-In Progress */}
        <Card className="flex flex-col justify-between lg:col-span-5 lg:min-h-[272px]">
          <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
            <CardIconHeader
              icon={<Users className="h-4 w-4" />}
              title="Enrolled Students"
              subtitle="Active campus roster"
            />
            <Badge variant="default">{checkedInPct}% on campus</Badge>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[38px] leading-none font-normal tracking-[-0.03em] text-[#0F172A] tabular-nums">
                  {students.length}
                </p>
                <p className="mt-1.5 text-[11px] text-[#64748B]">Total enrolled roster</p>
              </div>

              <div className="flex items-center -space-x-2">
                {students.slice(0, 5).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStudentId(st.id)}
                    title={st.name}
                    className="rounded-full ring-2 ring-white transition-transform hover:z-10 hover:scale-105"
                  >
                    <PortraitAvatar seed={st.portraitSeed} name={st.name} size="sm" />
                  </button>
                ))}
                {students.length > 5 && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F4F6FA] text-[11px] font-semibold text-[#475569] ring-2 ring-white tabular-nums">
                    +{students.length - 5}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] px-4 py-2.5">
              <div>
                <p className="text-[11px] text-[#64748B]">Checked In</p>
                <p className="text-[15px] font-semibold text-[#0F172A] tabular-nums">
                  {checkedInToday}
                </p>
              </div>
              <Separator orientation="vertical" className="h-7" />
              <div>
                <p className="text-[11px] text-[#64748B]">Checked Out</p>
                <p className="text-[15px] font-semibold text-[#0F172A] tabular-nums">
                  {snapshot.checkedOutCount}
                </p>
              </div>
              <Separator orientation="vertical" className="h-7" />
              <div>
                <p className="text-[11px] text-[#64748B]">Absent</p>
                <p className="text-[15px] font-semibold text-[#0F172A] tabular-nums">
                  {snapshot.absentCount}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span className="text-[#64748B]">Checked in today</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {checkedInToday} / {students.length}
                </span>
              </div>
              <Progress value={checkedInPct} indicatorClassName="bg-[#0D8A5A]" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2 (4 cols): Account Health Breakdown (Clickable Filters) */}
        <Card className="flex flex-col justify-between lg:col-span-4 lg:min-h-[272px]">
          <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
            <CardIconHeader
              icon={<ShieldCheck className="h-4 w-4" />}
              title="Account Health"
              subtitle="Gate scan eligibility"
            />
            <Badge variant="default">{activePct}% active</Badge>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-3">
            <div>
              <p className="text-[38px] leading-none font-normal tracking-[-0.03em] text-[#0F172A] tabular-nums">
                {activeStudents}
              </p>
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Eligible accounts · {snapshot.pendingLeavesCount} pending leave passes
              </p>
            </div>

            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'Active' ? 'All' : 'Active')}
                className="block w-full space-y-1.5 text-left transition-opacity hover:opacity-85"
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#0F172A]">Active Accounts</span>
                  <span className="font-semibold text-[#0D8A5A] tabular-nums">
                    {activeStudents} ({activePct}%)
                  </span>
                </div>
                <Progress value={activePct} indicatorClassName="bg-[#0D8A5A]" />
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'Suspended' ? 'All' : 'Suspended')}
                className="block w-full space-y-1.5 text-left transition-opacity hover:opacity-85"
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#0F172A]">Suspended</span>
                  <span className="font-semibold text-[#D13B38] tabular-nums">
                    {suspendedStudents} ({suspendedPct}%)
                  </span>
                </div>
                <Progress
                  value={Math.max(suspendedStudents > 0 ? 8 : 0, suspendedPct)}
                  indicatorClassName="bg-[#D13B38]"
                />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Card 3 (3 cols): Cobalt Quick Enroll Hero */}
        <section className="hs-insight-hero flex flex-col justify-between p-5 text-white sm:p-6 lg:col-span-3 lg:min-h-[272px]">
          <div className="relative z-10">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-white/95" />
              <h2 className="text-[15px] font-medium text-white">Student Roster</h2>
            </div>

            <div className="mt-6">
              <div className="text-[38px] leading-none font-normal tracking-[-0.03em] text-white tabular-nums">
                {activeStudents}
              </div>
              <p className="mt-2 text-[13px] font-medium text-white/95">
                Active for Main Gate QR
              </p>
            </div>

            <p className="mt-3 text-[12px] leading-[1.6] text-white/90">
              Click any student row below to update class assignment, view gate scan logs, or set mobile password.
            </p>
          </div>

          <div className="relative z-10 mt-5">
            <Button
              size="sm"
              variant="white"
              onClick={() => setAddStudentModalOpen(true)}
              className="w-full"
            >
              <Plus className="h-4 w-4" />
              Add Student
            </Button>
          </div>
        </section>
      </div>

      {/* Student Directory Table */}
      <Card className="w-full max-w-full overflow-x-hidden">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardIconHeader
              icon={<GraduationCap className="h-4 w-4" />}
              title="Student Directory"
              subtitle="Manage student rosters, class groups, and attendance status."
            />

            <Button onClick={() => setAddStudentModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Student
            </Button>
          </div>

          {/* Search Bar + Class Dropdown + Status Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <div className="relative w-full sm:w-[250px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Search student or ID..."
                  aria-label="Search student"
                  className="rounded-full bg-[#F8FAFC] pr-8 pl-9 focus-visible:bg-white"
                />
                {studentQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setStudentQuery('')}
                    aria-label="Clear student search"
                    className="absolute top-1/2 right-1.5 h-6 w-6 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>

              <div className="w-full sm:w-[200px]">
                <Select
                value={groupFilter}
                onValueChange={(v) => setGroupFilter(v as 'All' | ClassGroup)}
              >
                <SelectTrigger aria-label="Filter by class">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {CLASS_GROUPS.map((cg) => (
                      <SelectItem key={cg} value={cg}>
                        {cg === 'All' ? 'All Classes' : cg}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <ToggleGroup
              type="single"
              value={statusFilter}
              onValueChange={(v) => {
                if (v) setStatusFilter(v as 'All' | StudentStatus);
              }}
            >
              {(['All', 'Active', 'Suspended'] as const).map((status) => (
                <ToggleGroupItem key={status} value={status}>
                  {status}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </CardHeader>

        <CardContent>
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Check-In</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="py-10 text-center text-[13px] text-[#64748B]">
                    No students match your search or filter.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((st) => (
                  <TableRow
                    key={st.id}
                    onClick={() => setSelectedStudentId(st.id)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <PortraitAvatar seed={st.portraitSeed} name={st.name} size="md" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-semibold text-[#0F172A]">
                              {st.name}
                            </span>
                            <PresencePill presence={st.presence} />
                          </div>
                          <p className="text-[11px] text-[#64748B]">{st.email}</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-[13px] font-medium text-[#0F172A]">{st.classGroup}</div>
                    </TableCell>

                    <TableCell>
                      <StudentStatusPill status={st.accountStatus} />
                    </TableCell>

                    <TableCell className="text-[12px] text-[#475569] tabular-nums">
                      {st.lastScanTime}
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
                            onSelect={() => setSelectedStudentId(st.id, 'account')}
                            className="gap-2 text-[12px] font-medium text-[#0F172A] focus:bg-[#EFF6FF] focus:text-[#2D73DB]"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#2D73DB]" />
                            Account &amp; Set Password
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() =>
                              simulateQrScan({
                                studentCode: st.studentCode,
                                stationId: firstOnlineStation.id,
                              })
                            }
                            className="gap-2 text-[12px] font-medium text-[#0F172A]"
                          >
                            <ScanLine className="h-3.5 w-3.5 text-[#475569]" />
                            Simulate Gate Scan
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() =>
                              updateStudent(st.id, {
                                accountStatus:
                                  st.accountStatus === 'Suspended' ? 'Active' : 'Suspended',
                              })
                            }
                            className="gap-2 text-[12px] font-medium text-[#0F172A]"
                          >
                            {st.accountStatus === 'Suspended' ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0D8A5A]" />
                                Activate Account
                              </>
                            ) : (
                              <>
                                <ShieldBan className="h-3.5 w-3.5 text-[#D13B38]" />
                                Suspend Account
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
