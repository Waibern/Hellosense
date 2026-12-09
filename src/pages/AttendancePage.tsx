import React, { useEffect, useMemo, useState } from 'react';
import { format, isAfter, isSameDay, startOfDay, subDays } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import {
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  CheckCheck,
  ClipboardCheck,
  History,
  MoreVertical,
  Pencil,
  PhoneCall,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatAttendanceStatusLabel } from '@/lib/i18n';
import { fetchAttendanceForDate, fetchAttendanceRange } from '@/services/attendanceService';
import { formatSchoolClock } from '@/lib/supabaseMappers';
import { AvgCheckInChart } from '@/components/charts/AvgCheckInChart';
import { OnTimeSparkline } from '@/components/charts/OnTimeSparkline';
import { AttendanceInsightCard } from '@/components/charts/AttendanceInsightCard';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { AttendanceStatusPill, PresencePill } from '@/components/ui/StatusPills';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { computeSchoolSnapshot } from '@/lib/attendanceMetrics';
import { cn } from '@/lib/utils';
import { AttendanceStatus, ClassGroup, Student } from '@/types/attendance';

type HistoryTab = 'today' | 'present' | 'absent' | 'leave';
type DatePickerMode = 'single' | 'range';

const STATUS_FILTER_OPTIONS: Array<'All' | AttendanceStatus> = [
  'All',
  'Punctual',
  'Late Check-in',
  'Excused',
  'Sick Leave',
  'Alpha',
  'Awaiting QR',
];

const QUICK_ROLL_CALL: Array<{ status: AttendanceStatus; short: string }> = [
  { status: 'Punctual', short: 'Present' },
  { status: 'Late Check-in', short: 'Late' },
  { status: 'Excused', short: 'Izin' },
  { status: 'Sick Leave', short: 'Sick' },
  { status: 'Alpha', short: 'Alpha' },
];

