import React, { useMemo, useState } from 'react';
import { Gauge } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { computeWeekdayOnTimeRates } from '@/lib/supabaseMappers';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { RollingNumber } from '@/components/ui/RollingNumber';

interface OnTimeSparklineProps {
  onTimePercent?: number;
  deltaLabel?: string;
}

export const OnTimeSparkline: React.FC<OnTimeSparklineProps> = ({
  onTimePercent = 92,
  deltaLabel = '+2.3%',
}) => {
  const { tr } = useLanguage();
  const { historyRows } = useAttendance();
  const [hoveredIdx, setHoveredIdx] = useState<number>(4); // Friday default highlight
  const weekdaySeries = useMemo(
    () => computeWeekdayOnTimeRates(historyRows),
    [historyRows]
  );

  const width = 230;
  const height = 98;
  const padX = 12;
  const padTop = 18;
  const padBottom = 22;

  const { points, linePath, areaPath } = useMemo(() => {
    const min = 0;
    const max = 100;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const pts = weekdaySeries.map((d, i) => {
      const x = padX + (i / Math.max(1, weekdaySeries.length - 1)) * plotW;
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
  }, [weekdaySeries]);

  return (
    <Card className="flex h-full flex-col justify-between">
      <CardHeader>
        <CardIconHeader
          icon={<Gauge />}
          title={tr('On-Time Rate', 'Tingkat Tepat Waktu')}
          subtitle={tr(
            'Measures how many check-ins happened on schedule',
            'Mengukur seberapa banyak check-in yang sesuai jadwal'
          )}
        />
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-end pt-3">
        <div className="flex items-start">
          <div className="inline-flex items-start">
            <RollingNumber
              value={onTimePercent}
              suffix="%"
              className="apple-display text-[34px] font-normal text-foreground"
            />
            <span className="-mt-0.5 ml-1.5 inline-flex items-center rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background tabular-nums">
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
                    fontSize="10.5"
                    fontWeight={isSelected ? 600 : 400}
                    fill={isSelected ? '#2D73DB' : '#64748B'}
                  >
                    {pt.day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </CardContent>
    </Card>
  );
};
