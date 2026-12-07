import React from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface PortraitAvatarProps {
  seed: number;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  verified?: boolean;
  className?: string;
}

const AVATAR_THEMES = [
  { bg: '#F2E7DF', skin: '#F3C7AE', hair: '#4A2C2A', shirt: '#3B4254', style: 'long' },
  { bg: '#E3ECF5', skin: '#E9BA9E', hair: '#1F2937', shirt: '#475569', style: 'short' },
  { bg: '#EFE6E3', skin: '#F5CDB6', hair: '#3B2322', shirt: '#1E293B', style: 'waves' },
  { bg: '#E7EEF0', skin: '#E7B69B', hair: '#5C3828', shirt: '#334155', style: 'bob' },
  { bg: '#E5ECF4', skin: '#D49A7A', hair: '#18181B', shirt: '#1E3A8A', style: 'short' },
  { bg: '#F0EAE2', skin: '#C68868', hair: '#1F1B24', shirt: '#0F766E', style: 'bun' },
  { bg: '#E9EEF2', skin: '#EBC2A8', hair: '#292524', shirt: '#374151', style: 'crop' },
  { bg: '#F3E9EC', skin: '#E8B89E', hair: '#432818', shirt: '#312E81', style: 'waves' },
  { bg: '#E6ECEA', skin: '#F0C5AB', hair: '#1E293B', shirt: '#0F172A', style: 'short' },
  { bg: '#EAEFF6', skin: '#E7B99D', hair: '#6B4226', shirt: '#334155', style: 'crop' },
];

export const PortraitAvatar: React.FC<PortraitAvatarProps> = ({
  seed,
  name,
  size = 'md',
  verified = false,
  className,
}) => {
  const theme = AVATAR_THEMES[Math.abs(seed - 1) % AVATAR_THEMES.length];
  const dims =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <div className={cn('relative inline-flex shrink-0 select-none', dims, className)}>
      <Avatar className="h-full w-full border border-[#E6EAF0]">
        <AvatarFallback className="bg-transparent p-0">
          <svg
            viewBox="0 0 64 64"
            className="h-full w-full object-cover"
            role="img"
            aria-label={name}
          >
        <rect width="64" height="64" rx="32" fill={theme.bg} />
        {/* Hair back layer for long/waves/bob */}
        {(theme.style === 'long' || theme.style === 'waves') && (
          <path
            d="M16 32c0-10.5 7-18 16-18s16 7.5 16 18v18H16V32z"
            fill={theme.hair}
          />
        )}
        {theme.style === 'bob' && (
          <path
            d="M17 30c0-9.5 6.5-16 15-16s15 6.5 15 16v12H17V30z"
            fill={theme.hair}
          />
        )}
        {theme.style === 'bun' && (
          <>
            <circle cx="32" cy="12" r="7" fill={theme.hair} />
            <path d="M18 30c0-8.8 6.3-15 14-15s14 6.2 14 15v8H18v-8z" fill={theme.hair} />
          </>
        )}
        {/* Shoulders / collar */}
        <path
          d="M11 64c2-11.5 10.5-17 21-17s19 5.5 21 17H11z"
          fill={theme.shirt}
        />
        {/* Neck */}
        <rect x="27" y="38" width="10" height="11" rx="5" fill={theme.skin} />
        {/* Face */}
        <ellipse cx="32" cy="30" rx="11.5" ry="13.5" fill={theme.skin} />
        {/* Hair top / bangs */}
        {theme.style === 'short' || theme.style === 'crop' ? (
          <path
            d="M20 28c0-8 5-13.5 12-13.5S44 20 44 28c-1.5-4-4.5-6.2-12-6.2S21.5 24 20 28z"
            fill={theme.hair}
          />
        ) : (
          <path
            d="M20.2 28.5c0.6-7.5 5.6-12.5 11.8-12.5 6.2 0 11.2 5 11.8 12.5-2.8-3.8-6.4-5.3-11.8-5.3s-9 1.5-11.8 5.3z"
            fill={theme.hair}
          />
        )}
        {/* Subtle facial features */}
        <circle cx="27.5" cy="30.5" r="1.25" fill="#1F2937" />
        <circle cx="36.5" cy="30.5" r="1.25" fill="#1F2937" />
            <path
              d="M28.5 36.2c1.1 1 2.2 1.4 3.5 1.4s2.4-0.4 3.5-1.4"
              fill="none"
              stroke="#9E624A"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </AvatarFallback>
      </Avatar>

      {verified && (
        <span
          className="absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2D73DB] text-white ring-2 ring-[#F3F5F8]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
            <path
              d="M2.8 6.2 5 8.4l4.2-4.6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
    </div>
  );
};
