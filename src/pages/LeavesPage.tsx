import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  MoreHorizontal,
  PhoneCall,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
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
import { cn } from '@/lib/utils';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  const { tr } = useLanguage();

  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('All');
  const [typeFilter, setTypeFilter] = useState<LeaveTypeFilter>('All');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingLeaveId, setInspectingLeaveId] = useState<string | null>(null);
  const [hoveredType, setHoveredType] = useState<LeaveRequest['leaveType'] | null>(null);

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
    const sumDays = (type: LeaveRequest['leaveType']) =>
      leaveRequests
        .filter((l) => l.leaveType === type && l.approvalStatus !== 'Declined')
        .reduce((sum, l) => sum + l.days, 0);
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
      sickDays: sumDays('Sick Leave'),
      excusedDays: sumDays('Excused Leave'),
      activityDays: sumDays('School Activity'),
      halfDayDays: sumDays('Half-Day Pass'),
      totalDays,
      reviewedRate,
    };
  }, [leaveRequests]);

  const categoryItems = useMemo(
    () => [
      {
        type: 'Sick Leave' as const,
        label: tr('Sick Leave', 'Izin Sakit'),
        count: counts.sick,
        color: '#D13B38',
        dotClass: 'bg-[#D13B38]',
      },
      {
        type: 'Excused Leave' as const,
        label: tr('Excused Leave', 'Izin Orang Tua'),
        count: counts.excused,
        color: '#2D73DB',
        dotClass: 'bg-[#2D73DB]',
      },
      {
        type: 'School Activity' as const,
        label: tr('School Activity', 'Kegiatan Sekolah'),
        count: counts.activity,
        color: '#0D8A5A',
        dotClass: 'bg-[#0D8A5A]',
      },
      {
        type: 'Half-Day Pass' as const,
        label: tr('Half-Day Pass', 'Izin Setengah Hari'),
        count: counts.halfDay,
        color: '#CA8A04',
        dotClass: 'bg-[#CA8A04]',
      },
    ],
    [counts, tr]
  );

  const donutData = useMemo(() => {
    const active = categoryItems.filter((item) => item.count > 0);
    if (active.length === 0) {
      return [{ type: 'empty' as const, label: tr('No leaves', 'Kosong'), count: 1, color: '#E6EAF0' }];
    }
    return active;
  }, [categoryItems, tr]);

  const focusedCategory = useMemo(() => {
    const targetType = hoveredType ?? (typeFilter !== 'All' ? typeFilter : null);
    return targetType ? categoryItems.find((c) => c.type === targetType) ?? null : null;
  }, [hoveredType, typeFilter, categoryItems]);

  const nextPendingLeave = useMemo(
    () => leaveRequests.find((l) => l.approvalStatus === 'Pending') ?? null,
    [leaveRequests]
  );

  const latestReviewedLeave = useMemo(
    () => leaveRequests.find((l) => l.approvalStatus !== 'Pending') ?? null,
    [leaveRequests]
  );

  const classBreakdown = useMemo(
    () =>
      classes
        .map((cls) => {
          const matching = leaveRequests.filter((lv) => lv.classGroup === cls.name);
          return {
            id: cls.id,
            name: cls.name,
            shortLabel: cls.shortLabel,
            count: matching.length,
          };
        })
        .sort((a, b) => b.count - a.count),
    [classes, leaveRequests]
  );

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
      {/* Top Bento Summary Row */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left Cobalt Card: Leave Approvals */}
        <Card className="hs-insight-hero flex flex-col justify-between border-0 text-white shadow-none lg:col-span-4">
          <CardHeader className="relative z-10 pb-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-4 shrink-0" />
                <span className="text-[14.5px] font-medium">
                  {tr('Leave Approvals', 'Persetujuan Izin')}
                </span>
              </div>
              <Badge className="border border-white/25 bg-[#1D4ED8]/35 text-white backdrop-blur-xs tabular-nums">
                {leaveRequests.length} {tr('Total', 'Total')}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="relative z-10 flex flex-1 flex-col justify-between gap-4 pt-4">
            {counts.pending > 0 ? (
              <div className="flex items-baseline gap-2.5">
                <span className="apple-display text-[38px] font-normal text-white tabular-nums">
                  {counts.pending}
                </span>
                <div className="flex flex-col">
                  <span className="text-[13px] font-semibold text-white">
                    {tr('Pending Review', 'Menunggu Persetujuan')}
                  </span>
                  <span className="text-[11px] text-white/95 tabular-nums">
                    {counts.approved} {tr('approved', 'disetujui')} · {counts.declined}{' '}
                    {tr('declined', 'ditolak')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#1D4ED8]/35 text-white">
                  <CheckCircle2 className="size-5" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[15px] font-semibold text-white">
                    {tr('All Caught Up', 'Semua Sudah Ditinjau')}
                  </span>
                  <span className="text-[11.5px] text-white/95 tabular-nums">
                    {counts.approved} {tr('approved', 'disetujui')} · {counts.declined}{' '}
                    {tr('declined', 'ditolak')}
                  </span>
                </div>
              </div>
            )}

            {nextPendingLeave ? (
              <div className="flex items-center justify-between gap-3 rounded-[14px] border border-white/30 bg-[#1D4ED8]/28 p-3 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => setInspectingLeaveId(nextPendingLeave.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <PortraitAvatar
                    seed={nextPendingLeave.portraitSeed}
                    gender={nextPendingLeave.gender}
                    name={nextPendingLeave.studentName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {nextPendingLeave.studentName}
                    </p>
                    <p className="truncate text-[11px] text-white/95">
                      {nextPendingLeave.leaveType} · {nextPendingLeave.dateRange}
                    </p>
                  </div>
                </button>
                <Button
                  type="button"
                  variant="white"
                  size="sm"
                  onClick={() => updateLeaveStatus(nextPendingLeave.id, 'Approved')}
                  aria-label={`Approve ${nextPendingLeave.studentName}`}
                  className="h-7 px-2.5 text-[11px] font-semibold text-[#1D4ED8]"
                >
                  <Check data-icon="inline-start" />
                  {tr('Approve', 'Setujui')}
                </Button>
              </div>
            ) : latestReviewedLeave ? (
              <button
                type="button"
                onClick={() => setInspectingLeaveId(latestReviewedLeave.id)}
                className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-white/30 bg-[#1D4ED8]/28 p-3 text-left transition-colors hover:bg-[#1D4ED8]/40"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PortraitAvatar
                    seed={latestReviewedLeave.portraitSeed}
                    gender={latestReviewedLeave.gender}
                    name={latestReviewedLeave.studentName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {latestReviewedLeave.studentName}
                    </p>
                    <p className="truncate text-[11px] text-white/95">
                      {latestReviewedLeave.leaveType} · {latestReviewedLeave.dateRange}
                    </p>
                  </div>
                </div>
                <Badge className="shrink-0 border border-white/25 bg-[#1D4ED8]/35 text-white">
                  {latestReviewedLeave.approvalStatus}
                </Badge>
              </button>
            ) : null}
          </CardContent>

          <CardFooter className="relative z-10 flex flex-wrap items-center gap-2 pt-3">
            <Button
              type="button"
              variant="white"
              size="sm"
              onClick={() => openAddLeaveModal()}
              className="font-semibold text-[#1D4ED8]"
            >
              <CalendarPlus data-icon="inline-start" />
              {tr('Record Leave', 'Catat Izin')}
            </Button>

            {counts.pending > 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={approveAllPendingLeaves}
                className="border border-white/30 bg-[#1D4ED8]/35 text-white shadow-none backdrop-blur-xs hover:bg-[#1D4ED8]/50"
              >
                <CheckCheck data-icon="inline-start" />
                {tr('Approve All', 'Setujui Semua')} ({counts.pending})
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setApprovalFilter((prev) => (prev === 'Approved' ? 'All' : 'Approved'))
                }
                className="border border-white/30 bg-[#1D4ED8]/35 text-white hover:bg-[#1D4ED8]/50 hover:text-white"
              >
                {approvalFilter === 'Approved'
                  ? tr('Show All', 'Semua Status')
                  : tr('View Approved', 'Lihat Disetujui')}
              </Button>
            )}
          </CardFooter>
        </Card>

        {/* Right White Card: Clean Donut + Filter List (shadcn Card + Tabs + Chart) */}
        <Card className="flex flex-col justify-between lg:col-span-8">
          <Tabs defaultValue="type" className="flex flex-1 flex-col justify-between">
            <CardHeader>
              <CardIconHeader
                icon={<CalendarCheck2 />}
                title={tr('Leave & Permission Overview', 'Ringkasan Izin & Sakit')}
                subtitle={tr(
                  'Select any category or class to filter the requests table below.',
                  'Klik kategori atau kelas di bawah untuk memfilter daftar izin.'
                )}
                rightSlot={
                  <TabsList aria-label={tr('Overview view mode', 'Tampilan ringkasan')}>
                    <TabsTrigger value="type">{tr('By Type', 'Per Jenis')}</TabsTrigger>
                    <TabsTrigger value="class">{tr('By Class', 'Per Kelas')}</TabsTrigger>
                  </TabsList>
                }
              />
            </CardHeader>

            <CardContent className="pt-4">
              <TabsContent value="type" className="mt-0">
                <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                  {/* Donut Chart Breakdown */}
                  <div className="flex items-center justify-center md:col-span-5">
                    <div className="relative size-[160px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={donutData}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={72}
                            paddingAngle={donutData.length > 1 ? 4 : 0}
                            stroke="none"
                            isAnimationActive={false}
                            onMouseEnter={(_, idx) => {
                              const slice = donutData[idx];
                              if (slice && slice.type !== 'empty') {
                                setHoveredType(slice.type);
                              }
                            }}
                            onMouseLeave={() => setHoveredType(null)}
                            onClick={(_, idx) => {
                              const slice = donutData[idx];
                              if (slice && slice.type !== 'empty') {
                                setTypeFilter((prev) =>
                                  prev === slice.type ? 'All' : slice.type
                                );
                              }
                            }}
                          >
                            {donutData.map((entry) => {
                              const activeType =
                                hoveredType ?? (typeFilter !== 'All' ? typeFilter : null);
                              const dimmed = activeType !== null && activeType !== entry.type;
                              return (
                                <Cell
                                  key={entry.type}
                                  fill={entry.color}
                                  fillOpacity={dimmed ? 0.28 : 1}
                                  className="cursor-pointer transition-opacity duration-150"
                                />
                              );
                            })}
                          </Pie>
                          <RechartsTooltip
                            formatter={(value, name) => [
                              `${value} ${tr('requests', 'pengajuan')}`,
                              String(name),
                            ]}
                            contentStyle={{
                              borderRadius: '10px',
                              border: '1px solid #E6EAF0',
                              backgroundColor: '#0F172A',
                              color: '#FFFFFF',
                              fontSize: '11.5px',
                              padding: '6px 10px',
                            }}
                            itemStyle={{ color: '#FFFFFF' }}
                            labelStyle={{ display: 'none' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>

                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                        <span className="apple-display text-[32px] font-medium text-foreground tabular-nums">
                          {focusedCategory ? focusedCategory.count : leaveRequests.length}
                        </span>
                        <span className="mt-1 truncate text-[11px] font-medium text-muted-foreground">
                          {focusedCategory
                            ? focusedCategory.label
                            : tr('Total Requests', 'Total Izin')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clean 4-Row Category Selector List */}
                  <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border md:col-span-7">
                    {categoryItems.map((item) => {
                      const isSelected = typeFilter === item.type;
                      return (
                        <button
                          key={item.type}
                          type="button"
                          aria-pressed={isSelected}
                          onMouseEnter={() => setHoveredType(item.type)}
                          onMouseLeave={() => setHoveredType(null)}
                          onClick={() =>
                            setTypeFilter((prev) => (prev === item.type ? 'All' : item.type))
                          }
                          className={cn(
                            'flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors',
                            isSelected ? 'bg-accent/70' : 'bg-card hover:bg-secondary/50'
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn('size-2.5 shrink-0 rounded-full', item.dotClass)}
                              aria-hidden="true"
                            />
                            <span className="truncate text-[13px] font-medium text-foreground">
                              {item.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {isSelected && (
                              <Badge variant="softPrimary">{tr('Filtered', 'Aktif')}</Badge>
                            )}
                            <span className="text-[14px] font-semibold text-foreground tabular-nums">
                              {item.count}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="class" className="mt-0">
                <div className="h-[168px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={classBreakdown}
                      layout="vertical"
                      margin={{ top: 2, right: 32, left: 4, bottom: 2 }}
                    >
                      <XAxis type="number" allowDecimals={false} hide />
                      <YAxis
                        type="category"
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        width={96}
                        tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                      />
                      <RechartsTooltip
                        cursor={{ fill: '#F4F6FA', radius: 6 }}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E6EAF0',
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          fontSize: '11.5px',
                          padding: '6px 10px',
                        }}
                        itemStyle={{ color: '#FFFFFF' }}
                        labelStyle={{ color: '#94A3B8', marginBottom: '2px' }}
                        formatter={(value) => [`${value} ${tr('requests', 'izin')}`, tr('Leaves', 'Izin')]}
                      />
                      <Bar
                        dataKey="count"
                        radius={[0, 6, 6, 0]}
                        barSize={16}
                        onClick={(data) => {
                          const name = (data as { name?: string })?.name;
                          if (name) {
                            setClassFilter((prev) => (prev === name ? 'All' : name));
                          }
                        }}
                      >
                        {classBreakdown.map((entry) => (
                          <Cell
                            key={entry.id}
                            fill={classFilter === entry.name ? '#1D4ED8' : '#2D73DB'}
                            fillOpacity={
                              classFilter === 'All' || classFilter === entry.name ? 1 : 0.35
                            }
                            className="cursor-pointer"
                          />
                        ))}
                        <LabelList
                          dataKey="count"
                          position="right"
                          style={{ fontSize: 11.5, fill: '#0F172A', fontWeight: 600 }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </TabsContent>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-3.5 sm:px-6 sm:py-3.5">
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
                <span>
                  {tr('Approved:', 'Disetujui:')}{' '}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {counts.approved}/{leaveRequests.length}
                  </strong>
                </span>
                <Separator orientation="vertical" className="hidden h-3.5 sm:block" />
                <span>
                  {tr('Leave days:', 'Total durasi:')}{' '}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {counts.totalDays} {tr('days', 'hari')}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <span>{tr('Unexcused Alpha today:', 'Alpha hari ini:')}</span>
                <Badge
                  variant={snapshot.alphaStudentsCount > 0 ? 'softDestructive' : 'softSuccess'}
                  className="tabular-nums"
                >
                  {snapshot.alphaStudentsCount} {tr('students', 'siswa')}
                </Badge>
              </div>
            </CardFooter>
          </Tabs>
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
              title={tr('Student Leave Requests', 'Daftar Pengajuan Izin')}
              subtitle={tr(
                'Review parent-submitted permissions, verify medical reasons, and sync status with attendance.',
                'Tinjau izin dari orang tua, verifikasi alasan sakit, dan sinkronkan status ke absensi.'
              )}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={handleExportCsv}>
                <Download data-icon="inline-start" />
                {tr('Export CSV', 'Ekspor CSV')}
              </Button>
              <Button type="button" onClick={() => openAddLeaveModal()}>
                <CalendarPlus data-icon="inline-start" />
                {tr('New Leave Request', 'Ajukan Izin Baru')}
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
              aria-label={tr('Filter by approval status', 'Filter status persetujuan')}
            >
              <ToggleGroupItem value="All">{tr('All', 'Semua')} ({leaveRequests.length})</ToggleGroupItem>
              <ToggleGroupItem value="Pending">{tr('Pending', 'Menunggu')} ({counts.pending})</ToggleGroupItem>
              <ToggleGroupItem value="Approved">{tr('Approved', 'Disetujui')} ({counts.approved})</ToggleGroupItem>
              <ToggleGroupItem value="Declined">{tr('Declined', 'Ditolak')} ({counts.declined})</ToggleGroupItem>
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
                  placeholder={tr('Search student or reason...', 'Cari siswa atau alasan...')}
                  aria-label={tr('Search leave requests', 'Cari pengajuan izin')}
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
                  <TableHead>{tr('Student', 'Siswa')}</TableHead>
                  <TableHead>{tr('Class', 'Kelas')}</TableHead>
                  <TableHead>{tr('Leave Type', 'Jenis Izin')}</TableHead>
                  <TableHead>{tr('Dates & Duration', 'Tanggal & Durasi')}</TableHead>
                  <TableHead>{tr('Reason / Note', 'Alasan / Catatan')}</TableHead>
                  <TableHead>{tr('Status', 'Status')}</TableHead>
                  <TableHead className="text-right">{tr('Actions', 'Aksi')}</TableHead>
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
