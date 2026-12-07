import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RollingDigit } from '@/components/ui/RollingNumber';
import { cn } from '@/lib/utils';

const CLOCK_FORMAT_STORAGE_KEY = 'hs-fullscreen-clock-24h';

function readInitial24HourPref(): boolean {
  try {
    return window.localStorage.getItem(CLOCK_FORMAT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export interface FullscreenClockProps {
  className?: string;
}

/**
 * Apple Lock-Screen / StandBy-inspired timepiece for the fullscreen QR display:
 * optical-sized numerals, size-specific tracking, spring digit transitions,
 * translucent material surface, and click-to-toggle 12h/24h formatting.
 */
export const FullscreenClock: React.FC<FullscreenClockProps> = ({ className }) => {
  const reducedMotion = Boolean(useReducedMotion());
  const [now, setNow] = useState<Date>(() => new Date());
  const [is24Hour, setIs24Hour] = useState<boolean>(readInitial24HourPref);

  useEffect(() => {
    let timerId: number | undefined;

    const scheduleNextTick = () => {
      const current = new Date();
      setNow(current);
      const msUntilNextSecond = 1000 - current.getMilliseconds() + 12;
      timerId = window.setTimeout(scheduleNextTick, msUntilNextSecond);
    };

    scheduleNextTick();
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, []);

  const toggleFormat = () => {
    setIs24Hour((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(CLOCK_FORMAT_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return next;
    });
  };

  const hours24 = now.getHours();
  const displayHour = is24Hour ? hours24 : hours24 % 12 || 12;
  const hourStr = is24Hour ? String(displayHour).padStart(2, '0') : String(displayHour);
  const minuteStr = String(now.getMinutes()).padStart(2, '0');
  const secondStr = String(now.getSeconds()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';

  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(now);

  const spokenTime = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: !is24Hour,
  });

  const hourDigits = hourStr.split('');

  return (
    <motion.button
      type="button"
      onClick={toggleFormat}
      aria-label={`${dateLabel}, ${spokenTime}. Click to switch between 12-hour and 24-hour clock.`}
      title={is24Hour ? 'Switch to 12-hour clock' : 'Switch to 24-hour clock'}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.96, y: 8, filter: 'blur(8px)' }
      }
      animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
      transition={
        reducedMotion
          ? { duration: 0.18 }
          : { type: 'spring', bounce: 0, duration: 0.44 }
      }
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      className={cn(
        'hs-glass-surface hs-glass-interactive group flex flex-col items-start rounded-[26px] px-5 py-3.5 text-left select-none focus-visible:ring-2 focus-visible:ring-[#2D73DB] focus-visible:outline-none sm:px-7 sm:py-4',
        className
      )}
    >
      <span className="sr-only">
        {dateLabel}, {spokenTime}
      </span>

      {/* Date eyebrow: small text with positive tracking for crisp legibility */}
      <span
        aria-hidden="true"
        className="text-[12px] leading-snug font-medium tracking-[0.02em] text-[#0F172A]/70 sm:text-[13.5px]"
      >
        {dateLabel}
      </span>

      {/* Primary Time Lockup: large optical numerals + aligned AM/PM & seconds stack */}
      <div
        aria-hidden="true"
        className="mt-1.5 flex items-stretch justify-start gap-2.5 sm:gap-3"
      >
        <div
          className="flex items-center text-[clamp(2.4rem,5.2vw,4rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-[#0F172A] tabular-nums"
          style={{
            fontOpticalSizing: 'auto',
            fontFeatureSettings: "'tnum' on, 'lnum' on",
          }}
        >
          <span className="inline-flex items-center">
            {hourDigits.map((digit, idx) => (
              <RollingDigit
                key={`h-${hourDigits.length - idx}`}
                value={digit}
                reducedMotion={reducedMotion}
                animateOnMount={false}
                duration={0.36}
                spring
              />
            ))}
          </span>

          <span className="relative -top-[0.06em] mx-[0.03em] font-normal text-[#0F172A]/35">
            :
          </span>

          <span className="inline-flex items-center">
            <RollingDigit
              value={minuteStr[0]}
              reducedMotion={reducedMotion}
              animateOnMount={false}
              duration={0.36}
              spring
            />
            <RollingDigit
              value={minuteStr[1]}
              reducedMotion={reducedMotion}
              animateOnMount={false}
              duration={0.36}
              spring
            />
          </span>
        </div>

        {/* Cap-height to baseline secondary stack: AM/PM or 24H over rolling seconds */}
        <div className="flex flex-col items-start justify-between py-[0.16em]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={is24Hour ? '24H' : period}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -2 }}
              transition={{ duration: 0.16 }}
              className="text-[11px] leading-none font-semibold tracking-[0.06em] text-[#0F172A]/55 uppercase sm:text-[12.5px]"
            >
              {is24Hour ? '24H' : period}
            </motion.span>
          </AnimatePresence>

          <div
            className="flex items-center text-[clamp(1.1rem,2vw,1.5rem)] leading-none font-medium tracking-[-0.015em] text-[#0F172A]/60 tabular-nums"
            style={{
              fontOpticalSizing: 'auto',
              fontFeatureSettings: "'tnum' on, 'lnum' on",
            }}
          >
            <RollingDigit
              value={secondStr[0]}
              reducedMotion={reducedMotion}
              animateOnMount={false}
              duration={0.36}
              spring
            />
            <RollingDigit
              value={secondStr[1]}
              reducedMotion={reducedMotion}
              animateOnMount={false}
              duration={0.36}
              spring
            />
          </div>
        </div>
      </div>
    </motion.button>
  );
};
