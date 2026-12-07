import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronRight,
  Layers,
  PanelRightOpen,
  QrCode,
  ScanLine,
  ShieldAlert,
  TvMinimalPlay,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAttendance } from '@/context/AttendanceContext';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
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
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/toggle-group';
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
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { computeCampusSnapshot } from '@/lib/attendanceMetrics';

const HOURLY_STACK = [
  { label: '6a', checkIn: 24, checkOut: 4, flagged: 0 },
  { label: '8a', checkIn: 122, checkOut: 12, flagged: 8 },
  { label: '10a', checkIn: 48, checkOut: 14, flagged: 2 },
  { label: '12p', checkIn: 36, checkOut: 42, flagged: 1 },
  { label: '2p', checkIn: 28, checkOut: 22, flagged: 0 },
  { label: '5p', checkIn: 14, checkOut: 108, flagged: 2 },
  { label: '7p', checkIn: 4, checkOut: 32, flagged: 1 },
];

const WEEKLY_STACK = [
  { label: 'Mon', checkIn: 198, checkOut: 192, flagged: 10 },
  { label: 'Tue', checkIn: 204, checkOut: 201, flagged: 5 },
  { label: 'Wed', checkIn: 201, checkOut: 199, flagged: 7 },
  { label: 'Thu', checkIn: 194, checkOut: 190, flagged: 12 },
  { label: 'Fri', checkIn: 186, checkOut: 182, flagged: 16 },
  { label: 'Sat', checkIn: 64, checkOut: 62, flagged: 2 },
  { label: 'Sun', checkIn: 38, checkOut: 38, flagged: 1 },
];

const HEATMAP_HOURS = ['6a', '7a', '8a', '9a', '12p', '5p', '6p'];
const HEATMAP_ROWS = [
  { day: 'Mon', values: [12, 34, 48, 22, 18, 42, 16] },
  { day: 'Tue', values: [15, 38, 52, 19, 21, 45, 14] },
  { day: 'Wed', values: [11, 35, 46, 24, 19, 41, 18] },
  { day: 'Thu', values: [14, 31, 44, 27, 22, 39, 15] },
  { day: 'Fri', values: [9, 26, 39, 32, 24, 36, 12] },
];

