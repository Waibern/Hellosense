import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  GraduationCap,
  KeyRound,
  MoreVertical,
  Pencil,
  PhoneCall,
  Plus,
  Search,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatStudentStatusLabel } from '@/lib/i18n';
import { CohortPresenceCard } from '@/components/students/CohortPresenceCard';
import { RosterSpotlightCard } from '@/components/students/RosterSpotlightCard';
import { RosterStatusCard } from '@/components/students/RosterStatusCard';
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
import { ClassGroup, SchoolClass, Student, StudentStatus } from '@/types/attendance';

const PAGE_SIZE = 20;

interface StudentDirectoryRowProps {
  student: Student;
  classes: SchoolClass[];
  isChecked: boolean;
  isEditingClass: boolean;
  onToggleSelect: (studentId: string) => void;
  onStartEditClass: (studentId: string) => void;
  onStopEditClass: () => void;
  onInspectStudent: (studentId: string, tab?: 'overview' | 'account') => void;
  onUpdateStudent: (
    studentId: string,
    updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
  ) => void;
  onNotifyGuardian: (studentId: string) => void;
  onRequestDelete: (student: Student) => void;
}

const StudentDirectoryRow: React.FC<StudentDirectoryRowProps> = React.memo(
  ({
    student: st,
    classes,
    isChecked,
    isEditingClass,
    onToggleSelect,
    onStartEditClass,
    onStopEditClass,
    onInspectStudent,
    onUpdateStudent,
    onNotifyGuardian,
    onRequestDelete,
  }) => {
    const { tr } = useLanguage();
    return (
      <TableRow
        onClick={() => onInspectStudent(st.id)}
        className={isChecked ? 'cursor-pointer bg-[#EFF6FF]/50' : 'cursor-pointer'}
      >
        <TableCell className="w-9 pr-1" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={isChecked}
            onCheckedChange={() => onToggleSelect(st.id)}
            aria-label={tr(`Select ${st.name}`, `Pilih ${st.name}`)}
          />
        </TableCell>

        <TableCell>
          <div className="flex items-center gap-3">
            <PortraitAvatar seed={st.portraitSeed} gender={st.gender} name={st.name} size="md" />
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
          {isEditingClass ? (
            <Select
              defaultOpen
              value={st.classGroup}
              onOpenChange={(open) => {
                if (!open) onStopEditClass();
              }}
              onValueChange={(nextClass) => {
                onStopEditClass();
                if (nextClass !== st.classGroup) {
                  onUpdateStudent(st.id, {
                    classGroup: nextClass,
                    homeroom: nextClass,
                  });
                }
              }}
            >
              <SelectTrigger
                aria-label={tr(`Change class for ${st.name}`, `Ubah kelas untuk ${st.name}`)}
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
          ) : (
            <button
              type="button"
              aria-label={tr(`Change class for ${st.name}`, `Ubah kelas untuk ${st.name}`)}
              onClick={() => onStartEditClass(st.id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  onStartEditClass(st.id);
                }
              }}
              className="apple-press inline-flex h-7 w-[172px] items-center justify-between gap-2 rounded-full border border-[#E6EAF0] bg-[#F8FAFC] px-2.5 text-[11.5px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors hover:border-primary/45 hover:bg-white focus:outline-none"
            >
              <span className="truncate">{st.classGroup}</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          )}
        </TableCell>

        <TableCell>
          <StudentStatusPill status={st.accountStatus} />
        </TableCell>

        <TableCell className="text-[12px] font-normal whitespace-nowrap text-[#475569] tabular-nums">
          {st.lastScanTime}
        </TableCell>

        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={tr(`Actions for ${st.name}`, `Aksi untuk ${st.name}`)}
                className="h-8 w-8 text-[#475569] hover:bg-[#E6EAF0] hover:text-[#0F172A]"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4} className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuItem
                  onSelect={() => onInspectStudent(st.id, 'account')}
                  className="text-primary focus:bg-accent focus:text-accent-foreground"
                >
                  <Pencil />
                  {tr('Edit Profile & Class', 'Ubah Profil & Kelas')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onInspectStudent(st.id, 'account')}>
                  <KeyRound />
                  {tr('Set Mobile Password', 'Atur Kata Sandi Mobile')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onNotifyGuardian(st.id)}>
                  <PhoneCall className="text-[#0F8F76]" />
                  {tr('Notify Guardian', 'Hubungi Wali')}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  onSelect={() =>
                    onUpdateStudent(st.id, {
                      accountStatus: st.accountStatus === 'Suspended' ? 'Active' : 'Suspended',
                    })
                  }
                >
                  {st.accountStatus === 'Suspended' ? (
                    <>
                      <ShieldCheck className="text-[#0D8A5A]" />
                      {tr('Activate Account', 'Aktifkan Akun')}
                    </>
                  ) : (
                    <>
                      <ShieldBan className="text-[#F59E0B]" />
                      {tr('Suspend Account', 'Tangguhkan Akun')}
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => onRequestDelete(st)}
                  className="text-destructive focus:bg-[#FEF2F2] focus:text-destructive"
                >
                  <Trash2 />
                  {tr('Remove Student', 'Hapus Siswa')}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>
    );
  }
);
StudentDirectoryRow.displayName = 'StudentDirectoryRow';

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
  } = useAttendance();
  const { language, tr } = useLanguage();

  const [groupFilter, setGroupFilter] = useState<'All' | ClassGroup>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StudentStatus>('All');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<Student | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [editingClassStudentId, setEditingClassStudentId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [showAllRows, setShowAllRows] = useState(false);

  useEffect(() => {
    if (groupFilter !== 'All' && !classes.some((c) => c.name === groupFilter)) {
      setGroupFilter('All');
    }
  }, [classes, groupFilter]);

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.length === 0) return prev;
      const idSet = new Set(students.map((s) => s.id));
      const next = prev.filter((id) => idSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [students]);

  useEffect(() => {
    setPage(1);
  }, [groupFilter, statusFilter, studentQuery, globalSearch]);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleStudents = useMemo(() => {
    if (showAllRows) return filtered;
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, showAllRows, safePage]);

  const snapshot = useMemo(
    () => computeSchoolSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const selectedIdsSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((st) => selectedIdsSet.has(st.id));
  const someFilteredSelected =
    !allFilteredSelected && filtered.some((st) => selectedIdsSet.has(st.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filtered.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filtered.map((s) => s.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectRow = useCallback((studentId: string) => {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }, []);

  const handleStartEditClass = useCallback((studentId: string) => {
    setEditingClassStudentId(studentId);
  }, []);

  const handleStopEditClass = useCallback(() => {
    setEditingClassStudentId(null);
  }, []);

  const handleInspectStudent = useCallback(
    (studentId: string, tab?: 'overview' | 'account') => {
      setSelectedStudentId(studentId, tab);
    },
    [setSelectedStudentId]
  );

  const handleUpdateStudent = useCallback(
    (
      studentId: string,
      updates: Partial<Pick<Student, 'classGroup' | 'homeroom' | 'accountStatus'>>
    ) => {
      updateStudent(studentId, updates);
    },
    [updateStudent]
  );

  const handleNotifyGuardian = useCallback(
    (studentId: string) => {
      notifyGuardian(studentId);
    },
    [notifyGuardian]
  );

  const handleRequestDelete = useCallback((student: Student) => {
    setConfirmDeleteStudent(student);
  }, []);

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
    a.download = `hellosense-student-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      tr(
        `Exported ${filtered.length} student records to CSV`,
        `Berhasil mengekspor ${filtered.length} data siswa ke CSV`
      )
    );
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
          <RosterStatusCard students={students} leaveRequests={leaveRequests} />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <RosterSpotlightCard
            students={students}
            onRestoreStudent={(id) =>
              updateStudent(id, { accountStatus: 'Active' })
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
              title={tr('Student Directory', 'Direktori Siswa')}
              subtitle={tr(
                'Manage students, modify or delete classes, and run bulk roster updates.',
                'Kelola siswa, ubah atau hapus kelas, dan lakukan pembaruan massal.'
              )}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setManageClassesModalOpen(true)}
              >
                <BookOpen className="h-4 w-4 text-[#2D73DB]" />
                {tr('Manage Classes', 'Kelola Kelas')} ({classes.length})
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline">
                    <Upload data-icon="inline-start" />
                    {tr('CSV Roster', 'Daftar CSV')}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => setImportStudentsModalOpen(true)}>
                      <Upload className="text-primary" />
                      {tr('Batch Import (CSV)', 'Impor Massal (CSV)')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={exportRosterCsv}>
                      <Download className="text-[#0D8A5A]" />
                      {tr('Export Filtered CSV', 'Ekspor CSV Terfilter')}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button onClick={() => setAddStudentModalOpen(true)}>
                <Plus data-icon="inline-start" />
                {tr('Add Student', 'Tambah Siswa')}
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
                  placeholder={tr('Search student, ID, or guardian...', 'Cari siswa, NIS, atau wali...')}
                  aria-label={tr('Search student', 'Cari siswa')}
                  className="rounded-full bg-[#F8FAFC] pr-8 pl-9 focus-visible:bg-white"
                />
                {studentQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setStudentQuery('')}
                    aria-label={tr('Clear student search', 'Hapus pencarian siswa')}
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
                  <SelectTrigger aria-label={tr('Filter by class', 'Filter berdasarkan kelas')}>
                    <SelectValue placeholder={tr('All Classes', 'Semua Kelas')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="All">{tr('All Classes', 'Semua Kelas')}</SelectItem>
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
                  {status === 'All'
                    ? tr('All', 'Semua')
                    : formatStudentStatusLabel(language, status)}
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
                    {selectedIds.length} {tr('selected', 'dipilih')}
                  </Badge>
                  <AlertTitle>{tr('Bulk roster actions', 'Aksi massal siswa')}</AlertTitle>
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
                    <SelectValue placeholder={tr('Move to class...', 'Pindah ke kelas...')} />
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
                  {tr('Mark Present', 'Tandai Hadir')}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="h-8 border-[#FECACA] bg-white text-[11.5px] text-[#D13B38] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="size-3.5" />
                  {tr('Delete', 'Hapus')}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                  className="h-8 px-2 text-[11.5px] text-muted-foreground"
                >
                  {tr('Clear', 'Bersihkan')}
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
                    aria-label={tr('Select all visible students', 'Pilih semua siswa yang tampil')}
                  />
                </TableHead>
                <TableHead>{tr('Student', 'Siswa')}</TableHead>
                <TableHead>{tr('Class', 'Kelas')}</TableHead>
                <TableHead>{tr('Status', 'Status')}</TableHead>
                <TableHead>{tr('Last Check-In', 'Check-In Terakhir')}</TableHead>
                <TableHead className="text-right">{tr('Actions', 'Aksi')}</TableHead>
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
                        <EmptyTitle>
                          {tr('No students match your filters', 'Tidak ada siswa yang sesuai filter')}
                        </EmptyTitle>
                        <EmptyDescription>
                          {tr(
                            'Adjust your class, status, or search filter, or add a new student.',
                            'Sesuaikan filter kelas, status, atau pencarian, atau tambahkan siswa baru.'
                          )}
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
                          {tr('Clear Filters', 'Reset Filter')}
                        </Button>
                        <Button type="button" size="sm" onClick={() => setAddStudentModalOpen(true)}>
                          <Plus data-icon="inline-start" />
                          {tr('Add Student', 'Tambah Siswa')}
                        </Button>
                      </EmptyContent>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                visibleStudents.map((st) => (
                  <StudentDirectoryRow
                    key={st.id}
                    student={st}
                    classes={classes}
                    isChecked={selectedIdsSet.has(st.id)}
                    isEditingClass={editingClassStudentId === st.id}
                    onToggleSelect={toggleSelectRow}
                    onStartEditClass={handleStartEditClass}
                    onStopEditClass={handleStopEditClass}
                    onInspectStudent={handleInspectStudent}
                    onUpdateStudent={handleUpdateStudent}
                    onNotifyGuardian={handleNotifyGuardian}
                    onRequestDelete={handleRequestDelete}
                  />
                ))
              )}
            </TableBody>
          </Table>

          {filtered.length > PAGE_SIZE && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3.5 text-[12px] text-[#64748B]">
              <span className="tabular-nums">
                {showAllRows
                  ? tr(
                      `Showing all ${filtered.length} students`,
                      `Menampilkan semua ${filtered.length} siswa`
                    )
                  : tr(
                      `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                        safePage * PAGE_SIZE,
                        filtered.length
                      )} of ${filtered.length} students`,
                      `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                        safePage * PAGE_SIZE,
                        filtered.length
                      )} dari ${filtered.length} siswa`
                    )}
              </span>

              <div className="flex items-center gap-1.5">
                {!showAllRows && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-7 px-2.5 text-[11.5px]"
                    >
                      <ChevronLeft className="size-3.5" />
                      {tr('Prev', 'Sebelumnya')}
                    </Button>
                    <span className="px-2 text-[11.5px] font-medium text-[#0F172A] tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="h-7 px-2.5 text-[11.5px]"
                    >
                      {tr('Next', 'Berikutnya')}
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="h-7 px-2.5 text-[11.5px] text-[#2D73DB] hover:text-[#1D4ED8]"
                >
                  {showAllRows
                    ? tr(`Show ${PAGE_SIZE} / page`, `Tampilkan ${PAGE_SIZE} / hal`)
                    : tr('Show all', 'Tampilkan semua')}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Single Student Delete Confirmation Dialog */}
      <DialogShell
        open={!!confirmDeleteStudent}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteStudent(null);
        }}
        title={tr('Remove Student from Roster', 'Hapus Siswa dari Daftar')}
        description={tr(
          'This permanently deletes the student and their pending leave passes from the active roster.',
          'Tindakan ini menghapus siswa dan izin tertunda mereka secara permanen dari daftar aktif.'
        )}
        maxWidthClass="max-w-md"
      >
        {confirmDeleteStudent && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] p-3">
              <PortraitAvatar
                seed={confirmDeleteStudent.portraitSeed}
                gender={confirmDeleteStudent.gender}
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
                {tr('Cancel', 'Batal')}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  deleteStudent(confirmDeleteStudent.id);
                  setConfirmDeleteStudent(null);
                }}
                className="bg-[#D13B38] text-white hover:bg-[#B91C1C]"
              >
                {tr('Remove Student', 'Hapus Siswa')}
              </Button>
            </div>
          </div>
        )}
      </DialogShell>

      {/* Bulk Delete Confirmation Dialog */}
      <DialogShell
        open={confirmBulkDelete}
        onOpenChange={setConfirmBulkDelete}
        title={tr(
          `Remove ${selectedIds.length} Selected Students?`,
          `Hapus ${selectedIds.length} Siswa Terpilih?`
        )}
        description={tr(
          'Selected students will be removed from the class directory and attendance roster.',
          'Siswa yang dipilih akan dihapus dari direktori kelas dan daftar absensi.'
        )}
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmBulkDelete(false)}
          >
            {tr('Cancel', 'Batal')}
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
            {tr(`Remove ${selectedIds.length} Students`, `Hapus ${selectedIds.length} Siswa`)}
          </Button>
        </div>
      </DialogShell>
    </div>
  );
};
