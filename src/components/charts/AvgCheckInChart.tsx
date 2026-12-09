import React, { useMemo, useState } from 'react';
import { ArrowDownToLine, BellRing, ChevronDown } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { computeMonthlyCheckInTrends } from '@/lib/supabaseMappers';
import { formatAlphaCutoffLabel, formatBellCutoffLabel } from '@/lib/attendanceMetrics';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface AvgCheckInChartProps {
  avgCheckInLabel?: string;
  checkedInLabel?: string;
  className?: string;
}

const START_TIME_OPTIONS = [
  { label: '06:30 AM', min: 390 },
  { label: '06:45 AM', min: 405 },
  { label: '07:00 AM', min: 420 },
  { label: '07:15 AM', min: 435 },
  { label: '07:30 AM', min: 450 },
  { label: '08:00 AM', min: 480 },
  { label: '02:00 PM', min: 14 * 60 },
  { label: '03:00 PM', min: 15 * 60 },
  { label: '04:00 PM', min: 16 * 60 },
  { label: '05:00 PM', min: 17 * 60 },
];

const GRACE_OPTIONS = [0, 5, 10, 15];

const ALPHA_CUTOFF_OPTIONS = [
  { label: '10:00 AM', min: 10 * 60 },
  { label: '11:00 AM', min: 11 * 60 },
  { label: '12:00 PM', min: 12 * 60 },
  { label: '01:00 PM', min: 13 * 60 },
  { label: '02:00 PM', min: 14 * 60 },
  { label: '03:00 PM', min: 15 * 60 },
  { label: '04:00 PM', min: 16 * 60 },
  { label: '05:00 PM', min: 17 * 60 },
  { label: '06:00 PM', min: 18 * 60 },
  { label: '11:59 PM', min: 23 * 60 + 59 },
];