export const DashboardPage: React.FC = () => {
  const {
    students,
    stations,
    events,
    leaveRequests,
    setActivePage,
    setKioskOpen,
    setAddStudentModalOpen,
    setSelectedStudentId,
    simulateQrScan,
    toggleStationStatus,
    updateLeaveStatus,
  } = useAttendance();

  const [trafficRange, setTrafficRange] = useState<'hourly' | 'weekly'>('hourly');
  const [zoneScope, setZoneScope] = useState<string>('all');
  const [dispatchStudentCode, setDispatchStudentCode] = useState<string>(
    students[0]?.studentCode ?? 'STD2026101'
  );
  const [dispatchStationId, setDispatchStationId] = useState<string>(
    stations.find((s) => s.status === 'Online')?.id ?? stations[0]?.id ?? 'st-a1'
  );

  const snapshot = useMemo(
    () => computeCampusSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const onlineStations = stations.filter((s) => s.status !== 'Offline');
  const degradedStations = stations.filter((s) => s.status === 'Degraded');
  const offlineStations = stations.filter((s) => s.status === 'Offline');
  const pendingLeaves = leaveRequests.filter((lv) => lv.approvalStatus === 'Pending');
  const deniedEvents = events.filter((e) => e.result !== 'Granted');
  const totalScansToday = snapshot.totalScansToday;

  const scopedStudents = useMemo(() => {
    if (zoneScope === 'all') return students;
    return students.filter((s) =>
      s.allowedZones.some((z) => z.toLowerCase().includes(zoneScope.toLowerCase()))
    );
  }, [students, zoneScope]);

  const occupancyData = useMemo(() => {
    const inCount = scopedStudents.filter((s) => s.presence === 'Check-In').length;
    const outCount = scopedStudents.filter((s) => s.presence === 'Check-Out').length;
    const absentCount = scopedStudents.filter((s) => s.presence === 'Absent').length;
    return [
      { name: 'Checked In', value: inCount, color: '#2D73DB' },
      { name: 'Checked Out', value: outCount, color: '#0F8F76' },
      { name: 'Absent', value: absentCount, color: '#E2E8F0' },
    ];
  }, [scopedStudents]);

  const checkedInPct = useMemo(() => {
    if (!scopedStudents.length) return 0;
    const inCount = scopedStudents.filter((s) => s.presence === 'Check-In').length;
    return Math.round((inCount / scopedStudents.length) * 100);
  }, [scopedStudents]);

  const onTimePct = snapshot.onTimeRatePct;

  const classGroups = [
    'Grade 12 · Science',
    'Grade 11 · Science',
    'Grade 11 · Arts',
    'Grade 10 · Science',
    'Grade 12 · Social',
  ] as const;

  const classStats = classGroups.map((cg) => {
    const members = students.filter((s) => s.classGroup === cg);
    const present = members.filter((s) => s.presence !== 'Absent').length;
    const rate = members.length ? Math.round((present / members.length) * 100) : 0;
    return {
      fullName: cg,
      name: cg,
      members,
      total: members.length,
      present,
      rate,
    };
  });

  const latestEvent = events[0];
  const barSeries = trafficRange === 'hourly' ? HOURLY_STACK : WEEKLY_STACK;

  const heatColor = (val: number) => {
    if (val >= 44) return 'bg-[#2D73DB] text-white';
    if (val >= 30) return 'bg-[#63A3F2] text-white';
    if (val >= 18) return 'bg-[#BFDBFE] text-[#0F172A]';
    return 'bg-[#F4F6FA] text-[#64748B]';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: 8-col Stacked Traffic Chart + 4-col Occupancy Donut */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <Card className="flex flex-col justify-between lg:col-span-8">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardIconHeader
                icon={<Layers className="size-4" />}
                title="Traffic & Swipe Breakdown"
              />
              <ToggleGroup
                type="single"
                value={trafficRange}
                onValueChange={(v) => {
                  if (v === 'hourly' || v === 'weekly') setTrafficRange(v);
                }}
                aria-label="Chart range"
              >
                <ToggleGroupItem value="hourly">Hourly</ToggleGroupItem>
                <ToggleGroupItem value="weekly">Weekly</ToggleGroupItem>
              </ToggleGroup>
            </div>

            {/* Inline Stat Strip with Vertical Separators */}
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-[14px] border border-[#E6EAF0] bg-[#F8FAFC] px-4 py-3 sm:gap-6">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Scanned On-Site</p>
                <p className="text-[18px] font-semibold text-[#0F172A] tabular-nums">
                  {students.filter((s) => s.presence === 'Check-In').length} / {students.length}
                </p>
              </div>
              <Separator orientation="vertical" className="hidden h-8 sm:block" />
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Scans Today</p>
                <p className="text-[18px] font-semibold text-[#0F172A] tabular-nums">
                  {totalScansToday}
                </p>
              </div>
              <Separator orientation="vertical" className="hidden h-8 sm:block" />
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">On-Time Rate</p>
                <p className="text-[18px] font-semibold text-[#0D8A5A] tabular-nums">
                  {onTimePct}%
                </p>
              </div>
              <Separator orientation="vertical" className="hidden h-8 sm:block" />
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Live Stations</p>
                <p className="text-[18px] font-semibold text-[#2D73DB] tabular-nums">
                  {onlineStations.length} / {stations.length}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            <div className="mb-2 flex flex-wrap items-center justify-end gap-3 text-[11px] font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#2D73DB]" />
                Check-In
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#93C5FD]" />
                Check-Out
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#FDE047]" />
                Flagged
              </span>
            </div>

            <div className="h-[160px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barSeries} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    cursor={{ fill: '#F4F6FA' }}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E6EAF0',
                      backgroundColor: '#0F172A',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="checkIn"
                    name="Check-In"
                    stackId="a"
                    fill="#2D73DB"
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="checkOut"
                    name="Check-Out"
                    stackId="a"
                    fill="#93C5FD"
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="flagged"
                    name="Flagged"
                    stackId="a"
                    fill="#FDE047"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Occupancy Radial Donut with shadcn Select */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardIconHeader icon={<Users className="size-4" />} title="Occupancy Split" />
              <Select value={zoneScope} onValueChange={setZoneScope}>
                <SelectTrigger className="h-8 w-[142px]" aria-label="Filter occupancy by zone">
                  <SelectValue placeholder="All Zones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Students</SelectItem>
                    <SelectItem value="Main Gate">Main Gate</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col items-center justify-between gap-4 pt-3">
            <div className="relative h-[152px] w-full max-w-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={occupancyData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={68}
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {occupancyData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E6EAF0',
                      backgroundColor: '#0F172A',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[32px] leading-none font-semibold tracking-[-0.03em] text-[#0F172A] tabular-nums">
                  {checkedInPct}%
                </span>
                <span className="mt-1 text-[11px] font-medium text-[#64748B]">On-Site</span>
              </div>
            </div>

            <div className="grid w-full grid-cols-3 gap-2">
              {occupancyData.map((seg) => (
                <div
                  key={seg.name}
                  className="flex flex-col items-center rounded-[12px] border border-[#E6EAF0] bg-[#F8FAFC] px-2 py-2"
                >
                  <span className="text-[15px] font-semibold text-[#0F172A] tabular-nums">
                    {seg.value}
                  </span>
                  <span className="text-[11px] text-[#64748B]">{seg.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: 4 + 4 + 4 Bento Mosaic (Heatmap + Action Accordion + Cobalt Tabs Dispatch) */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Card A: Weekly QR Scan Arrival Heatmap with shadcn Tooltip */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader
                icon={<CalendarClock className="size-4" />}
                title="Peak Arrival Heatmap"
              />
              <Badge variant="secondary">Mon – Fri</Badge>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-8 items-center gap-1.5 text-center text-[11px] font-medium text-[#64748B]">
              <span />
              {HEATMAP_HOURS.map((hr) => (
                <span key={hr}>{hr}</span>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              {HEATMAP_ROWS.map((row) => (
                <div key={row.day} className="grid grid-cols-8 items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#475569]">{row.day}</span>
                  {row.values.map((val, colIdx) => (
                    <Tooltip key={`${row.day}-${HEATMAP_HOURS[colIdx]}`}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`${row.day} ${HEATMAP_HOURS[colIdx]}: ${val} QR scans`}
                          className={cn(
                            'flex h-7 w-full items-center justify-center rounded-[6px] text-[10.5px] font-semibold transition-transform hover:scale-105 tabular-nums',
                            heatColor(val)
                          )}
                        >
                          {val}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {row.day} {HEATMAP_HOURS[colIdx]} · {val} QR scans
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px] text-[#64748B]">
              <span>Quiet</span>
              <div className="flex items-center gap-1">
                <span className="size-3 rounded-[6px] bg-[#F4F6FA] border border-[#E6EAF0]" />
                <span className="size-3 rounded-[6px] bg-[#BFDBFE]" />
                <span className="size-3 rounded-[6px] bg-[#63A3F2]" />
                <span className="size-3 rounded-[6px] bg-[#2D73DB]" />
              </div>
              <span>Peak Rush</span>
            </div>
          </CardContent>
        </Card>

        {/* Card B: Action Queue Accordion */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader icon={<AlertTriangle className="size-4" />} title="Action Queue" />
              <Badge variant="cobalt">
                {pendingLeaves.length + offlineStations.length + deniedEvents.length} Open
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-2">
            <Accordion type="single" collapsible defaultValue="leaves">
              <AccordionItem value="leaves">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    Pending Leave Passes
                    <Badge variant="warning">{pendingLeaves.length}</Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  {pendingLeaves.length === 0 ? (
                    <p className="text-[#64748B]">All leave requests reviewed.</p>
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
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="gates">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    Station Alerts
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

              <AccordionItem value="denied">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    Denied Scans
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
                        Add Student
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[#64748B]">No denied QR scans logged.</p>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Card C: Cobalt Hero Dispatch with shadcn Tabs */}
        <section className="hs-insight-hero flex flex-col justify-between p-5 text-white sm:p-6 lg:col-span-4">
          <Tabs defaultValue="dispatch" className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <QrCode className="size-4 text-white/95" />
                  <h2 className="text-[15px] font-medium text-white">QR Dispatch</h2>
                </div>
                <TabsList className="bg-white/20 text-white/80">
                  <TabsTrigger
                    value="dispatch"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#1D4ED8]"
                  >
                    Scan
                  </TabsTrigger>
                  <TabsTrigger
                    value="latest"
                    className="data-[state=active]:bg-white data-[state=active]:text-[#1D4ED8]"
                  >
                    Latest
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="dispatch" className="mt-4 flex flex-col gap-2.5">
                <Select value={dispatchStudentCode} onValueChange={setDispatchStudentCode}>
                  <SelectTrigger
                    aria-label="Choose student"
                    className="w-full rounded-[12px] border-white/80 bg-white/95 text-[#0F172A] shadow-xs hover:bg-white"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {students.map((st) => (
                        <SelectItem key={st.id} value={st.studentCode}>
                          {st.name} · {st.classGroup}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>

                <Select value={dispatchStationId} onValueChange={setDispatchStationId}>
                  <SelectTrigger
                    aria-label="Choose QR station"
                    className="w-full rounded-[12px] border-white/80 bg-white/95 text-[#0F172A] shadow-xs hover:bg-white"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {onlineStations.map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </TabsContent>

              <TabsContent value="latest" className="mt-4">
                <p className="text-[11px] font-medium tracking-wider uppercase text-white/75">
                  Last Scanned · {latestEvent?.timeLabel}
                </p>
                {(() => {
                  const latestSt = latestEvent?.studentId
                    ? students.find((s) => s.id === latestEvent.studentId)
                    : null;
                  return (
                    <div
                      onClick={() => {
                        if (latestSt) setSelectedStudentId(latestSt.id);
                      }}
                      className={cn(
                        'mt-2.5 flex items-center justify-between gap-3 rounded-[14px] border border-white/25 bg-white/15 p-3 backdrop-blur-xs',
                        latestSt && 'cursor-pointer transition-colors hover:bg-white/20'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {latestSt ? (
                          <PortraitAvatar seed={latestSt.portraitSeed} name={latestSt.name} size="md" />
                        ) : (
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
                            <ShieldAlert className="size-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-white">
                            {latestEvent?.studentName}
                          </p>
                          <p className="truncate text-[11px] text-white/85">
                            {latestSt ? latestSt.classGroup : latestEvent?.result}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          latestEvent?.result === 'Granted'
                            ? latestEvent.direction === 'Check-In'
                              ? 'softSuccess'
                              : 'secondary'
                            : 'softDestructive'
                        }
                      >
                        {latestEvent?.result === 'Granted' ? latestEvent.direction : 'Denied'}
                      </Badge>
                    </div>
                  );
                })()}
              </TabsContent>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Button
                variant="white"
                className="flex-1 text-[12px] font-semibold"
                onClick={() =>
                  simulateQrScan({
                    studentCode: dispatchStudentCode,
                    stationId: dispatchStationId,
                  })
                }
              >
                Simulate QR Scan
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Open QR Kiosk"
                onClick={() => setKioskOpen(true)}
                className="bg-white/20 text-white hover:bg-white/30 hover:text-white"
              >
                <TvMinimalPlay className="size-4" />
              </Button>
            </div>
          </Tabs>
        </section>
      </div>

      {/* Row 3: 7-col ScrollArea Feed + Sheet Drawer & 5-col Progress + Popover */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Live Campus QR Feed + Slide-Over Sheet */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardIconHeader icon={<ScanLine className="size-4" />} title="Live QR Scan Feed" />
              <Sheet>
                <SheetTrigger asChild>
                  <Button size="sm" variant="outline">
                    <PanelRightOpen className="size-3.5" />
                    Full Log Drawer
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>All Live QR Scan Events</SheetTitle>
                    <SheetDescription>
                      Complete chronological mobile &amp; kiosk QR scans across every station.
                    </SheetDescription>
                  </SheetHeader>
                  <ScrollArea className="mt-4 flex-1 pr-3">
                    <div className="flex flex-col divide-y divide-[#F1F5F9]">
                      {events.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                              {ev.studentName}
                            </p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {ev.stationName} · {ev.studentCode}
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
                      ))}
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
                            name={matchedStudent.name}
                            size="sm"
                          />
                        ) : (
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D13B38]">
                            <ShieldAlert className="size-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                            {evt.studentName}
                          </p>
                          <p className="truncate text-[11px] text-[#64748B]">
                            {evt.stationName} · {evt.studentCode}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-[12px] font-medium text-[#475569] tabular-nums">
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

        {/* Division Quota Progress + Popover Member Drilldown */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardIconHeader icon={<Users className="size-4" />} title="Class Attendance" />
              <button
                type="button"
                onClick={() => setActivePage('students')}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2D73DB] hover:underline"
              >
                Directory <ArrowUpRight className="size-3.5" />
              </button>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3.5 pt-4">
            {classStats.map((cg) => (
              <div key={cg.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-medium text-[#0F172A]">{cg.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#64748B] tabular-nums">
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
                              <span className="truncate text-[12px] font-medium text-[#0F172A]">
                                {m.name}
                              </span>
                              <Badge
                                variant={
                                  m.presence === 'Check-In'
                                    ? 'success'
                                    : m.presence === 'Absent'
                                    ? 'destructive'
                                    : 'secondary'
                                }
                              >
                                {m.presence}
                              </Badge>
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