export const AttendancePage: React.FC = () => {
  const {
    students,
    classes,
    stations,
    leaveRequests,
    bellSchedule,
    historyRows,
    isDemoMode,
    globalSearch,
    setAddStudentModalOpen,
    openAddLeaveModal,
    setSelectedStudentId,
    markStudentAttendance,
    bulkMarkAttendance,
    notifyGuardian,
    updateStudent,
    updateLeaveStatus,
    effectiveNow,
  } = useAttendance();
  const { language, tr } = useLanguage();

  const todayDate = useMemo(() => startOfDay(effectiveNow), [effectiveNow]);

  const [activeTab, setActiveTab] = useState<HistoryTab>('today');
  const [viewAll, setViewAll] = useState(false);
  const [rollCallMode, setRollCallMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerMode, setPickerMode] = useState<DatePickerMode>('single');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(() =>
    startOfDay(effectiveNow)
  );
  useEffect(() => {
    setSelectedDate(todayDate);
  }, [todayDate]);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const now = startOfDay(new Date());
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: now,
    };
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [classFilter, setClassFilter] = useState<'All' | ClassGroup>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [historicalStudents, setHistoricalStudents] = useState<Student[] | null>(null);

  useEffect(() => {
    if (classFilter !== 'All' && !classes.some((c) => c.name === classFilter)) {
      setClassFilter('All');
    }
  }, [classes, classFilter]);

  const snapshot = useMemo(
    () =>
      computeSchoolSnapshot(
        students,
        leaveRequests,
        stations,
        [],
        bellSchedule.alphaCutoffMin
      ),
    [students, leaveRequests, stations, bellSchedule.alphaCutoffMin]
  );

  const isViewingToday =
    pickerMode === 'single' && (!selectedDate || isSameDay(selectedDate, todayDate));

  const dateLabel = useMemo(() => {
    if (pickerMode === 'single') {
      if (!selectedDate) return 'Select date';
      return isSameDay(selectedDate, todayDate)
        ? `Today · ${format(selectedDate, 'dd MMM')}`
        : format(selectedDate, 'dd MMM yyyy');
    }
    if (!dateRange?.from) return 'Select range';
    if (!dateRange.to) return format(dateRange.from, 'dd MMM yyyy');
    return `${format(dateRange.from, 'dd MMM')} – ${format(dateRange.to, 'dd MMM')}`;
  }, [pickerMode, selectedDate, dateRange, todayDate]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      globalSearch.trim() ||
      classFilter !== 'All' ||
      statusFilter !== 'All' ||
      !isViewingToday ||
      rollCallMode
  );

  const resetHistoryFilters = () => {
    setSearchQuery('');
    setClassFilter('All');
    setStatusFilter('All');
    setPickerMode('single');
    setSelectedDate(todayDate);
  };

  useEffect(() => {
    if (isViewingToday) {
      setHistoricalStudents(null);
      return;
    }

    let cancelled = false;

    if (pickerMode === 'single') {
      const target = selectedDate ?? todayDate;
      if (isAfter(startOfDay(target), todayDate)) {
        setHistoricalStudents([]);
        return;
      }
      const dateKey = format(target, 'yyyy-MM-dd');
      if (isDemoMode) {
        const dayMap = new Map(
          historyRows
            .filter((r) => r.attendance_date === dateKey && r.student_id)
            .map((r) => [r.student_id as string, r])
        );
        setHistoricalStudents(
          students.map((st) => {
            const row = dayMap.get(st.id);
            if (!row) {
              return {
                ...st,
                presence: 'Absent' as const,
                checkInTime: '—',
                status: 'Awaiting QR' as const,
                notes: `No attendance record (${dateKey})`,
                lastScanTime: '—',
              };
            }
            const clock = formatSchoolClock(row.check_in_at);
            return {
              ...st,
              presence: row.presence === 'Check-In' ? ('Check-In' as const) : ('Absent' as const),
              checkInTime: clock,
              status: (row.status as AttendanceStatus) ?? 'Awaiting QR',
              notes: row.notes || st.notes,
              lastScanTime: clock,
            };
          })
        );
        return;
      }
      fetchAttendanceForDate(dateKey, students)
        .then((rows) => {
          if (!cancelled) setHistoricalStudents(rows);
        })
        .catch(() => {
          if (!cancelled) setHistoricalStudents([]);
        });
    } else {
      const start = startOfDay(dateRange?.from ?? todayDate);
      const end = startOfDay(dateRange?.to ?? dateRange?.from ?? todayDate);
      if (isAfter(start, todayDate)) {
        setHistoricalStudents([]);
        return;
      }
      const effectiveEnd = isAfter(end, todayDate) ? todayDate : end;
      const fromKey = format(start, 'yyyy-MM-dd');
      const toKey = format(effectiveEnd, 'yyyy-MM-dd');

      const mapRangeRows = (rows: typeof historyRows) =>
        students.map((st) => {
          const stRows = rows.filter((r) => r.student_id === st.id);
          if (stRows.length === 0) {
            return {
              ...st,
              presence: 'Absent' as const,
              checkInTime: '—',
              status: 'Awaiting QR' as const,
              notes: `No attendance records (${fromKey} – ${toKey})`,
              lastScanTime: '—',
            };
          }
          const latest = stRows[0];
          const checkIns = stRows.filter((r) => r.presence === 'Check-In').length;
          const lateCount = stRows.filter((r) => r.status === 'Late Check-in').length;
          const clock = formatSchoolClock(latest.check_in_at);
          return {
            ...st,
            presence: checkIns > 0 ? ('Check-In' as const) : ('Absent' as const),
            checkInTime: clock,
            status: (latest.status as AttendanceStatus) ?? 'Awaiting QR',
            notes: `${checkIns} check-in(s), ${lateCount} late (${fromKey} – ${toKey})`,
            lastScanTime: clock,
          };
        });

      if (isDemoMode) {
        const filtered = historyRows.filter(
          (r) => r.attendance_date >= fromKey && r.attendance_date <= toKey
        );
        setHistoricalStudents(mapRangeRows(filtered));
        return;
      }

      fetchAttendanceRange(fromKey, toKey)
        .then((rows) => {
          if (cancelled) return;
          setHistoricalStudents(mapRangeRows(rows));
        })
        .catch(() => {
          if (!cancelled) setHistoricalStudents([]);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [isViewingToday, pickerMode, selectedDate, dateRange, todayDate, students, isDemoMode, historyRows]);

  const scopedDateStudents = useMemo(() => {
    if (isViewingToday) return students;
    return historicalStudents ?? students;
  }, [isViewingToday, historicalStudents, students]);

  const filteredStudents = useMemo(() => {
    const q = (searchQuery || globalSearch).trim().toLowerCase();

    const base =
      activeTab === 'present'
        ? scopedDateStudents.filter((s) => s.presence === 'Check-In')
        : activeTab === 'absent'
        ? scopedDateStudents.filter((s) => s.presence === 'Absent')
        : scopedDateStudents;

    const classScoped =
      classFilter === 'All' ? base : base.filter((s) => s.classGroup === classFilter);

    const statusScoped =
      statusFilter === 'All' ? classScoped : classScoped.filter((s) => s.status === statusFilter);

    const searched = q
      ? statusScoped.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q) ||
            s.homeroom.toLowerCase().includes(q) ||
            s.classGroup.toLowerCase().includes(q) ||
            s.status.toLowerCase().includes(q) ||
            s.notes.toLowerCase().includes(q)
        )
      : statusScoped;

    const prioritized = [...searched].sort((a, b) => {
      const aPresent = a.presence === 'Check-In' ? 0 : 1;
      const bPresent = b.presence === 'Check-In' ? 0 : 1;
      return aPresent - bPresent;
    });

    if (activeTab === 'today' && !viewAll && !hasActiveFilters) {
      return prioritized.slice(0, 4);
    }
    return prioritized;
  }, [
    scopedDateStudents,
    activeTab,
    classFilter,
    statusFilter,
    searchQuery,
    globalSearch,
    viewAll,
    hasActiveFilters,
  ]);

  const absentInFiltered = useMemo(
    () => filteredStudents.filter((s) => s.presence === 'Absent'),
    [filteredStudents]
  );

  const filteredLeaves = useMemo(() => {
    const q = (searchQuery || globalSearch).trim().toLowerCase();
    const classScoped =
      classFilter === 'All'
        ? leaveRequests
        : leaveRequests.filter((lv) => lv.classGroup === classFilter);
    if (!q) return classScoped;
    return classScoped.filter(
      (lv) =>
        lv.studentName.toLowerCase().includes(q) ||
        lv.studentCode.toLowerCase().includes(q) ||
        lv.classGroup.toLowerCase().includes(q) ||
        lv.leaveType.toLowerCase().includes(q) ||
        lv.reason.toLowerCase().includes(q)
    );
  }, [leaveRequests, classFilter, searchQuery, globalSearch]);

  return (
    <div className="flex flex-col gap-5">
      {/* Top 3-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <AvgCheckInChart
            avgCheckInLabel={snapshot.avgCheckInLabel}
            checkedInLabel={`${snapshot.checkedInCount} / ${snapshot.totalStudents}`}
          />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <OnTimeSparkline onTimePercent={snapshot.onTimeRatePct} deltaLabel="+2.3%" />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <AttendanceInsightCard onOpenLeaveTab={() => setActiveTab('leave')} />
        </div>
      </div>

      {/* Bottom Check-In History Card */}
      <Card className="w-full max-w-full overflow-x-hidden">
        <CardHeader className="gap-3.5 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardIconHeader
              icon={<History />}
              title={tr('Check-In History', 'Riwayat Absensi')}
            />

            <div className="flex flex-wrap items-center gap-2">
              {activeTab !== 'leave' && isViewingToday && (
                <Button
                  type="button"
                  variant={rollCallMode ? 'default' : 'outline'}
                  onClick={() => {
                    setRollCallMode((v) => !v);
                    if (!rollCallMode) setViewAll(true);
                  }}
                >
                  <ClipboardCheck data-icon="inline-start" />
                  {rollCallMode
                    ? tr('Exit Roll-Call', 'Keluar Mode Absen')
                    : tr('Roll-Call Mode', 'Mode Absen Manual')}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => openAddLeaveModal()}
              >
                <CalendarPlus data-icon="inline-start" className="text-primary" />
                {tr('Record Leave', 'Catat Izin')}
              </Button>

              <Button
                type="button"
                onClick={() => setAddStudentModalOpen(true)}
              >
                <Plus data-icon="inline-start" />
                {tr('Add Student', 'Tambah Siswa')}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => setViewAll((v) => !v)}
              >
                {viewAll
                  ? tr('Show Compact', 'Tampilan Ringkas')
                  : tr('View All', 'Lihat Semua')}
              </Button>
            </div>
          </div>

          {/* Roll-Call Quick Banner */}
          {rollCallMode && activeTab !== 'leave' && isViewingToday && (
            <Alert variant="info">
              <ClipboardCheck />
              <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTitle>{tr('Roll-Call Mode Active', 'Mode Absen Manual Aktif')}</AlertTitle>
                  <AlertDescription>
                    {tr(
                      'Tap status pills on any row to manually override QR scans.',
                      'Ketuk pill status pada baris mana pun untuk mengubah status secara manual.'
                    )}
                  </AlertDescription>
                </div>
                {absentInFiltered.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      bulkMarkAttendance(
                        absentInFiltered.map((s) => s.id),
                        'Punctual'
                      )
                    }
                    className="h-7.5 text-[11.5px]"
                  >
                    <CheckCheck data-icon="inline-start" />
                    {tr(
                      `Mark ${absentInFiltered.length} Unmarked Present`,
                      `Tandai ${absentInFiltered.length} Siswa Hadir`
                    )}
                  </Button>
                )}
              </div>
            </Alert>
          )}

        {/* Sub-Filter Pill Tabs + Search + Calendar + Class & Status Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as HistoryTab)}>
            <TabsList
              aria-label={tr('Attendance table filter', 'Filter tabel absensi')}
              className="gap-1.5 bg-transparent p-0"
            >
              <TabsTrigger
                value="today"
                className="bg-[#F4F6FA] px-3.5 py-1.5 text-[11.5px] font-medium text-[#475569] data-[state=active]:bg-[#5F9CF1] data-[state=active]:text-white data-[state=active]:shadow-[0_4px_12px_rgba(95,156,241,0.28)]"
              >
                {isViewingToday ? tr('Today', 'Hari Ini') : tr('Check-Ins', 'Check-In')}
              </TabsTrigger>
              <TabsTrigger
                value="present"
                className="bg-[#F4F6FA] px-3.5 py-1.5 text-[11.5px] font-medium text-[#475569] data-[state=active]:bg-[#5F9CF1] data-[state=active]:text-white data-[state=active]:shadow-[0_4px_12px_rgba(95,156,241,0.28)]"
              >
                {tr('Present', 'Hadir')} ({scopedDateStudents.filter((s) => s.presence === 'Check-In').length})
              </TabsTrigger>
              <TabsTrigger
                value="absent"
                className="bg-[#F4F6FA] px-3.5 py-1.5 text-[11.5px] font-medium text-[#475569] data-[state=active]:bg-[#5F9CF1] data-[state=active]:text-white data-[state=active]:shadow-[0_4px_12px_rgba(95,156,241,0.28)]"
              >
                {tr('Absent', 'Tidak Hadir')} ({scopedDateStudents.filter((s) => s.presence === 'Absent').length})
              </TabsTrigger>
              <TabsTrigger
                value="leave"
                className="bg-[#F4F6FA] px-3.5 py-1.5 text-[11.5px] font-medium text-[#475569] data-[state=active]:bg-[#5F9CF1] data-[state=active]:text-white data-[state=active]:shadow-[0_4px_12px_rgba(95,156,241,0.28)]"
              >
                {tr('Request Leave', 'Pengajuan Izin')} ({leaveRequests.filter((l) => l.approvalStatus === 'Pending').length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            {/* Student Search */}
            <div className="relative min-w-[180px] flex-1 sm:w-[200px] sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#94A3B8]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Search student or ID...', 'Cari siswa atau NIS...')}
                aria-label={tr('Search students in check-in history', 'Cari siswa di riwayat absensi')}
                className="h-8 rounded-full bg-[#F8FAFC] pr-8 pl-8.5 text-[12px] font-normal placeholder:text-[#94A3B8] focus-visible:bg-white"
              />
              {searchQuery && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear student search"
                  className="absolute top-1/2 right-1.5 h-6 w-6 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>

            {/* Calendar Date / Range Picker */}
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Filter check-in history by calendar date"
                  className="h-8 gap-1.5 rounded-full bg-[#F8FAFC] px-3 text-[11.5px] font-medium text-[#0F172A] tabular-nums hover:bg-white"
                >
                  <CalendarIcon className="size-3.5 text-[#2D73DB]" />
                  <span>{dateLabel}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] px-3 py-2.5">
                  <ToggleGroup
                    type="single"
                    value={pickerMode}
                    onValueChange={(val) => {
                      if (val === 'single' || val === 'range') setPickerMode(val);
                    }}
                    aria-label="Date picker mode"
                  >
                    <ToggleGroupItem value="single" className="h-7 px-2.5 text-[11px]">
                      Specific Date
                    </ToggleGroupItem>
                    <ToggleGroupItem value="range" className="h-7 px-2.5 text-[11px]">
                      Range
                    </ToggleGroupItem>
                  </ToggleGroup>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setPickerMode('single');
                        setSelectedDate(todayDate);
                        setCalendarOpen(false);
                      }}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      Today
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setPickerMode('single');
                        setSelectedDate(subDays(todayDate, 1));
                        setCalendarOpen(false);
                      }}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      Yesterday
                    </Button>
                  </div>
                </div>

                {pickerMode === 'single' ? (
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    defaultMonth={selectedDate ?? todayDate}
                    onSelect={(day) => {
                      if (day) {
                        setSelectedDate(day);
                        setCalendarOpen(false);
                      }
                    }}
                  />
                ) : (
                  <Calendar
                    mode="range"
                    selected={dateRange}
                    defaultMonth={dateRange?.from ?? todayDate}
                    onSelect={(range) => setDateRange(range)}
                  />
                )}
              </PopoverContent>
            </Popover>

            {/* Select Class Filter */}
            <Select
              value={classFilter}
              onValueChange={(v) => setClassFilter(v as 'All' | ClassGroup)}
            >
              <SelectTrigger
                aria-label={tr('Filter check-in history by class', 'Filter riwayat absensi per kelas')}
                className={
                  classFilter !== 'All'
                    ? 'h-8 w-[160px] border-[#93C5FD] bg-[#EFF6FF] px-3 text-[11.5px] font-medium text-[#1D4ED8]'
                    : 'h-8 w-[145px] bg-[#F8FAFC] px-3 text-[11.5px] font-medium text-[#0F172A] hover:bg-white'
                }
              >
                <SelectValue placeholder={tr('All Classes', 'Semua Kelas')} />
              </SelectTrigger>
              <SelectContent align="end">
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

            {/* Select Status Filter */}
            {activeTab !== 'leave' && (
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as 'All' | AttendanceStatus)}
              >
                <SelectTrigger
                  aria-label={tr('Filter by attendance status', 'Filter status kehadiran')}
                  className={
                    statusFilter !== 'All'
                      ? 'h-8 w-[140px] border-[#93C5FD] bg-[#EFF6FF] px-3 text-[11.5px] font-medium text-[#1D4ED8]'
                      : 'h-8 w-[130px] bg-[#F8FAFC] px-3 text-[11.5px] font-medium text-[#0F172A] hover:bg-white'
                  }
                >
                  <SelectValue placeholder={tr('All Status', 'Semua Status')} />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectGroup>
                    {STATUS_FILTER_OPTIONS.map((stOpt) => (
                      <SelectItem key={stOpt} value={stOpt}>
                        {stOpt === 'All'
                          ? tr('All Status', 'Semua Status')
                          : formatAttendanceStatusLabel(language, stOpt)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetHistoryFilters}
                className="h-8 px-2.5 text-[11.5px] text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
        </CardHeader>

        <CardContent className="pt-0">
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
                        <PortraitAvatar seed={st.portraitSeed} gender={st.gender} name={st.name} size="md" />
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
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E6EAF0] pt-2.5">
                      <div className="text-[12px] text-[#475569] tabular-nums">
                        Check-in:{' '}
                        <span className="font-medium text-[#0F172A]">{st.checkInTime}</span>
                      </div>
                      <AttendanceStatusPill status={st.status} />
                    </div>

                    {rollCallMode && isViewingToday && (
                      <div
                        className="grid grid-cols-5 gap-1 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {QUICK_ROLL_CALL.map((opt) => (
                          <button
                            key={opt.status}
                            type="button"
                            onClick={() => markStudentAttendance(st.id, opt.status)}
                            className={cn(
                              'rounded-full border py-1 text-[10.5px] font-semibold',
                              st.status === opt.status
                                ? 'border-[#2D73DB] bg-[#2D73DB] text-white'
                                : 'border-[#E6EAF0] bg-white text-[#475569]'
                            )}
                          >
                            {opt.short}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Desktop (md+) Table */}
            <div className="mt-4 hidden md:block">
              <Table className="min-w-[820px]">
                <TableHeader>
                  <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                    <TableHead>{tr('Name', 'Nama')}</TableHead>
                    <TableHead>{tr('Class', 'Kelas')}</TableHead>
                    <TableHead>{tr('Check-in Time', 'Jam Check-In')}</TableHead>
                    <TableHead>
                      {rollCallMode ? tr('Roll-Call Override', 'Ubah Status Manual') : tr('Status', 'Status')}
                    </TableHead>
                    <TableHead>{tr('Notes & Outreach', 'Catatan & Notifikasi')}</TableHead>
                    <TableHead className="text-right">
                      <span className="sr-only">Actions</span>
                      <MoreVertical className="ml-auto h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="py-6">
                        <Empty>
                          <EmptyHeader>
                            <EmptyMedia>
                              <History />
                            </EmptyMedia>
                            <EmptyTitle>No attendance records found</EmptyTitle>
                            <EmptyDescription>
                              No attendance records match the current date, class, or status filter.
                            </EmptyDescription>
                          </EmptyHeader>
                          <EmptyContent>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={resetHistoryFilters}
                            >
                              Reset Filters
                            </Button>
                          </EmptyContent>
                        </Empty>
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
                              gender={st.gender}
                              name={st.name}
                              size="md"
                            />
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[12.5px] font-medium whitespace-nowrap text-[#0F172A]">
                                  {st.name}
                                </span>
                                <PresencePill presence={st.presence} />
                              </div>
                              <p className="mt-0.5 text-[10.5px] font-normal text-[#94A3B8] tabular-nums">
                                {st.studentCode}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="text-[12px] font-medium whitespace-nowrap text-[#0F172A]">
                            {st.classGroup}
                          </div>
                        </TableCell>

                        <TableCell className="text-[12px] font-normal whitespace-nowrap text-[#334155] tabular-nums">
                          {st.checkInTime}
                        </TableCell>

                        <TableCell onClick={(e) => e.stopPropagation()}>
                          {rollCallMode && isViewingToday ? (
                            <div className="inline-flex items-center gap-1">
                              {QUICK_ROLL_CALL.map((opt) => (
                                <button
                                  key={opt.status}
                                  type="button"
                                  onClick={() => markStudentAttendance(st.id, opt.status)}
                                  className={cn(
                                    'rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
                                    st.status === opt.status
                                      ? 'border-[#2D73DB] bg-[#2D73DB] text-white'
                                      : 'border-[#E6EAF0] bg-white text-[#475569] hover:border-[#93C5FD] hover:text-[#0F172A]'
                                  )}
                                >
                                  {opt.short}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  disabled={!isViewingToday}
                                  title={isViewingToday ? 'Click to override status' : undefined}
                                  className="inline-flex items-center rounded-full focus:outline-none"
                                >
                                  <AttendanceStatusPill
                                    status={st.status}
                                    className={isViewingToday ? 'hover:opacity-90' : undefined}
                                  />
                                </button>
                              </DropdownMenuTrigger>
                              {isViewingToday && (
                                <DropdownMenuContent align="start" className="w-44">
                                  <DropdownMenuGroup>
                                    {QUICK_ROLL_CALL.map((opt) => (
                                      <DropdownMenuItem
                                        key={opt.status}
                                        onSelect={() => markStudentAttendance(st.id, opt.status)}
                                        className="justify-between"
                                      >
                                        <span>Mark {opt.short}</span>
                                        {st.status === opt.status && (
                                          <Check className="size-3.5 text-primary" />
                                        )}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuGroup>
                                </DropdownMenuContent>
                              )}
                            </DropdownMenu>
                          )}
                        </TableCell>

                        <TableCell
                          className="max-w-[270px] text-[12px] font-normal text-[#475569]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {editingNoteId === st.id && isViewingToday ? (
                            <div className="flex items-center gap-1.5">
                              <Input
                                type="text"
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    updateStudent(st.id, {
                                      notes: noteDraft.trim() || st.notes,
                                    });
                                    setEditingNoteId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingNoteId(null);
                                  }
                                }}
                                className="h-7 text-[11.5px]"
                                autoFocus
                              />
                              <Button
                                type="button"
                                size="icon"
                                onClick={() => {
                                  updateStudent(st.id, {
                                    notes: noteDraft.trim() || st.notes,
                                  });
                                  setEditingNoteId(null);
                                }}
                                aria-label="Save note"
                                className="size-7 shrink-0"
                              >
                                <Check className="size-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="truncate">{st.notes}</span>
                              {st.parentNotifiedAt && (
                                <Badge
                                  variant="softSuccess"
                                  className="shrink-0 px-1.5 py-0 text-[9.5px]"
                                >
                                  Parent Notified
                                </Badge>
                              )}
                              {isViewingToday && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(st.id);
                                    setNoteDraft(st.notes);
                                  }}
                                  aria-label={`Edit note for ${st.name}`}
                                  className="shrink-0 rounded p-1 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#F1F5F9] hover:text-[#2D73DB]"
                                >
                                  <Pencil className="size-3" />
                                </button>
                              )}
                            </div>
                          )}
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
                                {isViewingToday && (
                                  <>
                                    <DropdownMenuItem
                                      onSelect={() => markStudentAttendance(st.id, 'Punctual')}
                                    >
                                      <Check className="text-[#0D8A5A]" />
                                      Mark Present (Override)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onSelect={() => openAddLeaveModal(st.id)}
                                    >
                                      <CalendarPlus className="text-primary" />
                                      Record Leave / Izin
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onSelect={() => {
                                        setEditingNoteId(st.id);
                                        setNoteDraft(st.notes);
                                      }}
                                    >
                                      <Pencil />
                                      Edit Attendance Note
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onSelect={() => notifyGuardian(st.id)}
                                    >
                                      <PhoneCall className="text-[#0F8F76]" />
                                      Notify Guardian
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuItem
                                  onSelect={() => setSelectedStudentId(st.id)}
                                >
                                  <UserCheck />
                                  Inspect Student Profile
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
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
                      <PortraitAvatar seed={lv.portraitSeed} gender={lv.gender} name={lv.studentName} size="md" />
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
                            gender={lv.gender}
                            name={lv.studentName}
                            size="md"
                          />
                          <div>
                            <div className="text-[12.5px] font-medium whitespace-nowrap text-[#0F172A]">
                              {lv.studentName}
                            </div>
                            <div className="text-[10.5px] font-normal text-[#94A3B8] tabular-nums">
                              {lv.studentCode} · {lv.classGroup}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-[12px] font-medium text-[#0F172A]">
                        {lv.leaveType}
                        <span className="block text-[10.5px] font-normal text-[#94A3B8]">
                          {lv.days} {lv.days === 1 ? 'day' : 'days'}
                        </span>
                      </TableCell>
                      <TableCell className="text-[12px] font-normal whitespace-nowrap text-[#334155] tabular-nums">
                        {lv.dateRange}
                      </TableCell>
                      <TableCell className="max-w-xs text-[12px] font-normal text-[#475569]">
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
        </CardContent>
      </Card>
    </div>
  );
};
