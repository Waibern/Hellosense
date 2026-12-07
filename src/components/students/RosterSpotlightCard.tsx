import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Plus, ScanLine, ShieldCheck, Sparkles } from 'lucide-react';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Student } from '@/types/attendance';

interface RosterSpotlightCardProps {
  students: Student[];
  onRestoreStudent: (studentId: string) => void;
  onQuickCheckIn: (studentCode: string) => void;
  onInspectStudent: (studentId: string) => void;
  onAddStudent: () => void;
}

export const RosterSpotlightCard: React.FC<RosterSpotlightCardProps> = ({
  students,
  onRestoreStudent,
  onQuickCheckIn,
  onInspectStudent,
  onAddStudent,
}) => {
  const reducedMotion = Boolean(useReducedMotion());

  const spotlightList = useMemo(() => {
    const suspended = students.filter((s) => s.accountStatus === 'Suspended');
    const absent = students.filter(
      (s) => s.accountStatus === 'Active' && s.presence === 'Absent'
    );
    const needsReview = students.filter(
      (s) =>
        s.accountStatus === 'Active' &&
        s.presence === 'Check-In' &&
        (s.status === 'Late Check-in' || s.recapStatus === 'Needs Review')
    );

    return [...suspended, ...absent, ...needsReview].slice(0, 4);
  }, [students]);

  return (
    <section
      className="hs-insight-hero flex h-full flex-col justify-between p-5 text-white"
      aria-label="Roster Attention"
    >
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-white/95" aria-hidden="true" />
          <h2 className="text-[14.5px] font-medium tracking-[-0.015em] whitespace-nowrap text-white">
            Roster Attention
          </h2>
        </div>

        <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
          {spotlightList.length} Flagged
        </span>
      </div>

      {spotlightList.length === 0 ? (
        <div className="relative z-10 my-auto flex flex-col items-center justify-center rounded-[16px] bg-white/15 px-4 py-6 text-center backdrop-blur-xs">
          <CheckCircle2 className="mb-2 h-7 w-7 text-white" />
          <p className="text-[14px] font-semibold text-white">Roster All Clear</p>
          <p className="mt-1 text-[12px] text-white/85">
            Every active student pass is verified.
          </p>
        </div>
      ) : (
        <ScrollArea className="relative z-10 mt-2.5 h-[176px] pr-1">
          <div className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {spotlightList.map((st) => {
                const isSuspended = st.accountStatus === 'Suspended';
                const isAbsent = !isSuspended && st.presence === 'Absent';

                return (
                  <motion.div
                    key={st.id}
                    layout={!reducedMotion}
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    transition={
                      reducedMotion
                        ? { duration: 0.14 }
                        : { type: 'spring', bounce: 0, duration: 0.3 }
                    }
                    className="rounded-[14px] bg-white/95 p-2.5 text-[#0F172A] shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectStudent(st.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left transition-opacity hover:opacity-80"
                      >
                        <PortraitAvatar
                          seed={st.portraitSeed}
                          name={st.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] leading-tight font-medium text-[#0F172A]">
                            {st.name}
                          </p>
                          <p className="mt-0.5 truncate text-[10.5px] font-normal text-[#64748B]">
                            {st.classGroup}
                          </p>
                        </div>
                      </button>

                      <Badge
                        variant={
                          isSuspended
                            ? 'softDestructive'
                            : isAbsent
                              ? 'warning'
                              : 'cobalt'
                        }
                        className="shrink-0"
                      >
                        {isSuspended
                          ? 'Suspended'
                          : isAbsent
                            ? st.status
                            : st.status === 'Late Check-in'
                              ? 'Late'
                              : 'Review'}
                      </Badge>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5">
                      {isSuspended ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onRestoreStudent(st.id)}
                          className="h-7 flex-1 gap-1 bg-[#0D8A5A] px-2 text-[11px] font-semibold text-white hover:bg-[#0B734B] hover:text-white active:scale-[0.97]"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Restore Pass
                        </Button>
                      ) : isAbsent ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onQuickCheckIn(st.studentCode)}
                          className="h-7 flex-1 gap-1 bg-[#2D73DB] px-2 text-[11px] font-semibold text-white hover:bg-[#1D4ED8] hover:text-white active:scale-[0.97]"
                        >
                          <ScanLine className="h-3 w-3" />
                          Check In
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onInspectStudent(st.id)}
                          className="h-7 flex-1 border-[#E6EAF0] bg-[#F8FAFC] px-2 text-[11px] font-semibold text-[#0F172A] hover:bg-[#EFF6FF] hover:text-[#2D73DB] active:scale-[0.97]"
                        >
                          Inspect Profile
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </ScrollArea>
      )}

      <div className="relative z-10 mt-2.5 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onAddStudent}
          className="h-auto p-0 text-[11px] font-medium text-white/90 hover:bg-transparent hover:text-white hover:underline"
        >
          <Plus className="h-3 w-3" />
          Enroll new student
        </Button>
      </div>
    </section>
  );
};
