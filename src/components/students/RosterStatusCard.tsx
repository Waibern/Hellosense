import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Clock3 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { resolveStudentAttendanceStatus } from '@/lib/attendanceMetrics';
import { cn } from '@/lib/utils';
import { LeaveRequest, Student } from '@/types/attendance';

interface RosterStatusCardProps {
  students: Student[];
  leaveRequests: LeaveRequest[];
}

export const RosterStatusCard: React.FC<RosterStatusCardProps> = ({
  students,
  leaveRequests,
}) => {
  const { tr } = useLanguage();
  const reducedMotion = Boolean(useReducedMotion());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const breakdown = useMemo(() => {
    let punctual = 0;
    let late = 0;
    let away = 0;

    for (const student of students) {
      const status = resolveStudentAttendanceStatus(student, leaveRequests);
      if (status === 'Punctual') punctual += 1;
      else if (status === 'Late Check-in') late += 1;
      else away += 1; // Excused (Izin), Sick Leave, or Alpha
    }

    const total = students.length || 1;
    return {
      total: students.length,
      punctual,
      late,
      away,
      punctualPct: Math.round((punctual / total) * 100),
      latePct: Math.round((late / total) * 100),
      awayPct: Math.round((away / total) * 100),
      presentCount: punctual + late,
    };
  }, [students, leaveRequests]);

  const segments = [
    {
      key: 'punctual',
      label: tr('Punctual', 'Tepat Waktu'),
      count: breakdown.punctual,
      pct: breakdown.punctualPct,
      color: '#0D8A5A',
    },
    {
      key: 'late',
      label: tr('Late', 'Terlambat'),
      count: breakdown.late,
      pct: breakdown.latePct,
      color: '#F59E0B',
    },
    {
      key: 'away',
      label: tr('Leave / Alpha', 'Izin / Alpha'),
      count: breakdown.away,
      pct: breakdown.awayPct,
      color: '#63A3F2',
    },
  ];

  const size = 84;
  const strokeWidth = 7.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeLen = 0;
  const ringSegments = segments.map((seg) => {
    const length =
      breakdown.total > 0 ? (seg.count / breakdown.total) * circumference : 0;
    const offset = -cumulativeLen;
    cumulativeLen += length;
    return { ...seg, length, offset };
  });

  const activeSeg = segments.find((s) => s.key === hoveredKey) ?? null;

  return (
    <section className="hs-card flex h-full flex-col justify-between p-5 sm:p-6">
      <CardIconHeader
        icon={<Clock3 className="h-4 w-4" />}
        title={tr("Today's Punctuality", 'Ketepatan Waktu Hari Ini')}
        subtitle={tr('Live arrival and leave split across roster', 'Pembagian kehadiran dan izin hari ini')}
      />

      <div className="mt-4 flex flex-col gap-4">
        <div>
          <div className="inline-flex items-start">
            <RollingNumber
              value={activeSeg ? activeSeg.count : breakdown.punctual}
              className="text-[34px] leading-none font-normal tracking-[-0.03em] text-[#0F172A]"
            />
            <span className="-mt-0.5 ml-1.5 inline-flex items-center rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
              {activeSeg ? activeSeg.pct : breakdown.punctualPct}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
            {activeSeg ? activeSeg.label : tr('Punctual arrivals today', 'Siswa tepat waktu hari ini')}
          </p>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="relative flex shrink-0 items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90"
              role="img"
              aria-label={`${breakdown.punctualPct}% punctual, ${breakdown.latePct}% late, ${breakdown.awayPct}% leave or alpha`}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#EEF2F7"
                strokeWidth={strokeWidth}
              />

              {ringSegments.map((seg) => {
                if (seg.length <= 0) return null;
                const dimmed = hoveredKey !== null && hoveredKey !== seg.key;
                return (
                  <motion.circle
                    key={seg.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeLinecap="butt"
                    strokeDasharray={`${seg.length} ${circumference}`}
                    initial={false}
                    animate={{
                      strokeDashoffset: seg.offset,
                      opacity: dimmed ? 0.28 : 1,
                    }}
                    transition={
                      reducedMotion
                        ? { duration: 0.14 }
                        : { type: 'spring', bounce: 0, duration: 0.5 }
                    }
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredKey(seg.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[14px] leading-none font-semibold text-[#0F172A] tabular-nums">
                {breakdown.presentCount}/{breakdown.total}
              </span>
              <span className="mt-0.5 text-[9.5px] font-medium tracking-[0.02em] text-[#64748B] uppercase">
                {tr('In', 'Hadir')}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {segments.map((seg) => {
              const isActive = hoveredKey === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onMouseEnter={() => setHoveredKey(seg.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(seg.key)}
                  onBlur={() => setHoveredKey(null)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-[10px] border px-2.5 py-1.5 text-left transition-colors',
                    isActive
                      ? 'border-[#0F172A]/20 bg-[#0F172A] text-white'
                      : 'border-[#E6EAF0] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#F1F5F9]'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span
                    className={cn(
                      'ml-1.5 shrink-0 text-[11px] font-semibold tabular-nums',
                      isActive ? 'text-white' : 'text-[#475569]'
                    )}
                  >
                    {seg.pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