export const AvgCheckInChart: React.FC<AvgCheckInChartProps> = ({
  avgCheckInLabel = '06:53 AM',
  checkedInLabel,
  className,
}) => {
  const { bellSchedule, updateBellSchedule, historyRows } = useAttendance();
  const { tr } = useLanguage();
  const [range, setRange] = useState<'6m' | '30d' | '7d'>('7d');
  const [policyOpen, setPolicyOpen] = useState(false);
  const [draftStartMin, setDraftStartMin] = useState<number>(bellSchedule.startTimeMin);
  const [draftGrace, setDraftGrace] = useState<number>(bellSchedule.graceMinutes);
  const [draftAlphaMin, setDraftAlphaMin] = useState<number>(
    bellSchedule.alphaCutoffMin ?? 12 * 60
  );
  const [recalcToday, setRecalcToday] = useState(true);

  const data = useMemo(
    () => computeMonthlyCheckInTrends(historyRows, range),
    [historyRows, range]
  );
  const defaultIdx = Math.max(0, data.length - 1);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const safeIdx = data.length > 0 ? Math.min(activeIndex ?? defaultIdx, data.length - 1) : 0;
  const [inTime, inPeriod] = avgCheckInLabel.split(' ');
  const cutoffLabel = formatBellCutoffLabel(bellSchedule);
  const alphaCutoffLabel = formatAlphaCutoffLabel(bellSchedule);

  const svgWidth = 360;
  const svgHeight = 148;
  const padLeft = 18;
  const padRight = 18;
  const padTop = 36;
  const padBottom = 26;

  const coords = useMemo(() => {
    if (data.length === 0) return [];
    const minVal = Math.min(...data.map((d) => d.avgCheckInMin)) - 12;
    const maxVal = Math.max(...data.map((d) => d.avgCheckInMin)) + 14;
    const plotW = svgWidth - padLeft - padRight;
    const plotH = svgHeight - padTop - padBottom;

    return data.map((point, idx) => {
      const x =
        data.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (data.length - 1)) * plotW;
      const norm = (maxVal - point.avgCheckInMin) / Math.max(1, maxVal - minVal);
      const y = padTop + (1 - norm) * plotH;
      return { ...point, x, y, idx };
    });
  }, [data]);

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const activePoint = coords[safeIdx];

  const handleOpenPolicy = (open: boolean) => {
    setPolicyOpen(open);
    if (open) {
      setDraftStartMin(bellSchedule.startTimeMin);
      setDraftGrace(bellSchedule.graceMinutes);
      setDraftAlphaMin(bellSchedule.alphaCutoffMin ?? 12 * 60);
    }
  };

  return (
    <Card className={cn('flex h-full flex-col justify-between', className)}>
      <CardHeader>
        <CardIconHeader
          icon={<ArrowDownToLine />}
          title={tr('Average Check-In Time', 'Rata-rata Jam Check-In')}
          subtitle={tr(
            'Monitor daily arrival times and configure late bell cutoff.',
            'Pantau waktu kedatangan harian dan atur batas bel terlambat.'
          )}
          size="lg"
          rightSlot={
            <div className="flex items-center gap-1">
              <Popover open={policyOpen} onOpenChange={handleOpenPolicy}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={tr('Configure bell cutoff and late grace', 'Atur batas bel dan toleransi')}
                    className="apple-press inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-medium text-foreground tabular-nums transition-colors hover:border-primary/45 hover:text-primary"
                  >
                    <BellRing className="size-3 text-primary" />
                    <span>{tr('Cutoff', 'Batas')} {cutoffLabel}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 rounded-[20px] p-4">
                  <FieldGroup className="gap-3">
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">
                        {tr('Bell Schedule & Grace Policy', 'Jadwal Bel & Kebijakan Toleransi')}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tr(
                          'Scans after cutoff + grace are flagged as Late Check-in.',
                          'Pemindaian setelah batas + toleransi ditandai Terlambat.'
                        )}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Field>
                        <FieldLabel>{tr('Bell Start', 'Jam Masuk')}</FieldLabel>
                        <Select
                          value={String(draftStartMin)}
                          onValueChange={(v) => setDraftStartMin(Number(v))}
                        >
                          <SelectTrigger className="h-8 text-[11.5px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {START_TIME_OPTIONS.map((opt) => (
                                <SelectItem key={opt.min} value={String(opt.min)}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel>{tr('Grace Window', 'Toleransi')}</FieldLabel>
                        <Select
                          value={String(draftGrace)}
                          onValueChange={(v) => setDraftGrace(Number(v))}
                        >
                          <SelectTrigger className="h-8 text-[11.5px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {GRACE_OPTIONS.map((g) => (
                                <SelectItem key={g} value={String(g)}>
                                  +{g} {tr('mins', 'mnt')}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>

                    <Field>
                      <FieldLabel>
                        {tr('Auto-Alpha Cutoff (No QR / Leave)', 'Batas Auto-Alpha (Tanpa QR / Izin)')}
                      </FieldLabel>
                      <Select
                        value={String(draftAlphaMin)}
                        onValueChange={(v) => setDraftAlphaMin(Number(v))}
                      >
                        <SelectTrigger className="h-8 text-[11.5px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {ALPHA_CUTOFF_OPTIONS.map((opt) => (
                              <SelectItem key={opt.min} value={String(opt.min)}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>

                    <div className="flex items-center justify-between rounded-[12px] border border-border bg-secondary/60 px-2.5 py-2">
                      <span className="text-[11.5px] font-medium text-foreground">
                        {tr("Re-evaluate today's logs", 'Evaluasi ulang log hari ini')}
                      </span>
                      <Switch
                        checked={recalcToday}
                        onCheckedChange={setRecalcToday}
                        aria-label="Re-evaluate today's check-ins"
                      />
                    </div>

                    <div className="flex justify-end gap-1.5 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setPolicyOpen(false)}
                      >
                        {tr('Cancel', 'Batal')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          updateBellSchedule(
                            {
                              startTimeMin: draftStartMin,
                              graceMinutes: draftGrace,
                              alphaCutoffMin: draftAlphaMin,
                            },
                            recalcToday
                          );
                          setPolicyOpen(false);
                        }}
                      >
                        {tr('Apply Policy', 'Terapkan Kebijakan')}
                      </Button>
                    </div>
                  </FieldGroup>
                </PopoverContent>
              </Popover>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="apple-press inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    {range === '6m'
                      ? tr('6M', '6B')
                      : range === '30d'
                        ? tr('30D', '30H')
                        : tr('7D', '7H')}
                    <ChevronDown className="size-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[144px]">
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onSelect={() => {
                        setRange('6m');
                        setActiveIndex(4);
                      }}
                      className={cn(range === '6m' && 'bg-accent text-accent-foreground')}
                    >
                      {tr('Last 6 months', '6 bulan terakhir')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        setRange('30d');
                        setActiveIndex(3);
                      }}
                      className={cn(range === '30d' && 'bg-accent text-accent-foreground')}
                    >
                      {tr('Last 30 days', '30 hari terakhir')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        setRange('7d');
                        setActiveIndex(6);
                      }}
                      className={cn(range === '7d' && 'bg-accent text-accent-foreground')}
                    >
                      {tr('Last 7 days', '7 hari terakhir')}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        />
      </CardHeader>

      <CardContent className="pt-4">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
          <div className="flex flex-col gap-4 sm:col-span-5">
          <div>
            <div className="flex items-baseline gap-1 text-[#0F172A]">
              <RollingNumber
                value={inTime}
                className="text-[34px] leading-none font-normal tracking-[-0.03em]"
              />
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#0F172A]">
                {inPeriod}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
              {range === '7d'
                ? tr('Avg. 7-Day Check-In Time', 'Rata-rata Check-In 7 Hari')
                : range === '30d'
                  ? tr('Avg. 30-Day Check-In Time', 'Rata-rata Check-In 30 Hari')
                  : tr('Avg. Monthly Check-In Time', 'Rata-rata Jam Check-In Bulanan')}
            </p>
          </div>

          {checkedInLabel ? (
            <div>
              <div className="flex items-baseline gap-1.5 text-[#0F172A]">
                <RollingNumber
                  value={checkedInLabel}
                  className="text-[30px] leading-none font-normal tracking-[-0.03em]"
                />
              </div>
              <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
                {tr('Students Checked In', 'Siswa Hadir')} · {tr('Cutoff', 'Batas')} {cutoffLabel} · Alpha {alphaCutoffLabel}
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-baseline gap-1 text-[#0F172A]">
                <RollingNumber
                  value={cutoffLabel.split(' ')[0]}
                  className="text-[30px] leading-none font-normal tracking-[-0.03em]"
                />
                <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#0F172A]">
                  {cutoffLabel.split(' ')[1]}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
                {tr('On-Time Check-In Cutoff', 'Batas Check-In Tepat Waktu')}
              </p>
            </div>
          )}
        </div>

        <div className="sm:col-span-7">
          {coords.length === 0 ? (
            <div className="flex h-[148px] items-center justify-center rounded-[14px] border border-dashed border-border text-[12px] text-muted-foreground">
              {tr('No check-in trend history recorded yet', 'Belum ada riwayat tren check-in')}
            </div>
          ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="h-[148px] w-full"
              role="img"
              aria-label="Average monthly QR check-in trend line chart"
            >
              <line
                x1={padLeft}
                y1={svgHeight - padBottom}
                x2={svgWidth - padRight}
                y2={svgHeight - padBottom}
                stroke="#F1F5F9"
                strokeWidth="1"
              />

              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={16}
                  x2={activePoint.x}
                  y2={svgHeight - padBottom}
                  stroke="#DCE4EF"
                  strokeWidth="1.2"
                />
              )}

              <path
                d={pathD}
                fill="none"
                stroke="#7EB1EC"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {coords.map((pt) => {
                const isSelected = pt.idx === safeIdx;
                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setActiveIndex(pt.idx)}
                    onClick={() => setActiveIndex(pt.idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="7"
                        fill="rgba(45, 115, 219, 0.14)"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 4.2 : 3.4}
                      fill="#FFFFFF"
                      stroke={isSelected ? '#2D73DB' : '#6AA4EC'}
                      strokeWidth={isSelected ? 2.2 : 1.7}
                    />
                    <text
                      x={pt.x}
                      y={svgHeight - 6}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isSelected ? 500 : 400}
                      fill={isSelected ? '#2D73DB' : '#64748B'}
                    >
                      {pt.month}
                    </text>
                  </g>
                );
              })}

              {activePoint && (
                <g
                  transform={`translate(${Math.min(
                    Math.max(activePoint.x, 42),
                    svgWidth - 42
                  )}, ${Math.max(activePoint.y - 28, 12)})`}
                  className="pointer-events-none transition-all duration-150"
                >
                  <rect
                    x="-34"
                    y="-12"
                    width="68"
                    height="22"
                    rx="11"
                    fill="#0F172A"
                  />
                  <polygon points="-4,10 4,10 0,14" fill="#0F172A" />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="500"
                    className="tabular-nums"
                  >
                    {activePoint.checkInLabel}
                  </text>
                </g>
              )}
            </svg>
          </div>
          )}
        </div>
        </div>
      </CardContent>
    </Card>
  );
};
