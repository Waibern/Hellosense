import React, { useEffect, useMemo, useState } from 'react';
import { differenceInCalendarDays, format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import {
  Calendar as CalendarIcon,
  CalendarCheck2,
  Check,
  CheckCheck,
  Download,
  Eye,
  FileSpreadsheet,
  HeartPulse,
  PlaneTakeoff,
  QrCode,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { fetchAttendanceRange } from '@/services/attendanceService';
import type { AttendanceHistoryDbRow } from '@/lib/supabaseMappers';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { computeRecapSummary } from '@/lib/attendanceMetrics';

type RecapFilterTab = 'all' | 'excused' | 'sick' | 'alpha' | 'late';
type BreakdownTab = 'attendance' | 'excused' | 'sick';
type DatePickerMode = 'single' | 'range';

export const AttendanceRecapPage: React.FC = () => {
  const {
    students,
    classes,
    leaveRequests,
    events,
    historyRows,
    isDemoMode,
    globalSearch,
    updateLeaveStatus,
    approveAllPendingLeaves,
    approveRecap,
  } = useAttendance();
  const { tr } = useLanguage();

  const [pickerMode, setPickerMode] = useState<DatePickerMode>('range');
  const [singleDate, setSingleDate] = useState<Date | undefined>(() => new Date());
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const now = new Date();
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: now,
    };
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<RecapFilterTab>('all');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>('attendance');
  const [rangeRows, setRangeRows] = useState<AttendanceHistoryDbRow[] | null>(null);

  const fromKey = useMemo(() => {
    const d = pickerMode === 'single' ? singleDate ?? new Date() : dateRange?.from ?? new Date();
    return format(d, 'yyyy-MM-dd');
  }, [pickerMode, singleDate, dateRange]);

  const toKey = useMemo(() => {
    const d =
      pickerMode === 'single'
        ? singleDate ?? new Date()
        : dateRange?.to ?? dateRange?.from ?? new Date();
    return format(d, 'yyyy-MM-dd');
  }, [pickerMode, singleDate, dateRange]);

  useEffect(() => {
    if (isDemoMode) {
      setRangeRows(
        historyRows.filter((r) => r.attendance_date >= fromKey && r.attendance_date <= toKey)
      );
      return;
    }
    let cancelled = false;
    fetchAttendanceRange(fromKey, toKey)
      .then((rows) => {
        if (!cancelled) setRangeRows(rows);
      })
      .catch(() => {
        if (!cancelled) setRangeRows(null);
      });
    return () => {
      cancelled = true;
    };
  }, [fromKey, toKey, isDemoMode, historyRows]);

  useEffect(() => {
    if (classFilter !== 'All' && !classes.some((c) => c.name === classFilter)) {
      setClassFilter('All');
    }
  }, [classes, classFilter]);

  const scheduledDays = useMemo(() => {
    if (pickerMode === 'single') return 1;
    if (!dateRange?.from) return 10;
    const end = dateRange.to ?? dateRange.from;
    const span = Math.max(1, differenceInCalendarDays(end, dateRange.from) + 1);
    return Math.max(1, Math.round(span * (5 / 7)));
  }, [pickerMode, dateRange]);

  const periodLabel = useMemo(() => {
    if (pickerMode === 'single') {
      return singleDate ? format(singleDate, 'dd MMM yyyy') : 'Select date';
    }
    if (!dateRange?.from) return 'Select range';
    if (!dateRange.to) return format(dateRange.from, 'dd MMM yyyy');
    return `${format(dateRange.from, 'dd MMM')} – ${format(dateRange.to, 'dd MMM yyyy')}`;
  }, [pickerMode, singleDate, dateRange]);

  const scopedStudents = useMemo(
    () =>
      classFilter === 'All'
        ? students
        : students.filter((s) => s.classGroup === classFilter),
    [students, classFilter]
  );

  const scopedLeaves = useMemo(
    () =>
      classFilter === 'All'
        ? leaveRequests
        : leaveRequests.filter((lv) => lv.classGroup === classFilter),
    [leaveRequests, classFilter]
  );

  const recapData = useMemo(
    () =>
      computeRecapSummary(
        scopedStudents,
        scopedLeaves,
        scheduledDays,
        pickerMode,
        rangeRows ?? undefined,
        { fromKey, toKey }
      ),
    [scopedStudents, scopedLeaves, scheduledDays, pickerMode, rangeRows, fromKey, toKey]
  );
  const studentStats = recapData.rows;
  const summary = recapData;

  const filteredRows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return studentStats.filter((row) => {
      if (filterTab === 'excused' && row.excusedDays === 0) return false;
      if (filterTab === 'sick' && row.sickDays === 0) return false;
      if (filterTab === 'alpha' && row.alphaDays === 0) return false;
      if (filterTab === 'late' && row.st.lateCountMonth === 0) return false;
      if (!q) return true;
      return (
        row.st.name.toLowerCase().includes(q) ||
        row.st.studentCode.toLowerCase().includes(q) ||
        row.st.email.toLowerCase().includes(q) ||
        row.st.classGroup.toLowerCase().includes(q)
      );
    });
  }, [studentStats, filterTab, globalSearch]);

  const pendingLeaveRecapsCount = useMemo(
    () =>
      studentStats.filter((r) => {
        if (r.st.presence === 'Check-In') return false;
        if (r.st.status === 'Alpha' || r.st.status === 'Awaiting QR') return false;
        return r.stLeaves.some((lv) => lv.approvalStatus === 'Pending') || r.st.recapStatus !== 'Approved';
      }).length,
    [studentStats]
  );

  const handleApproveLeaveRow = async (row: (typeof studentStats)[number]) => {
    const pending = row.stLeaves.filter((lv) => lv.approvalStatus === 'Pending');
    await Promise.all([
      ...pending.map((lv) => updateLeaveStatus(lv.id, 'Approved')),
      approveRecap(row.st.id),
    ]);
  };

  const selectedDetail = useMemo(
    () => studentStats.find((r) => r.st.id === detailStudentId) ?? null,
    [studentStats, detailStudentId]
  );

  const selectedStudentScans = useMemo(
    () =>
      selectedDetail
        ? events.filter((ev) => ev.studentId === selectedDetail.st.id).slice(0, 8)
        : [],
    [events, selectedDetail]
  );

  const openBreakdown = (tab: BreakdownTab) => {
    setBreakdownTab(tab);
    setBreakdownOpen(true);
  };

  const exportCsv = () => {
    const header = [
      'Student ID',
      'Name',
      'Class',
      'Attendance Rate %',
      'Present Days',
      'Excused Days',
      'Sick Days',
      'Alpha Days',
      'Late Flags',
    ];
    const rows = filteredRows.map((r) =>
      [
        r.st.studentCode,
        `"${r.st.name}"`,
        `"${r.st.classGroup}"`,
        `${r.attendanceRate}%`,
        r.presentDays,
        r.excusedDays,
        r.sickDays,
        r.alphaDays,
        r.st.lateCountMonth,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hellosense-student-recap-${pickerMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported student attendance recap CSV');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top KPI Row: Attendance Rate, Excused %, Sick %, Approved Recap */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          role="button"
          tabIndex={0}
          onClick={() => openBreakdown('attendance')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openBreakdown('attendance');
            }
          }}
          className="cursor-pointer transition-all hover:-translate-y-0.5 hover:border-[#A7F3D0]"
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#0D8A5A]">
                  <CalendarCheck2 className="size-4" />
                </span>
                {tr('Attendance Rate', 'Tingkat Kehadiran')}
              </span>
              <Badge variant="softSuccess">{tr('Details', 'Detail')}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[32px] leading-none font-medium text-[#0D8A5A] tabular-nums">
                {summary.attendanceRate}%
              </span>
              <span className="text-[12px] text-[#64748B] tabular-nums">
                {summary.totalPresent} / {summary.totalScheduled} days
              </span>
            </div>
            <Progress value={summary.attendanceRate} indicatorClassName="bg-[#0D8A5A]" />
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => openBreakdown('excused')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openBreakdown('excused');
            }
          }}
          className="cursor-pointer transition-all hover:-translate-y-0.5 hover:border-[#93C5FD]"
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#2D73DB]">
                  <PlaneTakeoff className="size-4" />
                </span>
                {tr('Excused Leave', 'Izin')}
              </span>
              <Badge variant="outline">{summary.excusedCount} {tr('requests', 'pengajuan')}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[32px] leading-none font-medium text-[#2D73DB] tabular-nums">
                {summary.excusedRate}%
              </span>
              <span className="text-[12px] text-[#64748B] tabular-nums">
                {summary.totalExcused} excused days
              </span>
            </div>
            <Progress
              value={Math.min(100, summary.excusedRate * 4)}
              indicatorClassName="bg-[#2D73DB]"
            />
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => openBreakdown('sick')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openBreakdown('sick');
            }
          }}
          className="cursor-pointer transition-all hover:-translate-y-0.5 hover:border-[#FECACA]"
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#D13B38]">
                  <HeartPulse className="size-4" />
                </span>
                {tr('Sick Leave', 'Sakit')}
              </span>
              <Badge variant="softDestructive">{summary.sickCount} {tr('requests', 'pengajuan')}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[32px] leading-none font-medium text-[#D13B38] tabular-nums">
                {summary.sickRate}%
              </span>
              <span className="text-[12px] text-[#64748B] tabular-nums">
                {summary.totalSick} sick days
              </span>
            </div>
            <Progress
              value={Math.min(100, summary.sickRate * 4)}
              indicatorClassName="bg-[#D13B38]"
            />
          </CardContent>
        </Card>

        <section className="hs-insight-hero flex flex-col justify-between p-5 text-white">
          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[14px] font-medium">{tr('Cycle Students', 'Siswa Periode Ini')}</span>
            <Users className="h-4 w-4 text-white/90" />
          </div>
          <div className="relative z-10 mt-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[32px] leading-none font-normal tabular-nums">
                {scopedStudents.length}
              </p>
              <p className="mt-1.5 text-[12px] text-white/85">{periodLabel}</p>
            </div>
            <Button
              size="sm"
              variant="white"
              onClick={() => openBreakdown('attendance')}
              className="shrink-0"
            >
              {tr('Breakdown', 'Rincian')}
            </Button>
          </div>
        </section>
      </div>

      {/* Attendance Recap Table Card */}
      <Card className="w-full max-w-full overflow-x-hidden">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#0F172A]">
                <FileSpreadsheet className="size-4" />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A]">
                  {tr('Student Attendance Recap', 'Rekap Absensi Siswa')}
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  {tr(
                    'Click any student row or Detail button to inspect attendance, excused, and sick records.',
                    'Klik baris siswa atau tombol Detail untuk melihat catatan hadir, izin, dan sakit.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Class Filter */}
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger
                  aria-label="Filter recap by class"
                  className={
                    classFilter !== 'All'
                      ? 'h-8 w-[166px] border-[#93C5FD] bg-[#EFF6FF] text-[12px] font-medium text-[#1D4ED8]'
                      : 'h-8 w-[150px] text-[12px]'
                  }
                >
                  <SelectValue placeholder={tr('All Classes', 'Semua Kelas')} />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectGroup>
                    <SelectItem value="All">{tr('All Classes', 'Semua Kelas')}</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              {/* Mode Switch: Single Day vs Range */}
              <ToggleGroup
                type="single"
                value={pickerMode}
                onValueChange={(v) => {
                  if (v) setPickerMode(v as DatePickerMode);
                }}
              >
                <ToggleGroupItem value="single">{tr('Single Day', 'Satu Hari')}</ToggleGroupItem>
                <ToggleGroupItem value="range">{tr('Range', 'Rentang')}</ToggleGroupItem>
              </ToggleGroup>

              {/* Shadcn Calendar Popover Picker */}
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 font-medium tabular-nums">
                    <CalendarIcon className="size-3.5 text-[#2D73DB]" />
                    <span>{periodLabel}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-auto p-0">
                  {pickerMode === 'range' && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#F1F5F9] px-3 py-2.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const now = new Date();
                          const from = new Date(now);
                          from.setDate(now.getDate() - 6);
                          setDateRange({ from, to: now });
                          setCalendarOpen(false);
                        }}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        Last 7 Days
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const now = new Date();
                          setDateRange({
                            from: new Date(now.getFullYear(), now.getMonth(), 1),
                            to: now,
                          });
                          setCalendarOpen(false);
                        }}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        This Month
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const now = new Date();
                          setDateRange({
                            from: new Date(now.getFullYear(), now.getMonth() - 1, 1),
                            to: new Date(now.getFullYear(), now.getMonth(), 0),
                          });
                          setCalendarOpen(false);
                        }}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        Last Month
                      </Button>
                    </div>
                  )}

                  {pickerMode === 'single' ? (
                    <Calendar
                      mode="single"
                      selected={singleDate}
                      defaultMonth={singleDate}
                      onSelect={(day) => {
                        if (day) {
                          setSingleDate(day);
                          setCalendarOpen(false);
                        }
                      }}
                    />
                  ) : (
                    <Calendar
                      mode="range"
                      selected={dateRange}
                      defaultMonth={dateRange?.from}
                      onSelect={(range) => setDateRange(range)}
                    />
                  )}
                </PopoverContent>
              </Popover>

              <Button onClick={exportCsv} size="sm">
                <Download className="size-4" />
                {tr('Export CSV', 'Ekspor CSV')}
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Tabs value={filterTab} onValueChange={(v) => setFilterTab(v as RecapFilterTab)}>
              <TabsList>
                <TabsTrigger value="all">{tr('All', 'Semua')} ({studentStats.length})</TabsTrigger>
                <TabsTrigger value="excused">
                  {tr('Excused', 'Izin')} ({studentStats.filter((r) => r.excusedDays > 0).length})
                </TabsTrigger>
                <TabsTrigger value="sick">
                  {tr('Sick', 'Sakit')} ({studentStats.filter((r) => r.sickDays > 0).length})
                </TabsTrigger>
                <TabsTrigger value="alpha">
                  Alpha ({studentStats.filter((r) => r.alphaDays > 0).length})
                </TabsTrigger>
                <TabsTrigger value="late">
                  {tr('Late Arrivals', 'Terlambat')} ({studentStats.filter((r) => r.st.lateCountMonth > 0).length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pendingLeaveRecapsCount === 0}
              onClick={approveAllPendingLeaves}
              className="gap-1.5 text-[#0D8A5A] hover:border-[#0D8A5A]/50 hover:text-[#0D8A5A]"
            >
              <CheckCheck className="size-3.5" />
              {tr('Approve Pending Leaves', 'Setujui Izin Tertunda')} ({pendingLeaveRecapsCount})
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="border-b border-[#F1F5F9] hover:bg-transparent">
                <TableHead>{tr('Student', 'Siswa')}</TableHead>
                <TableHead>{tr('Attendance Rate', 'Tingkat Kehadiran')}</TableHead>
                <TableHead>{tr('Excused', 'Izin')}</TableHead>
                <TableHead>{tr('Sick', 'Sakit')}</TableHead>
                <TableHead>Alpha</TableHead>
                <TableHead>{tr('Late Flags', 'Terlambat')}</TableHead>
                <TableHead>{tr('Sign-Off', 'Status')}</TableHead>
                <TableHead className="text-right">{tr('Action', 'Aksi')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map((row) => (
                <TableRow
                  key={row.st.id}
                  onClick={() => setDetailStudentId(row.st.id)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <PortraitAvatar seed={row.st.portraitSeed} gender={row.st.gender} name={row.st.name} size="md" />
                      <div>
                        <div className="text-[12.5px] font-medium whitespace-nowrap text-[#0F172A]">
                          {row.st.name}
                        </div>
                        <div className="text-[10.5px] font-normal text-[#94A3B8]">
                          {row.st.classGroup}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex w-32 items-center gap-2.5">
                      <Progress
                        value={row.attendanceRate}
                        className="h-1.5 flex-1"
                        indicatorClassName={
                          row.attendanceRate >= 85 ? 'bg-[#0D8A5A]' : 'bg-[#2D73DB]'
                        }
                      />
                      <span className="text-[12px] font-semibold text-[#0F172A] tabular-nums">
                        {row.attendanceRate}%
                      </span>
                    </div>
                  </TableCell>

                  <TableCell>
                    {row.excusedDays > 0 ? (
                      <Badge variant="outline" className="border-[#93C5FD] text-[#1D4ED8]">
                        {row.excusedDays}d ({row.excusedRate}%)
                      </Badge>
                    ) : (
                      <span className="text-[12px] text-[#94A3B8]">—</span>
                    )}
                  </TableCell>

                  <TableCell>
                    {row.sickDays > 0 ? (
                      <Badge variant="softDestructive">
                        {row.sickDays}d ({row.sickRate}%)
                      </Badge>
                    ) : (
                      <span className="text-[12px] text-[#94A3B8]">—</span>
                    )}
                  </TableCell>

                  <TableCell>
                    {row.alphaDays > 0 ? (
                      <Badge variant="destructive">
                        {row.alphaDays}d ({row.alphaRate}%)
                      </Badge>
                    ) : (
                      <span className="text-[12px] text-[#94A3B8]">—</span>
                    )}
                  </TableCell>

                  <TableCell className="text-[12px] font-normal text-[#475569] tabular-nums">
                    {row.st.lateCountMonth} this mo
                  </TableCell>

                  <TableCell>
                    {row.st.presence === 'Check-In' ? (
                      <Badge variant="softSuccess">Auto Verified</Badge>
                    ) : row.st.status === 'Alpha' ? (
                      <Badge variant="softDestructive">Alpha (No Approval)</Badge>
                    ) : row.st.status === 'Awaiting QR' ? (
                      <Badge variant="secondary">Awaiting QR</Badge>
                    ) : row.stLeaves.some((lv) => lv.approvalStatus === 'Pending') ||
                      row.st.recapStatus !== 'Approved' ? (
                      <Badge variant="warning">Needs Approval</Badge>
                    ) : (
                      <Badge variant="softSuccess">Approved</Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1.5">
                      {row.st.presence !== 'Check-In' &&
                        row.st.status !== 'Alpha' &&
                        row.st.status !== 'Awaiting QR' &&
                        (row.stLeaves.some((lv) => lv.approvalStatus === 'Pending') ||
                          row.st.recapStatus !== 'Approved') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApproveLeaveRow(row)}
                            className="h-7.5 border-[#A7F3D0] bg-[#ECFDF5] px-2.5 text-[11px] font-semibold text-[#047857] hover:bg-[#0D8A5A] hover:text-white"
                          >
                            <Check className="size-3" />
                            Approve
                          </Button>
                        )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDetailStudentId(row.st.id)}
                        className="h-7.5 px-2.5 text-[11px]"
                      >
                        <Eye className="size-3.5" />
                        Detail
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Shadcn Sheet 1: Per-Student Attendance Recap Detail */}
      <Sheet
        open={!!selectedDetail}
        onOpenChange={(open) => {
          if (!open) setDetailStudentId(null);
        }}
      >
        <SheetContent className="sm:max-w-lg">
          {selectedDetail && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <PortraitAvatar
                    seed={selectedDetail.st.portraitSeed}
                    gender={selectedDetail.st.gender}
                    name={selectedDetail.st.name}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <SheetTitle>{selectedDetail.st.name}</SheetTitle>
                    <SheetDescription>
                      {selectedDetail.st.classGroup}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Attendance</p>
                  <p className="mt-1 text-[18px] font-semibold text-[#0D8A5A] tabular-nums">
                    {selectedDetail.attendanceRate}%
                  </p>
                  <Progress
                    value={selectedDetail.attendanceRate}
                    className="mt-2 h-1.5"
                    indicatorClassName="bg-[#0D8A5A]"
                  />
                </div>
                <div className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Excused</p>
                  <p className="mt-1 text-[18px] font-semibold text-[#2D73DB] tabular-nums">
                    {selectedDetail.excusedRate}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {selectedDetail.excusedDays} days
                  </p>
                </div>
                <div className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Sick Leave</p>
                  <p className="mt-1 text-[18px] font-semibold text-[#D13B38] tabular-nums">
                    {selectedDetail.sickRate}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {selectedDetail.sickDays} days
                  </p>
                </div>
              </div>

              <Tabs defaultValue="summary" className="mt-5 flex flex-1 flex-col overflow-hidden">
                <TabsList className="w-full">
                  <TabsTrigger value="summary" className="flex-1">
                    Summary
                  </TabsTrigger>
                  <TabsTrigger value="leave" className="flex-1">
                    Excused &amp; Sick ({selectedDetail.stLeaves.length})
                  </TabsTrigger>
                  <TabsTrigger value="scans" className="flex-1">
                    Scan Logs ({selectedStudentScans.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-4 flex flex-col gap-3">
                  <div className="rounded-[16px] border border-[#E6EAF0] bg-white p-4 text-[13px]">
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Student ID</span>
                      <span className="font-mono font-semibold text-[#0F172A]">
                        {selectedDetail.st.studentCode}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Present Days</span>
                      <span className="font-semibold text-[#0D8A5A] tabular-nums">
                        {selectedDetail.presentDays} / {scheduledDays} days
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Alpha (Unexcused)</span>
                      <span
                        className={
                          selectedDetail.alphaDays > 0
                            ? 'font-semibold text-[#D13B38] tabular-nums'
                            : 'font-medium text-[#0F172A] tabular-nums'
                        }
                      >
                        {selectedDetail.alphaDays} days ({selectedDetail.alphaRate}%)
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Late Arrivals</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {selectedDetail.st.lateCountMonth} times ({selectedDetail.punctuality}% on-time)
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#64748B]">Last QR Station</span>
                      <span className="font-medium text-[#0F172A]">
                        {selectedDetail.st.lastStation}
                      </span>
                    </div>
                  </div>
                  {selectedDetail.st.presence !== 'Check-In' &&
                    selectedDetail.st.status !== 'Alpha' &&
                    selectedDetail.st.status !== 'Awaiting QR' &&
                    (selectedDetail.stLeaves.some((lv) => lv.approvalStatus === 'Pending') ||
                      selectedDetail.st.recapStatus !== 'Approved') && (
                      <Button
                        type="button"
                        className="w-full"
                        onClick={() => handleApproveLeaveRow(selectedDetail)}
                      >
                        <Check className="size-4" />
                        Approve Leave Recap
                      </Button>
                    )}
                </TabsContent>

                <TabsContent value="leave" className="mt-4 flex-1 overflow-hidden">
                  <ScrollArea className="h-[270px] pr-3">
                    {selectedDetail.stLeaves.length === 0 ? (
                      <p className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-4 text-[13px] text-[#64748B]">
                        No excused or sick leave records for this period.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {selectedDetail.stLeaves.map((lv) => (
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
                                  lv.approvalStatus === 'Approved' ? 'softSuccess' : 'warning'
                                }
                              >
                                {lv.approvalStatus}
                              </Badge>
                            </div>
                            <p className="mt-2 text-[12.5px] font-semibold text-[#0F172A]">
                              {lv.dateRange} ({lv.days} days)
                            </p>
                            <p className="mt-1 text-[12px] text-[#475569]">{lv.reason}</p>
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

                <TabsContent value="scans" className="mt-4 flex-1 overflow-hidden">
                  <ScrollArea className="h-[270px] pr-3">
                    {selectedStudentScans.length === 0 ? (
                      <p className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-4 text-[13px] text-[#64748B]">
                        No QR scan logs recorded today.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#F1F5F9]">
                        {selectedStudentScans.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-2 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <QrCode className="size-4 shrink-0 text-[#2D73DB]" />
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-medium text-[#0F172A]">
                                  {ev.stationName}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  {ev.direction} · {ev.scanMethod}
                                </p>
                              </div>
                            </div>
                            <span className="text-[12px] text-[#64748B] tabular-nums">
                              {ev.timeLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Shadcn Sheet 2: Category Breakdown (Attendance / Excused / Sick) */}
      <Sheet open={breakdownOpen} onOpenChange={setBreakdownOpen}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Attendance, Excused &amp; Sick Breakdown</SheetTitle>
            <SheetDescription>
              Percentage and student list for {periodLabel}.
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={breakdownTab}
            onValueChange={(v) => setBreakdownTab(v as BreakdownTab)}
            className="mt-5 flex flex-1 flex-col overflow-hidden"
          >
            <TabsList className="w-full">
              <TabsTrigger value="attendance" className="flex-1">
                Present ({summary.attendanceRate}%)
              </TabsTrigger>
              <TabsTrigger value="excused" className="flex-1">
                Excused ({summary.excusedRate}%)
              </TabsTrigger>
              <TabsTrigger value="sick" className="flex-1">
                Sick ({summary.sickRate}%)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="attendance" className="mt-4 flex-1 overflow-hidden">
              <ScrollArea className="h-[420px] pr-3">
                <div className="flex flex-col gap-2.5">
                  {studentStats.map((r) => (
                    <button
                      key={r.st.id}
                      type="button"
                      onClick={() => {
                        setBreakdownOpen(false);
                        setDetailStudentId(r.st.id);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#93C5FD]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PortraitAvatar seed={r.st.portraitSeed} gender={r.st.gender} name={r.st.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                            {r.st.name}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {r.presentDays} / {scheduledDays} days · {r.st.classGroup}
                          </p>
                        </div>
                      </div>
                      <Badge variant={r.attendanceRate >= 85 ? 'softSuccess' : 'warning'}>
                        {r.attendanceRate}%
                      </Badge>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="excused" className="mt-4 flex-1 overflow-hidden">
              <ScrollArea className="h-[420px] pr-3">
                <div className="flex flex-col gap-2.5">
                  {leaveRequests
                    .filter((lv) => lv.leaveType !== 'Sick Leave')
                    .map((lv) => (
                      <div
                        key={lv.id}
                        className="rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#0F172A]">
                            {lv.studentName}
                          </span>
                          <Badge variant="cobalt">{lv.leaveType}</Badge>
                        </div>
                        <p className="mt-1 text-[12px] text-[#475569]">
                          {lv.dateRange} · {lv.days} days
                        </p>
                        <p className="mt-1 text-[12px] text-[#64748B]">{lv.reason}</p>
                      </div>
                    ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="sick" className="mt-4 flex-1 overflow-hidden">
              <ScrollArea className="h-[420px] pr-3">
                <div className="flex flex-col gap-2.5">
                  {leaveRequests
                    .filter((lv) => lv.leaveType === 'Sick Leave')
                    .map((lv) => (
                      <div
                        key={lv.id}
                        className="rounded-[14px] border border-[#FECACA] bg-[#FEF2F2]/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#0F172A]">
                            {lv.studentName}
                          </span>
                          <Badge variant="softDestructive">Sick · {lv.days} days</Badge>
                        </div>
                        <p className="mt-1 text-[12px] text-[#475569]">{lv.dateRange}</p>
                        <p className="mt-1 text-[12px] text-[#64748B]">{lv.reason}</p>
                      </div>
                    ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </div>
  );
};
