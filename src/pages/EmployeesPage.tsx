import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  KeyRound,
  MoreVertical,
  Pencil,
  PhoneCall,
  Plus,
  ScanLine,
  Search,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { CohortPresenceCard } from '@/components/students/CohortPresenceCard';
import { GateEligibilityCard } from '@/components/students/GateEligibilityCard';
import { RosterSpotlightCard } from '@/components/students/RosterSpotlightCard';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { PresencePill, StudentStatusPill } from '@/components/ui/StatusPills';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { ClassGroup, Student, StudentStatus } from '@/types/attendance';

export const EmployeesPage: React.FC = () => {
  const {
    students,
    classes,
    stations,
    leaveRequests,
    events,
    globalSearch,
    setAddStudentModalOpen,
    setManageClassesModalOpen,
    setImportStudentsModalOpen,
    setSelectedStudentId,
    updateStudent,
    deleteStudent,
    bulkDeleteStudents,
    bulkUpdateStudents,
    bulkMarkAttendance,
    notifyGuardian,
    simulateQrScan,
  } = useAttendance();

  const [groupFilter, setGroupFilter] = useState<'All' | ClassGroup>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StudentStatus>('All');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<Student | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    if (groupFilter !== 'All' && !classes.some((c) => c.name === groupFilter)) {
      setGroupFilter('All');
    }
  }, [classes, groupFilter]);

  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => students.some((s) => s.id === id)));
  }, [students]);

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
        st.classGroup.toLowerCase().includes(q) ||
        (st.guardianName ?? '').toLowerCase().includes(q)
      );
    });
  }, [students, groupFilter, statusFilter, studentQuery, globalSearch]);

  const snapshot = useMemo(
    () => computeSchoolSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((st) => selectedIds.includes(st.id));
  const someFilteredSelected =
    !allFilteredSelected && filtered.some((st) => selectedIds.includes(st.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((s) => s.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectRow = (studentId: string) => {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const exportRosterCsv = () => {
    const header = [
      'Student ID',
      'Name',
      'Class',
      'Email',
      'Account Status',
      'Presence',
      'Attendance Status',
      'Last Check-In',
      'Guardian',
      'Guardian Phone',
    ];
    const rows = filtered.map((st) =>
      [
        st.studentCode,
        `"${st.name}"`,
        `"${st.classGroup}"`,
        st.email,
        st.accountStatus,
        st.presence,
        st.status,
        `"${st.lastScanTime}"`,
        `"${st.guardianName ?? ''}"`,
        `"${st.guardianPhone ?? ''}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hiresense-student-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} student records to CSV`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top 3-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <CohortPresenceCard
            students={students}
            classes={classes}
            checkedInCount={snapshot.checkedInCount}
            atSchoolPct={snapshot.atSchoolPct}
            onTimeRatePct={snapshot.onTimeRatePct}
            activeGroupFilter={groupFilter}
            onSelectGroup={setGroupFilter}
            onSelectStudent={(id) => setSelectedStudentId(id)}
            onManageClasses={() => setManageClassesModalOpen(true)}
          />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <GateEligibilityCard
            totalStudents={students.length}
            activeStudents={snapshot.activeStudents}
            suspendedStudents={snapshot.suspendedStudents}
            pendingLeavesCount={snapshot.pendingLeavesCount}
            activeStatusFilter={statusFilter}
            onToggleStatusFilter={setStatusFilter}
          />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <RosterSpotlightCard
            students={students}
            onRestoreStudent={(id) =>
              updateStudent(id, { accountStatus: 'Active' })
            }
            onQuickCheckIn={(studentCode) =>
              simulateQrScan({
                studentCode,
                stationId: firstOnlineStation.id,
              })
            }
            onInspectStudent={(id) => setSelectedStudentId(id)}
            onAddStudent={() => setAddStudentModalOpen(true)}
          />
        </div>
      </div>

      {/* Student Directory Table */}
      <Card className="w-full max-w-full overflow-x-hidden">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardIconHeader
              icon={<GraduationCap className="h-4 w-4" />}
              title="Student Directory"
              subtitle="Manage students, modify or delete classes, and run bulk roster updates."
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setManageClassesModalOpen(true)}
              >
                <BookOpen className="h-4 w-4 text-[#2D73DB]" />
                Manage Classes ({classes.length})
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline">
                    <Upload data-icon="inline-start" />
                    CSV Roster
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => setImportStudentsModalOpen(true)}>
                      <Upload className="text-primary" />
                      Batch Import (CSV)
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={exportRosterCsv}>
                      <Download className="text-[#0D8A5A]" />
                      Export Filtered CSV
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button onClick={() => setAddStudentModalOpen(true)}>
                <Plus data-icon="inline-start" />
                Add Student
              </Button>
            </div>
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
                  placeholder="Search student, ID, or guardian..."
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

              <div className="w-full sm:w-[210px]">
                <Select
                  value={groupFilter}
                  onValueChange={(v) => setGroupFilter(v as 'All' | ClassGroup)}
                >
                  <SelectTrigger aria-label="Filter by class">
                    <SelectValue placeholder="All Classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="All">All Classes</SelectItem>
                      {classes.map((cg) => (
                        <SelectItem key={cg.id} value={cg.name}>
                          {cg.name}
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

          {/* Bulk Action Bar when rows are selected */}
          {selectedIds.length > 0 && (
            <Alert variant="info" className="mt-3 items-center">
              <div className="flex flex-1 flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Badge variant="cobalt" className="tabular-nums">
                    {selectedIds.length} selected
                  </Badge>
                  <AlertTitle>Bulk roster actions</AlertTitle>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                <Select
                  onValueChange={(targetClass) => {
                    bulkUpdateStudents(selectedIds, {
                      classGroup: targetClass,
                      homeroom: targetClass,
                    });
                    setSelectedIds([]);
                  }}
                >
                  <SelectTrigger className="h-8 w-[165px] bg-white text-[11.5px]">
                    <SelectValue placeholder="Move to class..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {classes.map((c) => (
                        <SelectItem key={c.id} value={c.name}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    bulkMarkAttendance(selectedIds, 'Punctual');
                    setSelectedIds([]);
                  }}
                  className="h-8 bg-white text-[11.5px] text-[#0D8A5A]"
                >
                  <CheckCircle2 className="size-3.5" />
                  Mark Present
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="h-8 border-[#FECACA] bg-white text-[11.5px] text-[#D13B38] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                  className="h-8 px-2 text-[11.5px] text-muted-foreground"
                >
                  Clear
                </Button>
              </div>
              </div>
            </Alert>
          )}
        </CardHeader>

        <CardContent>
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                <TableHead className="w-9 pr-1">
                  <Checkbox
                    checked={allFilteredSelected}
                    indeterminate={someFilteredSelected}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Select all visible students"
                  />
                </TableHead>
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
                  <TableCell colSpan={6} className="py-6">
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia>
                          <GraduationCap />
                        </EmptyMedia>
                        <EmptyTitle>No students match your filters</EmptyTitle>
                        <EmptyDescription>
                          Adjust your class, status, or search filter, or add a new student.
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setGroupFilter('All');
                            setStatusFilter('All');
                            setStudentQuery('');
                          }}
                        >
                          Clear Filters
                        </Button>
                        <Button type="button" size="sm" onClick={() => setAddStudentModalOpen(true)}>
                          <Plus data-icon="inline-start" />
                          Add Student
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((st) => {
                  const isChecked = selectedIds.includes(st.id);
                  return (
                    <TableRow
                      key={st.id}
                      onClick={() => setSelectedStudentId(st.id)}
                      className={isChecked ? 'cursor-pointer bg-[#EFF6FF]/50' : 'cursor-pointer'}
                    >
                      <TableCell
                        className="w-9 pr-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => toggleSelectRow(st.id)}
                          aria-label={`Select ${st.name}`}
                        />
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-3">
                          <PortraitAvatar seed={st.portraitSeed} name={st.name} size="md" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12.5px] font-medium whitespace-nowrap text-[#0F172A]">
                                {st.name}
                              </span>
                              <PresencePill presence={st.presence} />
                            </div>
                            <p className="text-[10.5px] font-normal text-[#94A3B8]">
                              {st.studentCode} · {st.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={st.classGroup}
                          onValueChange={(nextClass) =>
                            updateStudent(st.id, {
                              classGroup: nextClass,
                              homeroom: nextClass,
                            })
                          }
                        >
                          <SelectTrigger
                            aria-label={`Change class for ${st.name}`}
                            className="h-7 w-[172px] rounded-full border-[#E6EAF0] bg-[#F8FAFC] px-2.5 text-[11.5px] font-medium text-[#0F172A] hover:bg-white"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {classes.map((c) => (
                                <SelectItem key={c.id} value={c.name}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </TableCell>

                      <TableCell>
                        <StudentStatusPill status={st.accountStatus} />
                      </TableCell>

                      <TableCell className="text-[12px] font-normal whitespace-nowrap text-[#475569] tabular-nums">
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
                          <DropdownMenuContent align="end" sideOffset={4} className="w-52">
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                onSelect={() => setSelectedStudentId(st.id, 'account')}
                                className="text-primary focus:bg-accent focus:text-accent-foreground"
                              >
                                <Pencil />
                                Edit Profile &amp; Class
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setSelectedStudentId(st.id, 'account')}
                              >
                                <KeyRound />
                                Set Mobile Password
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() =>
                                  simulateQrScan({
                                    studentCode: st.studentCode,
                                    stationId: firstOnlineStation.id,
                                  })
                                }
                              >
                                <ScanLine />
                                Simulate Gate Scan
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => notifyGuardian(st.id)}
                              >
                                <PhoneCall className="text-[#0F8F76]" />
                                Notify Guardian
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                onSelect={() =>
                                  updateStudent(st.id, {
                                    accountStatus:
                                      st.accountStatus === 'Suspended' ? 'Active' : 'Suspended',
                                  })
                                }
                              >
                                {st.accountStatus === 'Suspended' ? (
                                  <>
                                    <ShieldCheck className="text-[#0D8A5A]" />
                                    Activate Account
                                  </>
                                ) : (
                                  <>
                                    <ShieldBan className="text-[#F59E0B]" />
                                    Suspend Account
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => setConfirmDeleteStudent(st)}
                                className="text-destructive focus:bg-[#FEF2F2] focus:text-destructive"
                              >
                                <Trash2 />
                                Remove Student
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Single Student Delete Confirmation Dialog */}
      <DialogShell
        open={!!confirmDeleteStudent}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteStudent(null);
        }}
        title="Remove Student from Roster"
        description="This permanently deletes the student and their pending leave passes from the active roster."
        maxWidthClass="max-w-md"
      >
        {confirmDeleteStudent && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] p-3">
              <PortraitAvatar
                seed={confirmDeleteStudent.portraitSeed}
                name={confirmDeleteStudent.name}
                size="md"
              />
              <div>
                <p className="text-[13.5px] font-semibold text-[#0F172A]">
                  {confirmDeleteStudent.name}
                </p>
                <p className="text-[12px] text-[#64748B]">
                  {confirmDeleteStudent.classGroup} · {confirmDeleteStudent.studentCode}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDeleteStudent(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  deleteStudent(confirmDeleteStudent.id);
                  setConfirmDeleteStudent(null);
                }}
                className="bg-[#D13B38] text-white hover:bg-[#B91C1C]"
              >
                Remove Student
              </Button>
            </div>
          </div>
        )}
      </DialogShell>

      {/* Bulk Delete Confirmation Dialog */}
      <DialogShell
        open={confirmBulkDelete}
        onOpenChange={setConfirmBulkDelete}
        title={`Remove ${selectedIds.length} Selected Students?`}
        description="Selected students will be removed from the class directory and attendance roster."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmBulkDelete(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              bulkDeleteStudents(selectedIds);
              setSelectedIds([]);
              setConfirmBulkDelete(false);
            }}
            className="bg-[#D13B38] text-white hover:bg-[#B91C1C]"
          >
            Remove {selectedIds.length} Students
          </Button>
        </div>
      </DialogShell>
    </div>
  );
};
