import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { cn } from '@/lib/utils';
import { StudentStatus } from '@/types/attendance';

interface GateEligibilityCardProps {
  totalStudents: number;
  activeStudents: number;
  suspendedStudents: number;
  pendingLeavesCount: number;
  activeStatusFilter: 'All' | StudentStatus;
  onToggleStatusFilter: (status: 'All' | StudentStatus) => void;
}

export const GateEligibilityCard: React.FC<GateEligibilityCardProps> = ({
  totalStudents,
  activeStudents,
  suspendedStudents,
  pendingLeavesCount,
  activeStatusFilter,
  onToggleStatusFilter,
}) => {
  const reducedMotion = Boolean(useReducedMotion());

  const activePct = totalStudents
    ? Math.round((activeStudents / totalStudents) * 100)
    : 0;
  const suspendedPct = totalStudents
    ? Math.round((suspendedStudents / totalStudents) * 100)
    : 0;

  // Precision SVG ring geometry
  const size = 84;
  const strokeWidth = 7.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const activeLength = (activePct / 100) * circumference;
  const suspendedLength =
    suspendedStudents > 0
      ? Math.max(8, (suspendedPct / 100) * circumference)
      : 0;

  return (
    <section className="hs-card flex h-full flex-col justify-between p-5 sm:p-6">
      <CardIconHeader
        icon={<ShieldCheck className="h-4 w-4" />}
        title="Gate Eligibility"
        subtitle="Mobile passes cleared for QR scan"
      />

      <div className="mt-4 flex flex-col gap-4">
        {/* Top KPI matching OnTimeSparkline typographic signature */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-start">
              <RollingNumber
                value={activeStudents}
                className="text-[34px] leading-none font-normal tracking-[-0.03em] text-[#0F172A]"
              />
              <span className="-mt-0.5 ml-1.5 inline-flex items-center rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                {activePct}%
              </span>
            </div>
            <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
              {pendingLeavesCount} pending leave pass{pendingLeavesCount === 1 ? '' : 'es'}
            </p>
          </div>
        </div>

        {/* Precision Ring + Tactile Filter Pills */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex shrink-0 items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90"
              role="img"
              aria-label={`${activePct}% active accounts, ${suspendedPct}% suspended`}
            >
              <defs>
                <linearGradient id="eligibilityEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0D8A5A" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>

              {/* Soft mist track */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#EEF2F7"
                strokeWidth={strokeWidth}
              />

              {/* Suspended arc segment (anchored at the tail of the ring) */}
              {suspendedLength > 0 && (
                <motion.circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#D13B38"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${suspendedLength} ${circumference}`}
                  initial={false}
                  animate={{
                    strokeDashoffset: -(circumference - suspendedLength),
                  }}
                  transition={
                    reducedMotion
                      ? { duration: 0.15 }
                      : { type: 'spring', bounce: 0, duration: 0.55 }
                  }
                />
              )}

              {/* Active arc segment */}
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="url(#eligibilityEmerald)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${circumference} ${circumference}`}
                initial={false}
                animate={{
                  strokeDashoffset: circumference - activeLength,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.15 }
                    : { type: 'spring', bounce: 0, duration: 0.6 }
                }
              />
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[14px] leading-none font-semibold text-[#0F172A] tabular-nums">
                {activeStudents}/{totalStudents}
              </span>
              <span className="mt-0.5 text-[9.5px] font-medium tracking-[0.02em] text-[#64748B] uppercase">
                Ready
              </span>
            </div>
          </div>

          {/* Interactive Status Filter Pills */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <motion.button
              type="button"
              onClick={() =>
                onToggleStatusFilter(
                  activeStatusFilter === 'Active' ? 'All' : 'Active'
                )
              }
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              aria-pressed={activeStatusFilter === 'Active'}
              className={cn(
                'flex w-full items-center justify-between rounded-[12px] border px-2.5 py-2 text-left transition-colors',
                activeStatusFilter === 'Active'
                  ? 'border-[#0D8A5A]/40 bg-[#ECFDF5]'
                  : 'border-[#E6EAF0] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
              )}
            >
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#0F172A]">
                <span className="size-2 rounded-full bg-[#0D8A5A]" />
                Active
              </span>
              <span className="text-[11.5px] font-semibold text-[#0D8A5A] tabular-nums">
                {activeStudents}
              </span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() =>
                onToggleStatusFilter(
                  activeStatusFilter === 'Suspended' ? 'All' : 'Suspended'
                )
              }
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              aria-pressed={activeStatusFilter === 'Suspended'}
              className={cn(
                'flex w-full items-center justify-between rounded-[12px] border px-2.5 py-2 text-left transition-colors',
                activeStatusFilter === 'Suspended'
                  ? 'border-[#D13B38]/40 bg-[#FEF2F2]'
                  : 'border-[#E6EAF0] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
              )}
            >
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#0F172A]">
                <span className="size-2 rounded-full bg-[#D13B38]" />
                Suspended
              </span>
              <span className="text-[11.5px] font-semibold text-[#D13B38] tabular-nums">
                {suspendedStudents}
              </span>
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
};
