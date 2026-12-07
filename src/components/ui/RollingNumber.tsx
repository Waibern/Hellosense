import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const REEL_DIGITS = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

export interface RollingDigitProps {
  value: string;
  reducedMotion?: boolean;
  animateOnMount?: boolean;
  duration?: number;
  spring?: boolean;
  className?: string;
}

/**
 * Single-step rolling digit with blur materialize (used by FullscreenClock
 * for crisp 1-second wall-clock ticks).
 */
export const RollingDigit: React.FC<RollingDigitProps> = ({
  value,
  reducedMotion: reducedMotionProp,
  animateOnMount = true,
  duration = 0.36,
  spring = true,
  className,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const reducedMotion = reducedMotionProp ?? prefersReduced;

  return (
    <span
      className={cn(
        'relative -my-[0.18em] inline-flex justify-center overflow-hidden py-[0.18em] tabular-nums [mask-image:linear-gradient(to_bottom,transparent_0%,black_13%,black_87%,transparent_100%)]',
        className
      )}
    >
      <span className="invisible select-none" aria-hidden="true">
        0
      </span>
      <AnimatePresence initial={animateOnMount}>
        <motion.span
          key={value}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : { y: '44%', opacity: 0, filter: 'blur(2.5px)' }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : { y: '0%', opacity: 1, filter: 'blur(0px)' }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : { y: '-44%', opacity: 0, filter: 'blur(2.5px)' }
          }
          transition={
            reducedMotion
              ? { duration: 0.14 }
              : spring
                ? { type: 'spring', bounce: 0, duration }
                : { duration, ease: [0.22, 1, 0.36, 1] }
          }
          className="absolute inset-0 flex items-center justify-center will-change-transform"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

interface OdometerDigitProps {
  digit: number;
  spinOffset: number;
  reducedMotion: boolean;
  animateOnMount: boolean;
  duration: number;
}

/**
 * True vertical odometer reel (0..9 x 2) that rolls smoothly through
 * intermediate numbers on page mount and on live value updates.
 */
const OdometerDigit: React.FC<OdometerDigitProps> = ({
  digit,
  spinOffset,
  reducedMotion,
  animateOnMount,
  duration,
}) => {
  const safeDigit = Number.isFinite(digit) ? Math.max(0, Math.min(9, digit)) : 0;
  const targetPos = 10 + safeDigit;
  const hasMountedRef = useRef(false);

  const [initialPos] = useState(() => {
    if (!animateOnMount) return targetPos;
    const spinSteps = 5 + (spinOffset % 4); // Roll through 5–8 intermediate digits
    return targetPos - spinSteps;
  });

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  const delay = !hasMountedRef.current && animateOnMount ? Math.min(spinOffset * 0.04, 0.16) : 0;

  return (
    <span className="relative -my-[0.075em] inline-flex h-[1.15em] items-center overflow-hidden tabular-nums [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_86%,transparent_100%)]">
      <span className="invisible leading-none select-none" aria-hidden="true">
        0
      </span>
      <motion.div
        initial={
          reducedMotion || !animateOnMount
            ? false
            : { y: `${-initialPos * 5}%`, filter: 'blur(2px)' }
        }
        animate={{ y: `${-targetPos * 5}%`, filter: 'blur(0px)' }}
        transition={
          reducedMotion
            ? { duration: 0.14 }
            : { duration, ease: [0.16, 1, 0.3, 1], delay }
        }
        className="absolute top-0 right-0 left-0 flex flex-col will-change-transform"
        aria-hidden="true"
      >
        {REEL_DIGITS.map((num, idx) => (
          <span
            key={idx}
            className="flex h-[1.15em] shrink-0 items-center justify-center leading-none"
          >
            {num}
          </span>
        ))}
      </motion.div>
    </span>
  );
};

export interface RollingNumberProps {
  value: string | number;
  suffix?: string;
  prefix?: string;
  animateOnMount?: boolean;
  duration?: number;
  className?: string;
}

/**
 * Renders a primary KPI numeric value using a real vertical odometer digit reel
 * so numbers roll smoothly through digits on page load and live updates.
 */
export const RollingNumber: React.FC<RollingNumberProps> = ({
  value,
  suffix,
  prefix,
  animateOnMount = true,
  duration = 1,
  className,
}) => {
  const reducedMotion = Boolean(useReducedMotion());
  const text = String(value);
  const tokens = text.split(/(\d+)/).filter(Boolean);
  let digitCounter = 0;

  return (
    <span
      className={cn('inline-flex items-baseline tabular-nums', className)}
      aria-label={`${prefix ?? ''}${text}${suffix ?? ''}`}
    >
      {prefix && (
        <span aria-hidden="true" className="select-none">
          {prefix}
        </span>
      )}
      <span aria-hidden="true" className="inline-flex items-center">
        {tokens.map((token, tokenIdx) => {
          if (!/^\d+$/.test(token)) {
            return (
              <span key={`sep-${tokenIdx}`} className="whitespace-pre">
                {token}
              </span>
            );
          }

          const digits = token.split('');
          return (
            <span key={`num-${tokenIdx}`} className="inline-flex items-center">
              {digits.map((digit, digitIdx) => {
                const offset = digitCounter;
                digitCounter += 1;
                return (
                  <OdometerDigit
                    key={`d-${tokenIdx}-${digits.length - digitIdx}`}
                    digit={Number(digit)}
                    spinOffset={offset}
                    reducedMotion={reducedMotion}
                    animateOnMount={animateOnMount}
                    duration={duration}
                  />
                );
              })}
            </span>
          );
        })}
      </span>
      {suffix && (
        <span aria-hidden="true" className="select-none">
          {suffix}
        </span>
      )}
    </span>
  );
};
