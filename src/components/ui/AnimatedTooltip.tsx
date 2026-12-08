import React, { useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { cn } from '@/lib/utils';
import type { UserGender } from '@/types/attendance';

export interface AnimatedTooltipItem {
  id: number | string;
  name: string;
  designation: string;
  image?: string;
  portraitSeed?: number;
  gender?: UserGender;
}

interface AnimatedTooltipProps {
  items: AnimatedTooltipItem[];
  onItemClick?: (item: AnimatedTooltipItem) => void;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const AnimatedTooltip: React.FC<AnimatedTooltipProps> = ({
  items,
  onItemClick,
  className,
}) => {
  const reducedMotion = Boolean(useReducedMotion());
  const [hoveredId, setHoveredId] = useState<number | string | null>(null);
  const x = useMotionValue(0);

  const springConfig = { stiffness: 120, damping: 14 };
  const rotate = useSpring(useTransform(x, [-100, 100], [-36, 36]), springConfig);
  const translateX = useSpring(useTransform(x, [-100, 100], [-42, 42]), springConfig);

  const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const halfWidth = event.currentTarget.offsetWidth / 2;
    x.set(event.nativeEvent.offsetX - halfWidth);
  };

  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {items.map((item) => {
        const isHovered = hoveredId === item.id;

        return (
          <div key={item.id} className="group relative">
            <AnimatePresence mode="popLayout">
              {isHovered && (
                <motion.div
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 14, scale: 0.65 }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: {
                            type: 'spring',
                            stiffness: 280,
                            damping: 18,
                          },
                        }
                  }
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 10, scale: 0.7 }
                  }
                  style={
                    reducedMotion
                      ? undefined
                      : {
                          translateX,
                          rotate,
                          whiteSpace: 'nowrap',
                        }
                  }
                  className="pointer-events-none absolute -top-14 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center justify-center rounded-[12px] border border-white/10 bg-[#0F172A] px-3 py-1.5 text-xs shadow-[0_10px_28px_rgba(15,23,42,0.28)]"
                >
                  <div className="absolute inset-x-4 -bottom-px z-30 h-px bg-gradient-to-r from-transparent via-[#63A3F2] to-transparent" />
                  <div className="relative z-30 text-[12px] font-semibold whitespace-nowrap text-white">
                    {item.name}
                  </div>
                  <div className="text-[10.5px] font-normal whitespace-nowrap text-slate-300">
                    {item.designation}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              onMouseEnter={() => {
                x.set(0);
                setHoveredId(item.id);
              }}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => {
                x.set(0);
                setHoveredId(item.id);
              }}
              onBlur={() => setHoveredId(null)}
              onMouseMove={handleMouseMove}
              onClick={() => onItemClick?.(item)}
              whileHover={reducedMotion ? undefined : { y: -2, scale: 1.07 }}
              whileTap={reducedMotion ? undefined : { scale: 0.94 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
              aria-label={`${item.name} — ${item.designation}`}
              className="relative rounded-full ring-2 ring-white transition-shadow hover:z-20 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#2D73DB] focus-visible:outline-none"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-8 w-8 rounded-full object-cover object-top"
                />
              ) : item.portraitSeed !== undefined ? (
                <PortraitAvatar
                  seed={item.portraitSeed}
                  gender={item.gender}
                  name={item.name}
                  size="sm"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF6FF] text-[11px] font-semibold text-[#2D73DB]">
                  {getInitials(item.name)}
                </span>
              )}
            </motion.button>
          </div>
        );
      })}
    </div>
  );
};
