import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronRight,
  FileCheck2,
  PanelRightOpen,
  PhoneCall,
  ScanLine,
  ShieldAlert,
  Users,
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
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatPresenceLabel, formatStationStatusLabel } from '@/lib/i18n';
import { AvgCheckInChart } from '@/components/charts/AvgCheckInChart';
import { OnTimeSparkline } from '@/components/charts/OnTimeSparkline';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { RollingNumber } from '@/components/ui/RollingNumber';
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn, formatMinutesToClock } from '@/lib/utils';
import {
  computeSchoolSnapshot,
  resolveStudentAttendanceStatus,
} from '@/lib/attendanceMetrics';

export const DashboardPage: React.FC = () => {
  const {
    students,
    classes,
    stations,
    events,
    leaveRequests,
    bellSchedule,
    setActivePage,
    setAddStudentModalOpen,
    openAddLeaveModal,
    setSelectedStudentId,
    markStudentAttendance,
    notifyGuardian,
    toggleStationStatus,
    updateLeaveStatus,
  } = useAttendance();
  const { language, tr } = useLanguage();

  const [classScope, setClassScope] = useState<string>('all');
  const [activePresenceKey, setActivePresenceKey] = useState<string | null>(null);
  const primaryGate = stations[0];
  const cutoffClock = formatMinutesToClock(
    bellSchedule.startTimeMin + bellSchedule.graceMinutes
  );
  const alphaClock = formatMinutesToClock(bellSchedule.alphaCutoffMin);

  useEffect(() => {
    if (classScope !== 'all' && !classes.some((c) => c.name === classScope)) {
      setClassScope('all');
    }
  }, [classes, classScope]);

  const snapshot = useMemo(
    () =>
      computeSchoolSnapshot(
        students,
        leaveRequests,
        stations,
        events,
        bellSchedule.alphaCutoffMin
      ),
    [students, leaveRequests, stations, events, bellSchedule.alphaCutoffMin]
  );

  const degradedStations = stations.filter((s) => s.status === 'Degraded');
  const offlineStations = stations.filter((s) => s.status === 'Offline');
  const pendingLeaves = leaveRequests.filter((lv) => lv.approvalStatus === 'Pending');
  const deniedEvents = events.filter((e) => e.result !== 'Granted');
  const alphaStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          resolveStudentAttendanceStatus(s, leaveRequests, bellSchedule.alphaCutoffMin) ===
          'Alpha'
      ),
    [students, leaveRequests, bellSchedule.alphaCutoffMin]
  );

  const scopedStudents = useMemo(() => {
    if (classScope === 'all') return students;
    return students.filter((s) => s.classGroup === classScope);
  }, [students, classScope]);

  const presenceBreakdown = useMemo(() => {
    const total = scopedStudents.length;
    const counts = {
      attendance: 0,
      izin: 0,
      alpha: 0,
      late: 0,
      sick: 0,
    };

    for (const student of scopedStudents) {
      const resolved = resolveStudentAttendanceStatus(
        student,
        leaveRequests,
        bellSchedule.alphaCutoffMin
      );
      if (resolved === 'Punctual') counts.attendance += 1;
      else if (resolved === 'Excused') counts.izin += 1;
      else if (resolved === 'Alpha') counts.alpha += 1;
      else if (resolved === 'Late Check-in') counts.late += 1;
      else if (resolved === 'Sick Leave') counts.sick += 1;
    }

    const toPct = (count: number) =>
      total > 0 ? Math.round((count / total) * 100) : 0;

    return [
      {
        key: 'attendance',
        name: tr('Attendance', 'Hadir'),
        count: counts.attendance,
        pct: toPct(counts.attendance),
        color: '#2D73DB',
      },
      {
        key: 'izin',
        name: tr('Izin', 'Izin'),
        count: counts.izin,
        pct: toPct(counts.izin),
        color: '#0F8F76',
      },
      {
        key: 'alpha',
        name: 'Alpha',
        count: counts.alpha,
        pct: toPct(counts.alpha),
        color: '#D13B38',
      },
      {
        key: 'late',
        name: tr('Late', 'Terlambat'),
        count: counts.late,
        pct: toPct(counts.late),
        color: '#F59E0B',
      },
      {
        key: 'sick',
        name: tr('Sick', 'Sakit'),
        count: counts.sick,
        pct: toPct(counts.sick),
        color: '#63A3F2',
      },
    ];
  }, [scopedStudents, leaveRequests, tr]);

  const activeDonutSlices = useMemo(() => {
    const nonZero = presenceBreakdown.filter((seg) => seg.count > 0);
    if (nonZero.length > 0) return nonZero;
    return [
      {
        key: 'empty',
        name: tr('No Students', 'Belum Ada Siswa'),
        count: 0,
        pct: 100,
        color: '#E2E8F0',
      },
    ];
  }, [presenceBreakdown, tr]);

  const checkedInPct = useMemo(() => {
    if (!scopedStudents.length) return 0;
    const inCount = scopedStudents.filter((s) => s.presence === 'Check-In').length;
    return Math.round((inCount / scopedStudents.length) * 100);
  }, [scopedStudents]);

  const highlightedPresence =
    presenceBreakdown.find((seg) => seg.key === activePresenceKey) ?? null;

  const classStats = classes.map((cg) => {
    const members = students.filter((s) => s.classGroup === cg.name);
    const present = members.filter((s) => s.presence !== 'Absent').length;
    const rate = members.length ? Math.round((present / members.length) * 100) : 0;
    return {
      id: cg.id,
      fullName: cg.name,
      shortLabel: cg.shortLabel,
      name: cg.name,
      members,
      total: members.length,
      present,
      rate,
    };
  });

  const presentCount = useMemo(
    () => students.filter((s) => s.presence === 'Check-In').length,
    [students]
  );
  const lateCount = useMemo(
    () =>
      students.filter(
        (s) =>
          resolveStudentAttendanceStatus(s, leaveRequests, bellSchedule.alphaCutoffMin) ===
          'Late Check-in'
      ).length,
    [students, leaveRequests, bellSchedule.alphaCutoffMin]
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: 6-col Average Check-In Time + 3-col On-Time Rate + 3-col Occupancy Donut */}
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

        {/* Student Presence Radial Donut with shadcn Select */}
        <Card className="flex flex-col justify-between lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader icon={<Users className="size-4" />} title={tr('Presence', 'Kehadiran')} />
              <Select value={classScope} onValueChange={setClassScope}>
                <SelectTrigger
                  className="h-7 w-auto min-w-[108px] max-w-[136px] shrink-0 whitespace-nowrap px-2.5 text-[11.5px] [&>span]:truncate"
                  aria-label={tr('Filter presence by class', 'Filter kehadiran per kelas')}
                >
                  <SelectValue placeholder={tr('All Classes', 'Semua Kelas')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">{tr('All Classes', 'Semua Kelas')}</SelectItem>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col items-center justify-between gap-3 pt-2">
            <div className="relative h-[132px] w-full max-w-[164px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeDonutSlices}
                    dataKey="pct"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={43}
                    outerRadius={60}
                    paddingAngle={activeDonutSlices.length > 1 ? 3 : 0}
                    stroke="none"
                    isAnimationActive={false}
                    onMouseEnter={(_, idx) => {
                      const slice = activeDonutSlices[idx];
                      if (slice && slice.key !== 'empty') {
                        setActivePresenceKey(slice.key);
                      }
                    }}
                    onMouseLeave={() => setActivePresenceKey(null)}
                  >
                    {activeDonutSlices.map((entry) => {
                      const dimmed =
                        activePresenceKey !== null &&
                        activePresenceKey !== entry.key;
                      return (
                        <Cell
                          key={entry.key}
                          fill={entry.color}
                          fillOpacity={dimmed ? 0.3 : 1}
                          className="cursor-pointer transition-opacity duration-150"
                        />
                      );
                    })}
                  </Pie>
                  <RechartsTooltip
                    formatter={(value, name, props) => {
                      const count = (props?.payload as { count?: number })?.count ?? 0;
                      return [`${value}% (${count})`, String(name)];
                    }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.12)',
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
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <RollingNumber
                  value={highlightedPresence ? highlightedPresence.pct : checkedInPct}
                  suffix="%"
                  className="text-[26px] leading-none font-normal tracking-[-0.03em] text-[#0F172A]"
                />
                <span className="mt-1 text-[10.5px] font-medium text-[#64748B]">
                  {highlightedPresence ? highlightedPresence.name : tr('Attendance', 'Kehadiran')}
                </span>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
              {presenceBreakdown.map((seg) => {
                const isActive = activePresenceKey === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onMouseEnter={() => setActivePresenceKey(seg.key)}
                    onMouseLeave={() => setActivePresenceKey(null)}
                    onFocus={() => setActivePresenceKey(seg.key)}
                    onBlur={() => setActivePresenceKey(null)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all active:scale-[0.97]',
                      isActive
                        ? 'border-[#0F172A]/20 bg-[#0F172A] text-white'
                        : 'border-[#E6EAF0] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]'
                    )}
                  >
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="font-medium">{seg.name}</span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        isActive ? 'text-white' : 'text-[#0F172A]'
                      )}
                    >
                      {seg.pct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: 4 + 4 + 4 Bento Mosaic (Arrival Volume + Action Queue + Daily Attendance Pulse) */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Card A: Class Attendance Percentage (shadcn Chart + Table Tabs) */}
        <Card className="flex flex-col lg:col-span-4">
          <Tabs defaultValue="chart" className="flex h-full flex-col">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardIconHeader
                  icon={<CalendarClock className="size-4" />}
                  title={tr('Class Attendance %', 'Persentase Kehadiran Kelas')}
                />
                <TabsList className="h-7 p-0.5">
                  <TabsTrigger value="chart" className="h-6 px-2.5 text-[11px]">
                    {tr('Chart', 'Grafik')}
                  </TabsTrigger>
                  <TabsTrigger value="table" className="h-6 px-2.5 text-[11px]">
                    {tr('Table', 'Tabel')}
                  </TabsTrigger>
                </TabsList>
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between gap-3 pt-3">
              <TabsContent value="chart" className="mt-0 flex flex-1 flex-col justify-between gap-3">
                <div className="h-[175px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={classStats}
                      layout="vertical"
                      margin={{ top: 4, right: 38, left: 0, bottom: 0 }}
                    >
                      <XAxis type="number" domain={[0, 100]} hide />
                      <YAxis
                        type="category"
                        dataKey="shortLabel"
                        axisLine={false}
                        tickLine={false}
                        width={68}
                        tick={{ fontSize: 11.5, fill: '#475569', fontWeight: 500 }}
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
                        formatter={(val, _name, props) => {
                          const row = props?.payload as { present?: number; total?: number };
                          return [`${val}% (${row?.present ?? 0}/${row?.total ?? 0})`, 'Attendance'];
                        }}
                      />
                      <Bar
                        dataKey="rate"
                        fill="#2D73DB"
                        radius={[0, 6, 6, 0]}
                        barSize={18}
                      >
                        <LabelList
                          dataKey="rate"
                          position="right"
                          formatter={(v: number) => `${v}%`}
                          style={{ fontSize: 11.5, fill: '#0F172A', fontWeight: 600 }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
                  <span>{tr('School average', 'Rata-rata sekolah')}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {students.length
                      ? Math.round(
                          (students.filter((s) => s.presence !== 'Absent').length / students.length) *
                            100
                        )
                      : 0}
                    % ({students.filter((s) => s.presence !== 'Absent').length}/{students.length})
                  </span>
                </div>
              </TabsContent>

              <TabsContent value="table" className="mt-0 flex flex-1 flex-col justify-between gap-2">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="py-1.5">{tr('Class', 'Kelas')}</TableHead>
                      <TableHead className="py-1.5 text-right">{tr('Present', 'Hadir')}</TableHead>
                      <TableHead className="py-1.5 text-right">{tr('Rate', 'Persen')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classStats.map((cg) => (
                      <TableRow key={cg.id}>
                        <TableCell className="py-2 text-[12px] font-medium text-foreground">
                          {cg.name}
                        </TableCell>
                        <TableCell className="py-2 text-right text-[11.5px] text-muted-foreground tabular-nums">
                          {cg.present}/{cg.total}
                        </TableCell>
                        <TableCell className="py-2 text-right">
                          <Badge
                            variant={
                              cg.rate >= 80
                                ? 'softSuccess'
                                : cg.rate >= 60
                                ? 'warning'
                                : 'softDestructive'
                            }
                            className="tabular-nums"
                          >
                            {cg.rate}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        {/* Card B: Action Queue Accordion (anchored naturally under header) */}
        <Card className="flex flex-col lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader icon={<AlertTriangle className="size-4" />} title={tr('Action Queue', 'Antrean Aksi')} />
              <Badge variant="cobalt">
                {pendingLeaves.length + alphaStudents.length + offlineStations.length + deniedEvents.length} {tr('Open', 'Aktif')}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-2">
            <Accordion type="single" collapsible defaultValue="alpha">
              <AccordionItem value="alpha">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    {tr('Unmarked / Alpha Today', 'Belum Absen / Alpha Hari Ini')}
                    <Badge variant={alphaStudents.length > 0 ? 'destructive' : 'secondary'}>
                      {alphaStudents.length}
                    </Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  {alphaStudents.length === 0 ? (
                    <p className="text-[#64748B]">
                      {tr('All absent students have notices.', 'Semua siswa tidak hadir sudah memiliki keterangan.')}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {alphaStudents.slice(0, 2).map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2]/60 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0F172A]">{st.name}</p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {st.classGroup}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              size="icon"
                              variant="outline"
                              title="Mark Present"
                              aria-label={`Mark ${st.name} present`}
                              onClick={() => markStudentAttendance(st.id, 'Punctual')}
                              className="size-7 bg-white text-[#0D8A5A]"
                            >
                              <Check className="size-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              title="Record Leave"
                              aria-label={`Record leave for ${st.name}`}
                              onClick={() => openAddLeaveModal(st.id)}
                              className="size-7 bg-white text-[#2D73DB]"
                            >
                              <CalendarPlus className="size-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              title="Notify Guardian"
                              aria-label={`Notify guardian for ${st.name}`}
                              onClick={() => notifyGuardian(st.id)}
                              className="size-7 bg-white text-[#0F8F76]"
                            >
                              <PhoneCall className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="leaves">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    {tr('Pending Leave Passes', 'Izin Menunggu Persetujuan')}
                    <Badge variant="warning">{pendingLeaves.length}</Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  {pendingLeaves.length === 0 ? (
                    <p className="text-[#64748B]">
                      {tr('All leave requests reviewed.', 'Semua pengajuan izin sudah ditinjau.')}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {pendingLeaves.slice(0, 2).map((lv) => (
                        <div
                          key={lv.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E6EAF0] bg-[#F8FAFC] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0F172A]">
                              {lv.studentName}
                            </p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {lv.leaveType} · {lv.dateRange}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              size="icon"
                              variant="outline"
                              aria-label={`Approve ${lv.studentName}`}
                              onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                              className="size-7 text-[#0D8A5A]"
                            >
                              <Check className="size-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              aria-label={`Decline ${lv.studentName}`}
                              onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                              className="size-7 text-[#D13B38]"
                            >
                              <X className="size-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setActivePage('leaves')}
                        className="mt-1 h-7 justify-between px-2 text-[11.5px] font-medium text-primary"
                      >
                        <span>{tr('Open Leave Requests', 'Buka Pengajuan Izin')}</span>
                        <ChevronRight data-icon="inline-end" />
                      </Button>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              {offlineStations.length + degradedStations.length > 0 && (
                <AccordionItem value="gates">
                  <AccordionTrigger>
                    <span className="flex items-center gap-2">
                      Gate Alert
                      <Badge variant="softDestructive">
                        {offlineStations.length + degradedStations.length}
                      </Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col gap-2">
                      {[...offlineStations, ...degradedStations].slice(0, 2).map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E6EAF0] bg-[#F8FAFC] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0F172A]">{st.name}</p>
                            <p className="text-[11px] text-[#64748B]">
                              {st.status === 'Offline' ? 'Offline' : `${st.latencyMs}ms · ${st.qrMode}`}
                            </p>
                          </div>
                          {st.status === 'Offline' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleStationStatus(st.id)}
                            >
                              Restore
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setActivePage('stations')}
                            >
                              Inspect
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )}

              <AccordionItem value="denied">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    {tr('Denied Scans', 'Pemindaian Ditolak')}
                    <Badge variant="destructive">{deniedEvents.length}</Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  {deniedEvents[0] ? (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold text-[#B91C1C]">
                          {deniedEvents[0].result}
                        </p>
                        <p className="truncate text-[11px] text-[#B91C1C]">
                          {deniedEvents[0].stationName} · {deniedEvents[0].timeLabel}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAddStudentModalOpen(true)}
                      >
                        {tr('Add Student', 'Tambah Siswa')}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[#64748B]">
                      {tr('No denied QR scans logged.', 'Belum ada pemindaian QR yang ditolak.')}
                    </p>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Card C: Cobalt Hero Daily Attendance Pulse & Bell Policy */}
        <section className="hs-insight-hero flex flex-col justify-between p-5 text-white sm:p-6 lg:col-span-4">
          <Tabs defaultValue="pulse" className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="size-4 text-white/95" />
                  <h2 className="text-[14.5px] font-medium tracking-[-0.015em] text-white">
                    {tr('Daily Pulse', 'Ringkasan Harian')}
                  </h2>
                </div>
                <TabsList className="bg-white/20 text-white/80">
                  <TabsTrigger
                    value="pulse"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#1D4ED8]"
                  >
                    {tr('Today', 'Hari Ini')}
                  </TabsTrigger>
                  <TabsTrigger
                    value="policy"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#1D4ED8]"
                  >
                    {tr('Policy', 'Kebijakan')}
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="pulse" className="mt-4 flex flex-col gap-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-[12px] border border-white/25 bg-white/15 px-3 py-2.5 backdrop-blur-xs">
                    <p className="text-[10.5px] font-medium text-white/80">
                      {tr('Checked In', 'Hadir')}
                    </p>
                    <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-white tabular-nums">
                      {presentCount}
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-white/25 bg-white/15 px-3 py-2.5 backdrop-blur-xs">
                    <p className="text-[10.5px] font-medium text-white/80">
                      {tr('Late', 'Terlambat')}
                    </p>
                    <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-white tabular-nums">
                      {lateCount}
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-white/25 bg-white/15 px-3 py-2.5 backdrop-blur-xs">
                    <p className="text-[10.5px] font-medium text-white/80">Alpha</p>
                    <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-white tabular-nums">
                      {alphaStudents.length}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-[12px] border border-white/25 bg-white/15 px-3 py-2.5 text-[12px] backdrop-blur-xs">
                  <span className="truncate font-medium text-white">
                    {tr('Pending leave approvals', 'Izin menunggu persetujuan')}
                  </span>
                  <Badge className="shrink-0 bg-white/25 text-white hover:bg-white/30">
                    {pendingLeaves.length} {tr('pending', 'menunggu')}
                  </Badge>
                </div>
              </TabsContent>

              <TabsContent value="policy" className="mt-4 flex flex-col gap-2">
                <div className="flex items-center justify-between rounded-[12px] border border-white/25 bg-white/15 px-3 py-2 text-[12px] backdrop-blur-xs">
                  <span className="text-white/85">{tr('Late Bell Cutoff', 'Batas Terlambat')}</span>
                  <span className="font-semibold text-white tabular-nums">
                    {cutoffClock.time} {cutoffClock.period}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[12px] border border-white/25 bg-white/15 px-3 py-2 text-[12px] backdrop-blur-xs">
                  <span className="text-white/85">{tr('Auto-Alpha Cutoff', 'Batas Auto-Alpha')}</span>
                  <span className="font-semibold text-white tabular-nums">
                    {alphaClock.time} {alphaClock.period}
                  </span>
                </div>
                {primaryGate && (
                  <div className="flex items-center justify-between rounded-[12px] border border-white/25 bg-white/15 px-3 py-2 text-[12px] backdrop-blur-xs">
                    <span className="truncate text-white/85">{primaryGate.name}</span>
                    <span className="font-semibold text-[#A7F3D0]">
                      {formatStationStatusLabel(language, primaryGate.status)}
                    </span>
                  </div>
                )}
              </TabsContent>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Button
                variant="white"
                className="flex-1 text-[12px] font-semibold"
                onClick={() => setActivePage('attendance')}
              >
                {tr('Open Attendance', 'Buka Absensi')}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Open Leave Requests"
                onClick={() => setActivePage('leaves')}
                className="bg-white/20 text-white hover:bg-white/30 hover:text-white"
              >
                <FileCheck2 className="size-4" />
              </Button>
            </div>
          </Tabs>
        </section>
      </div>

      {/* Row 3: 7-col ScrollArea Feed + Sheet Drawer & 5-col Progress + Popover */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Live School QR Feed + Slide-Over Sheet */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardIconHeader icon={<ScanLine className="size-4" />} title={tr('Live QR Scan Feed', 'Log Pemindaian QR Langsung')} />
              <Sheet>
                <SheetTrigger asChild>
                  <Button size="sm" variant="outline">
                    <PanelRightOpen className="size-3.5" />
                    {tr('Full Log Drawer', 'Lihat Semua Log')}
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>{tr('All Live QR Scan Events', 'Semua Log Pemindaian QR')}</SheetTitle>
                    <SheetDescription>
                      {tr(
                        'Complete chronological mobile & kiosk QR scans across every station.',
                        'Riwayat pemindaian QR mobile dan gerbang secara kronologis.'
                      )}
                    </SheetDescription>
                  </SheetHeader>
                  <ScrollArea className="mt-4 flex-1 pr-3">
                    <div className="flex flex-col divide-y divide-[#F1F5F9]">
                      {events.map((ev) => {
                        const matchedStudent = ev.studentId
                          ? students.find((s) => s.id === ev.studentId)
                          : null;
                        return (
                          <div key={ev.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                                {ev.studentName}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {matchedStudent ? matchedStudent.classGroup : ev.scanMethod} · {ev.studentCode}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="text-[11px] text-[#64748B] tabular-nums">
                                {ev.timeLabel}
                              </span>
                              <Badge
                                variant={
                                  ev.result === 'Granted'
                                    ? ev.direction === 'Check-In'
                                      ? 'success'
                                      : 'secondary'
                                    : 'destructive'
                                }
                              >
                                {ev.result === 'Granted' ? ev.direction : 'Denied'}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </SheetContent>
              </Sheet>
            </div>
          </CardHeader>

          <CardContent className="pt-3">
            <ScrollArea className="h-[235px] pr-3">
              <div className="flex flex-col divide-y divide-[#F1F5F9]">
                {events.slice(0, 8).map((evt) => {
                  const matchedStudent = evt.studentId
                    ? students.find((s) => s.id === evt.studentId)
                    : null;
                  return (
                    <div
                      key={evt.id}
                      onClick={() => {
                        if (matchedStudent) setSelectedStudentId(matchedStudent.id);
                      }}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-[10px] px-1 py-2.5 transition-colors hover:bg-[#F8FAFC]',
                        matchedStudent && 'cursor-pointer'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {matchedStudent ? (
                          <PortraitAvatar
                            seed={matchedStudent.portraitSeed}
                            gender={matchedStudent.gender}
                            name={matchedStudent.name}
                            size="sm"
                          />
                        ) : (
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D13B38]">
                            <ShieldAlert className="size-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium text-[#0F172A]">
                            {evt.studentName}
                          </p>
                          <p className="truncate text-[10.5px] font-normal text-[#94A3B8]">
                            {matchedStudent ? matchedStudent.classGroup : evt.scanMethod} · {evt.studentCode}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-[12px] font-normal text-[#334155] tabular-nums">
                          {evt.timeLabel}
                        </span>
                        <Badge
                          variant={
                            evt.result === 'Granted'
                              ? evt.direction === 'Check-In'
                                ? 'success'
                                : 'secondary'
                              : 'destructive'
                          }
                        >
                          {evt.result === 'Granted' ? evt.direction : 'Denied'}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Class Attendance Progress + Popover Member Drilldown */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader icon={<Users className="size-4" />} title={tr('Class Attendance', 'Kehadiran Per Kelas')} />
              <button
                type="button"
                onClick={() => setActivePage('students')}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2D73DB] hover:underline"
              >
                {tr('Directory', 'Direktori')} <ArrowUpRight className="size-3.5" />
              </button>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3.5 pt-4">
            {classStats.map((cg) => (
              <div key={cg.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-medium text-[#0F172A]">{cg.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11.5px] font-normal text-[#64748B] tabular-nums">
                      {cg.present}/{cg.total}
                    </span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex items-center gap-0.5 rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#2D73DB]"
                        >
                          {cg.rate}%
                          <ChevronRight className="size-3" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3">
                        <p className="mb-2 text-[12px] font-semibold text-[#0F172A]">
                          {cg.fullName}
                        </p>
                        <div className="flex flex-col gap-1.5">
                          {cg.members.map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] px-2.5 py-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedStudentId(m.id)}
                                className="min-w-0 flex-1 truncate text-left text-[12px] font-medium text-[#0F172A] hover:text-[#2D73DB]"
                              >
                                {m.name}
                              </button>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {m.presence === 'Absent' && (
                                  <button
                                    type="button"
                                    onClick={() => markStudentAttendance(m.id, 'Punctual')}
                                    className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#0D8A5A] hover:bg-[#0D8A5A] hover:text-white"
                                  >
                                    {tr('Present', 'Hadir')}
                                  </button>
                                )}
                                <Badge
                                  variant={
                                    m.presence === 'Check-In'
                                      ? 'success'
                                      : m.presence === 'Absent'
                                      ? 'destructive'
                                      : 'secondary'
                                  }
                                >
                                  {formatPresenceLabel(language, m.presence)}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <Progress value={cg.rate} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
