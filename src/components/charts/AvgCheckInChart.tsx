import React, { useMemo, useState } from 'react';
import { ChevronDown, ArrowDownToLine } from 'lucide-react';
import { MONTHLY_TRENDS_30D, MONTHLY_TRENDS_6M } from '@/data/seedData';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface AvgCheckInChartProps {
  avgCheckInLabel?: string;
  avgCheckOutLabel?: string;
}

export const AvgCheckInChart: React.FC<AvgCheckInChartProps> = ({
  avgCheckInLabel = '06:55 AM',
  avgCheckOutLabel = '03:09 PM',
}) => {
  const [range, setRange] = useState<'6m' | '30d'>('6m');

  const data = range === '6m' ? MONTHLY_TRENDS_6M : MONTHLY_TRENDS_30D;
  const defaultIdx = range === '6m' ? 4 : 3;
  const [activeIndex, setActiveIndex] = useState<number>(defaultIdx);

  const safeIdx = Math.min(activeIndex, data.length - 1);

  const [inTime, inPeriod] = avgCheckInLabel.split(' ');
  const [outTime, outPeriod] = avgCheckOutLabel.split(' ');

  const svgWidth = 360;
  const svgHeight = 148;
  const padLeft = 18;
  const padRight = 18;
  const padTop = 36;
  const padBottom = 26;

  const coords = useMemo(() => {
    const minVal = Math.min(...data.map((d) => d.avgCheckInMin)) - 12;
    const maxVal = Math.max(...data.map((d) => d.avgCheckInMin)) + 14;
    const plotW = svgWidth - padLeft - padRight;
    const plotH = svgHeight - padTop - padBottom;

    return data.map((point, idx) => {
      const x =
        data.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (data.length - 1)) * plotW;
      // Lower minutes (earlier arrival) sit slightly lower/higher consistently; invert so earlier arrival trends nicely upward or matches reference curve shape
      const norm = (maxVal - point.avgCheckInMin) / Math.max(1, maxVal - minVal);
      const y = padTop + (1 - norm) * plotH;
      return { ...point, x, y, idx };
    });
  }, [data]);

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const activePoint = coords[safeIdx];

  return (
    <section className="hs-card flex h-full flex-col justify-between p-5 sm:p-6">
      <CardIconHeader
        icon={<ArrowDownToLine className="h-4 w-4" />}
        title="Average Check-In/Out Time"
        subtitle="Monitor daily attendance and track overall student punctuality trends."
        rightSlot={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-[#475569] transition-colors hover:bg-[#F4F6FA] hover:text-[#0F172A]"
              >
                {range === '6m' ? 'Last 6 months' : 'Last 30 days'}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[144px]">
              <DropdownMenuItem
                onSelect={() => {
                  setRange('6m');
                  setActiveIndex(4);
                }}
                className={cn(range === '6m' && 'bg-[#EFF6FF] text-[#2D73DB]')}
              >
                Last 6 months
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  setRange('30d');
                  setActiveIndex(3);
                }}
                className={cn(range === '30d' && 'bg-[#EFF6FF] text-[#2D73DB]')}
              >
                Last 30 days
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <div className="mt-5 grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
        {/* Left Check-In / Check-Out Times */}
        <div className="space-y-4 sm:col-span-5">
          <div>
            <div className="flex items-baseline gap-1 text-[#0F172A]">
              <span className="text-[36px] leading-none font-normal tracking-[-0.03em] tabular-nums">
                {inTime}
              </span>
              <span className="text-[12px] font-medium uppercase tracking-wide text-[#0F172A]">
                {inPeriod}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              Avg. Monthly Check-In Time
            </p>
          </div>

          <div>
            <div className="flex items-baseline gap-1 text-[#0F172A]">
              <span className="text-[36px] leading-none font-normal tracking-[-0.03em] tabular-nums">
                {outTime}
              </span>
              <span className="text-[12px] font-medium uppercase tracking-wide text-[#0F172A]">
                {outPeriod}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              Avg. Monthly Check-Out Time
            </p>
          </div>
        </div>

        {/* Right Interactive Line Chart */}
        <div className="sm:col-span-7">
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="h-[148px] w-full"
              role="img"
              aria-label="Average monthly QR check-in trend line chart"
            >
              {/* Subtle horizontal baseline */}
              <line
                x1={padLeft}
                y1={svgHeight - padBottom}
                x2={svgWidth - padRight}
                y2={svgHeight - padBottom}
                stroke="#F1F5F9"
                strokeWidth="1"
              />

              {/* Active vertical guide */}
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

              {/* Smooth trend polyline */}
              <path
                d={pathD}
                fill="none"
                stroke="#7EB1EC"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data Points + Hit Targets */}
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
                      fontSize="11"
                      fontWeight={isSelected ? 600 : 500}
                      fill={isSelected ? '#2D73DB' : '#64748B'}
                    >
                      {pt.month}
                    </text>
                  </g>
                );
              })}

              {/* Floating Obsidian Pill Tooltip matching reference */}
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
                    fontSize="10.5"
                    fontWeight="600"
                    className="tabular-nums"
                  >
                    {activePoint.checkInLabel}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};
