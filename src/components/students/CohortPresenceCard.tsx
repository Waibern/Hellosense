import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SlidersHorizontal, Users, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { AnimatedTooltip, type AnimatedTooltipItem } from '@/components/ui/AnimatedTooltip';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { cn } from '@/lib/utils';
import { ClassGroup, SchoolClass, Student } from '@/types/attendance';

interface CohortPresenceCardProps {
  students: Student[];
  classes: SchoolClass[];
  checkedInCount: number;
  atSchoolPct: number;
  onTimeRatePct: number;
  activeGroupFilter: 'All' | ClassGroup;
  onSelectGroup: (group: 'All' | ClassGroup) => void;
  onSelectStudent: (studentId: string) => void;
  onManageClasses?: () => void;
}

export const CohortPresenceCard: React.FC<CohortPresenceCardProps> = ({
  students,
  classes,
  checkedInCount,
  atSchoolPct,
  onTimeRatePct,
  activeGroupFilter,
  onSelectGroup,
  onSelectStudent,
  onManageClasses,
}) => {
  const { tr } = useLanguage();
  const reducedMotion = Boolean(useReducedMotion());
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const cohorts = useMemo(() => {
    const byClass = new Map<string, Student[]>();
    for (const st of students) {
      const list = byClass.get(st.classGroup);
      if (list) list.push(st);
      else byClass.set(st.classGroup, [st]);
    }
    const raw = classes.map((cls, idx) => {
      const members = byClass.get(cls.name) ?? [];
      let present = 0;
      for (const s of members) {
        if (s.presence === 'Check-In') present += 1;
      }
      const total = members.length;
      return {
        group: cls.name,
        short: cls.shortLabel,
        idx,
        total,
        present,
        members,
      };
    });
    const maxTotal = Math.max(...raw.map((c) => c.total), 1);
    return { items: raw, maxTotal };
  }, [students, classes]);

  const featuredTooltipItems = useMemo<AnimatedTooltipItem[]>(() => {
    const pool =
      activeGroupFilter === 'All'
        ? students
        : students.filter((s) => s.classGroup === activeGroupFilter);
    return pool.slice(0, 5).map((st) => ({
      id: st.id,
      name: st.name,
      designation: `${st.classGroup} · ${st.status}`,
      portraitSeed: st.portraitSeed,
      gender: st.gender,
    }));
  }, [students, activeGroupFilter]);

  const activeIdx = useMemo(() => {
    if (!cohorts.items.length) return 0;
    if (hoveredIdx !== null && hoveredIdx < cohorts.items.length) return hoveredIdx;
    if (activeGroupFilter !== 'All') {
      const idx = cohorts.items.findIndex((c) => c.group === activeGroupFilter);
      if (idx !== -1) return idx;
    }
    let best = 0;
    cohorts.items.forEach((c, idx) => {
      if (c.total > cohorts.items[best].total) best = idx;
    });
    return best;
  }, [hoveredIdx, activeGroupFilter, cohorts.items]);

  const activeCohort = cohorts.items[activeIdx];
  const colCount = Math.max(cohorts.items.length, 1);

  return (
    <section className="hs-card flex h-full flex-col justify-between p-5 sm:p-6">
      <CardIconHeader
        icon={<Users className="h-4 w-4" />}
        title={tr('Enrolled Students', 'Siswa Terdaftar')}
        subtitle={tr(
          'Click any class cohort column to filter the roster below.',
          'Klik kolom kelas untuk memfilter daftar siswa di bawah.'
        )}
        size="lg"
        rightSlot={
          <div className="flex items-center gap-1.5">
            {activeGroupFilter !== 'All' ? (
              <button
                type="button"
                onClick={() => onSelectGroup('All')}
                className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11.5px] font-medium text-[#2D73DB] transition-transform hover:bg-[#DBEAFE] active:scale-[0.97]"
              >
                <span>{activeGroupFilter.replace('Grade ', 'G')}</span>
                <X className="h-3 w-3" />
              </button>
            ) : (
              <span className="inline-flex items-center rounded-full bg-[#F4F6FA] px-2.5 py-1 text-[11.5px] font-medium text-[#475569] tabular-nums">
                {checkedInCount} / {students.length} {tr('in', 'hadir')}
              </span>
            )}
            {onManageClasses && (
              <button
                type="button"
                onClick={onManageClasses}
                aria-label={tr('Manage classes', 'Kelola kelas')}
                title={tr('Add, modify, or delete classes', 'Tambah, ubah, atau hapus kelas')}
                className="inline-flex size-7 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#475569] transition-colors hover:border-[#2D73DB]/50 hover:text-[#2D73DB]"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            )}
          </div>
        }
      />

      <div className="mt-5 grid grid-cols-1 items-end gap-5 sm:grid-cols-12">
        {/* Left: Editorial KPI + Interactive Portrait Fan */}
        <div className="flex flex-col gap-4 sm:col-span-5">
          <div>
            <div className="inline-flex items-start">
              <RollingNumber
                value={students.length}
                className="text-[36px] leading-none font-normal tracking-[-0.03em] text-[#0F172A]"
              />
              <span className="-mt-0.5 ml-2 inline-flex items-center rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                {atSchoolPct}% {tr('in', 'hadir')}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
              {classes.length} {tr('Classes', 'Kelas')} · {onTimeRatePct}% {tr('punctual today', 'tepat waktu hari ini')}
            </p>
          </div>

          <div>
            <div className="flex items-center">
              <AnimatedTooltip
                items={featuredTooltipItems}
                onItemClick={(item) => onSelectStudent(String(item.id))}
              />
              {students.length > 5 && activeGroupFilter === 'All' && (
                <span className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F4F6FA] text-[11px] font-semibold text-[#475569] ring-2 ring-white tabular-nums">
                  +{students.length - 5}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              {tr('Hover or tap a portrait to inspect pass', 'Arahkan atau ketuk foto untuk melihat detail')}
            </p>
          </div>
        </div>

        {/* Right: Interactive Class Cohort Presence Columns */}
        <div className="sm:col-span-7">
          <div className="relative pt-7">
            {activeCohort && (
              <motion.div
                aria-live="polite"
                initial={false}
                animate={{
                  left: `${((activeIdx + 0.5) / colCount) * 100}%`,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : { type: 'spring', bounce: 0, duration: 0.32 }
                }
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2"
              >
                <div className="relative rounded-full bg-[#0F172A] px-2.5 py-1 text-[10px] font-medium whitespace-nowrap text-white shadow-sm tabular-nums">
                  {activeCohort.present}/{activeCohort.total} {tr('present', 'hadir')}
                  <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#0F172A]" />
                </div>
              </motion.div>
            )}

            <div
              className="grid h-[120px] items-end gap-2.5 border-b border-[#F1F5F9] pb-2"
              style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
            >
              {cohorts.items.map((cohort, idx) => {
                const isSelected = activeGroupFilter === cohort.group;
                const isHighlighted = idx === activeIdx;
                const totalHeightPct = Math.max(
                  24,
                  Math.round((cohort.total / cohorts.maxTotal) * 100)
                );
                const presentSharePct =
                  cohort.total > 0
                    ? Math.round((cohort.present / cohort.total) * 100)
                    : 0;

                return (
                  <motion.button
                    key={cohort.group}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={() =>
                      onSelectGroup(isSelected ? 'All' : cohort.group)
                    }
                    whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                    aria-pressed={isSelected}
                    aria-label={`${cohort.group}: ${cohort.present} of ${cohort.total} present`}
                    className="group flex h-full flex-col items-center justify-end focus-visible:outline-none"
                  >
                    <div
                      className={cn(
                        'relative flex w-full max-w-[38px] items-end overflow-hidden rounded-[11px] bg-[#F1F5F9] transition-shadow',
                        isSelected
                          ? 'ring-2 ring-[#2D73DB] ring-offset-2'
                          : isHighlighted
                            ? 'ring-1 ring-[#93C5FD]'
                            : ''
                      )}
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      <motion.div
                        initial={false}
                        animate={{ height: `${presentSharePct}%` }}
                        transition={
                          reducedMotion
                            ? { duration: 0.15 }
                            : { type: 'spring', bounce: 0, duration: 0.48 }
                        }
                        className={cn(
                          'w-full rounded-[11px]',
                          isSelected || isHighlighted
                            ? 'bg-gradient-to-t from-[#2D73DB] to-[#63A3F2]'
                            : 'bg-gradient-to-t from-[#6BA9F5] to-[#93C5FD] opacity-85 group-hover:opacity-100'
                        )}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <div
              className="mt-2 grid gap-2.5 text-center"
              style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
            >
              {cohorts.items.map((cohort, idx) => {
                const isSelected = activeGroupFilter === cohort.group;
                const isHighlighted = idx === activeIdx;
                return (
                  <span
                    key={cohort.group}
                    className={cn(
                      'truncate text-[10.5px] tracking-[0.01em] transition-colors',
                      isSelected || isHighlighted
                        ? 'font-semibold text-[#2D73DB]'
                        : 'font-normal text-[#64748B]'
                    )}
                  >
                    {cohort.short}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
