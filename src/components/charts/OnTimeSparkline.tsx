import React, { useMemo, useState } from 'react';
import { Gauge } from 'lucide-react';
import { WEEKDAY_ON_TIME } from '@/data/seedData';
import { CardIconHeader } from '@/components/ui/CardIconHeader';

interface OnTimeSparklineProps {
  onTimePercent?: number;
  deltaLabel?: string;
}

export const OnTimeSparkline: React.FC<OnTimeSparklineProps> = ({
  onTimePercent = 92,
  deltaLabel = '+2.3%',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number>(4); // Friday default highlight

  const width = 230;
  const height = 98;
  const padX = 12;
  const padTop = 18;
  const padBottom = 22;

  const { points, linePath, areaPath } = useMemo(() => {
    const min = 76;
    const max = 100;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const pts = WEEKDAY_ON_TIME.map((d, i) => {
      const x = padX + (i / (WEEKDAY_ON_TIME.length - 1)) * plotW;
      const y = padTop + ((max - d.rate) / (max - min)) * plotH;
      return { ...d, x, y, i };
    });

    // Smooth cubic path
    let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const cx = ((curr.x + next.x) / 2).toFixed(1);
      line += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    }

    const base = height - padBottom;
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${base} L ${pts[0].x.toFixed(1)} ${base} Z`;

    return { points: pts, linePath: line, areaPath: area };
  }, []);

  return (
    <section className="hs-card flex h-full flex-col justify-between p-5 sm:p-6">
      <CardIconHeader
        icon={<Gauge className="h-4 w-4" />}
        title="On-Time Rate"
        subtitle="Measures how many check-ins happened on schedule"
      />

      <div className="mt-4">
        <div className="flex items-start">
          <div className="inline-flex items-start">
            <span className="text-[38px] leading-none font-normal tracking-[-0.03em] text-[#0F172A] tabular-nums">
              {onTimePercent}%
            </span>
            <span className="-mt-0.5 ml-2 inline-flex items-center rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              {deltaLabel}
            </span>
          </div>
        </div>

        <div className="mt-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[98px] w-full"
            role="img"
            aria-label="Weekly on-time attendance rate sparkline"
          >
            <defs>
              <linearGradient id="sparkStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#E1C267" />
                <stop offset="45%" stopColor="#6DC48F" />
                <stop offset="100%" stopColor="#589BF0" />
              </linearGradient>
              <linearGradient id="sparkFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6DC48F" stopOpacity="0.24" />
                <stop offset="65%" stopColor="#589BF0" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            <path d={areaPath} fill="url(#sparkFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="url(#sparkStroke)"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {points.map((pt) => {
              const isSelected = pt.i === hoveredIdx;
              return (
                <g
                  key={`${pt.fullDay}-${pt.i}`}
                  onMouseEnter={() => setHoveredIdx(pt.i)}
                  onClick={() => setHoveredIdx(pt.i)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pt.x - 14}
                    y={0}
                    width="28"
                    height={height}
                    fill="transparent"
                  />
                  {isSelected && (
                    <>
                      <line
                        x1={pt.x}
                        y1={pt.y}
                        x2={pt.x}
                        y2={height - padBottom}
                        stroke="#DCE4EF"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="3.5"
                        fill="#FFFFFF"
                        stroke="#2D73DB"
                        strokeWidth="2"
                      />
                    </>
                  )}
                  <text
                    x={pt.x}
                    y={height - 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isSelected ? 700 : 500}
                    fill={isSelected ? '#2D73DB' : '#64748B'}
                  >
                    {pt.day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
};
