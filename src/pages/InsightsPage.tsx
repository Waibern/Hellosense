import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  QrCode,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { computeCampusSnapshot } from '@/lib/attendanceMetrics';
import { NavPage } from '@/types/attendance';

const FORECAST_SERIES = [
  { day: 'Mon', onTime: 93, risk: 7 },
  { day: 'Tue', onTime: 95, risk: 5 },
  { day: 'Wed', onTime: 92, risk: 8 },
  { day: 'Thu', onTime: 90, risk: 10 },
  { day: 'Fri', onTime: 86, risk: 14 },
  { day: 'Sat', onTime: 89, risk: 11 },
  { day: 'Sun', onTime: 88, risk: 12 },
];

interface AnomalyCard {
  id: string;
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  zone: string;
  detail: string;
  actionText: string;
  targetPage: NavPage;
}

export const InsightsPage: React.FC = () => {
  const { students, stations, events, leaveRequests, setActivePage } = useAttendance();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const snapshot = useMemo(
    () => computeCampusSnapshot(students, leaveRequests, stations, events),
    [students, leaveRequests, stations, events]
  );

  const mainGate = stations[0];
  const lateStudentsCount = students.filter((s) => s.lateCountMonth > 0).length;

  const anomalies: AnomalyCard[] = useMemo(
    () => [
      {
        id: 'an-1',
        title: 'Morning Gate Check-In Pattern',
        severity: 'Medium',
        zone: mainGate?.name ?? 'Main Gate QR A1',
        detail: `Current campus punctuality is ${snapshot.onTimeRatePct}% with ${snapshot.absentCount} absent student${
          snapshot.absentCount === 1 ? '' : 's'
        } (${snapshot.alphaStudentsCount} alpha without sick/izin notice) and avg check-in at ${snapshot.avgCheckInLabel}.`,
        actionText: 'Inspect Attendance Log',
        targetPage: 'attendance',
      },
      {
        id: 'an-2',
        title: 'Dynamic QR Rotation Active',
        severity: mainGate?.status === 'Offline' ? 'High' : 'Low',
        zone: mainGate?.name ?? 'Main Gate QR A1',
        detail:
          mainGate?.status === 'Offline'
            ? `${mainGate.name} is currently paused. Re-enable the station so students can scan.`
            : `${mainGate?.name ?? 'Main Gate QR A1'} is online (${mainGate?.qrMode ?? 'Dynamic 5s'}) with ${mainGate?.latencyMs ?? 32}ms verify latency across ${snapshot.totalScansToday} scans today.`,
        actionText: 'Configure QR Gate',
        targetPage: 'stations',
      },
      {
        id: 'an-3',
        title: 'Cycle Attendance & Leave Overview',
        severity: snapshot.pendingLeavesCount > 0 ? 'Medium' : 'Low',
        zone: 'Attendance Recap',
        detail: `${snapshot.recap.attendanceRate}% cycle attendance across ${snapshot.totalStudents} students, with ${lateStudentsCount} late arrival records and ${snapshot.pendingLeavesCount} pending leave pass${
          snapshot.pendingLeavesCount === 1 ? '' : 'es'
        }.`,
        actionText: 'Review Attendance Recap',
        targetPage: 'recap',
      },
      {
        id: 'an-4',
        title: 'Denied & Blocked Scan Attempts',
        severity: snapshot.deniedCount > 0 ? 'High' : 'Low',
        zone: mainGate?.name ?? 'Main Gate QR A1',
        detail: `${snapshot.deniedCount} blocked scan attempt${
          snapshot.deniedCount === 1 ? '' : 's'
        } logged today. ${snapshot.suspendedStudents} student account${
          snapshot.suspendedStudents === 1 ? ' is' : 's are'
        } currently suspended.`,
        actionText: 'Manage Students',
        targetPage: 'students',
      },
    ],
    [mainGate, snapshot, lateStudentsCount]
  );

  const visibleAnomalies = anomalies.filter((a) => !dismissedIds.includes(a.id));

  return (
    <div className="space-y-5">
      {/* Top Forecast Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="hs-insight-hero flex flex-col justify-between p-6 text-white lg:col-span-4">
          <div className="relative z-10">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="text-[15px] font-medium">AI Attendance Forecast</span>
            </div>
            <div className="mt-5 text-[42px] leading-none font-normal tracking-[-0.03em] tabular-nums">
              {snapshot.riskPct}%
            </div>
            <p className="mt-1.5 text-[14px] font-medium text-white/95">
              Projected Absence Risk (Next 7 Days)
            </p>
            <p className="mt-3 text-[13px] leading-[1.6] text-white/90">
              Calculated from {snapshot.totalStudents} enrolled students ({snapshot.onTimeRatePct}% on-time rate) and {snapshot.pendingLeavesCount} pending leave request{snapshot.pendingLeavesCount === 1 ? '' : 's'}.
            </p>
          </div>
          <Button
            type="button"
            variant="white"
            size="sm"
            onClick={() => setActivePage('attendance')}
            className="relative z-10 mt-5 w-fit font-semibold text-[#1D4ED8]"
          >
            Back to Attendance
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </section>

        <Card className="p-5 sm:p-6 lg:col-span-8">
          <CardIconHeader
            icon={<TrendingUp className="h-4 w-4" />}
            title="7-Day Punctuality vs. Risk Trajectory"
            subtitle="Modeled on historical QR gate scan windows and weekday arrival patterns"
          />

          <div className="mt-4 h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={FORECAST_SERIES} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="onTimeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2D73DB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2D73DB" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E6EAF0',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="onTime"
                  name="On-Time %"
                  stroke="#2D73DB"
                  strokeWidth={2.2}
                  fill="url(#onTimeGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Detected Signals & Recommendations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[16px] font-semibold text-[#0F172A]">
            Detected Gate QR &amp; Student Signals
          </h2>
          {dismissedIds.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDismissedIds([])}
              className="text-[#2D73DB]"
            >
              Restore Dismissed ({dismissedIds.length})
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleAnomalies.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between p-5">
              <CardContent className="flex flex-1 flex-col justify-between p-0">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#E6EAF0] bg-[#F8FAFC] text-[#334155]">
                        {item.severity === 'High' ? (
                          <AlertTriangle className="h-4 w-4 text-[#D13B38]" />
                        ) : (
                          <QrCode className="h-4 w-4 text-[#2D73DB]" />
                        )}
                      </span>
                      <div>
                        <h3 className="text-[14px] font-semibold text-[#0F172A]">
                          {item.title}
                        </h3>
                        <p className="text-[12px] text-[#64748B]">{item.zone}</p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        item.severity === 'High'
                          ? 'destructive'
                          : item.severity === 'Medium'
                          ? 'warning'
                          : 'secondary'
                      }
                    >
                      {item.severity}
                    </Badge>
                  </div>

                  <p className="mt-3 text-[13px] leading-[1.55] text-[#475569]">
                    {item.detail}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#F1F5F9] pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActivePage(item.targetPage)}
                    className="h-auto p-0 font-semibold text-[#2D73DB] hover:bg-transparent hover:underline"
                  >
                    {item.actionText}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setDismissedIds((prev) => [...prev, item.id]);
                      toast.success('Insight marked as reviewed');
                    }}
                  >
                    <Check className="h-3 w-3" />
                    Acknowledge
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};
