import React from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getAvatarTheme } from '@/lib/avatarThemes';
import { cn } from '@/lib/utils';
import type { UserGender } from '@/types/attendance';

interface PortraitAvatarProps {
  seed: number;
  gender?: UserGender;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  verified?: boolean;
  className?: string;
}

export const PortraitAvatar: React.FC<PortraitAvatarProps> = ({
  seed,
  gender,
  name,
  size = 'md',
  verified = false,
  className,
}) => {
  const theme = getAvatarTheme(seed, gender);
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

            {/* Female back hair / hijab layer */}
            {theme.gender === 'Female' && (theme.style === 'long' || theme.style === 'waves') && (
              <path
                d="M16 32c0-10.5 7-18 16-18s16 7.5 16 18v18H16V32z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Female' && theme.style === 'bob' && (
              <path
                d="M17 30c0-9.5 6.5-16 15-16s15 6.5 15 16v12H17V30z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Female' && theme.style === 'bun' && (
              <>
                <circle cx="32" cy="12" r="7" fill={theme.hair} />
                <path d="M18 30c0-8.8 6.3-15 14-15s14 6.2 14 15v8H18v-8z" fill={theme.hair} />
              </>
            )}
            {theme.gender === 'Female' && theme.style === 'hijab' && (
              <path
                d="M15 34c0-11.5 7.2-19.5 17-19.5S49 22.5 49 34v18H15V34z"
                fill={theme.hair}
              />
            )}

            {/* Shoulders / collar */}
            <path
              d="M11 64c2-11.5 10.5-17 21-17s19 5.5 21 17H11z"
              fill={theme.shirt}
            />
            {theme.gender === 'Male' && (
              <path
                d="M25.5 47.5 32 53l6.5-5.5"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.45"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Hijab drape over neck/chest */}
            {theme.gender === 'Female' && theme.style === 'hijab' ? (
              <path
                d="M18 40c3 8 8.5 13 14 13s11-5 14-13v13H18V40z"
                fill={theme.hair}
              />
            ) : (
              <rect x="27" y="38" width="10" height="11" rx="5" fill={theme.skin} />
            )}

            {/* Face */}
            <ellipse cx="32" cy="30" rx="11.5" ry="13.5" fill={theme.skin} />

            {/* Top hair / bangs / hijab framing */}
            {theme.gender === 'Male' && theme.style === 'short-fade' && (
              <path
                d="M20 28c0-8.5 5-14 12-14s12 5.5 12 14c-1.8-4.2-5.2-6-12-6s-10.2 1.8-12 6z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Male' && theme.style === 'side-part' && (
              <path
                d="M19.8 28.5c0.4-8.8 5.4-14.5 12.6-14.5 6.8 0 11.2 4.8 11.8 13-3.2-3.5-8.5-4.4-14.5-2.6-4.2 1.2-7.4 2.4-9.9 4.1z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Male' && theme.style === 'curly-crop' && (
              <path
                d="M20 27.5c-0.5-3.2 1.2-6.5 4-7.5 1.2-3.5 4.8-5.5 8-5.2 3.4-0.3 6.8 1.7 8 5.2 2.8 1 4.5 4.3 4 7.5-2.2-3-5.8-4.2-12-4.2s-9.8 1.2-12 4.2z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Male' && theme.style === 'buzz' && (
              <path
                d="M20.5 27c0.5-7 5-11.5 11.5-11.5S43 20 43.5 27c-2.2-3-5.8-4.4-11.5-4.4S22.7 24 20.5 27z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Male' && theme.style === 'quiff' && (
              <path
                d="M20 28c0-7.5 4-15 13-15.5 6.2-0.4 11 4.5 11 13.5-2.4-4-6.4-5.4-12.5-4.6-4.6 0.6-8.4 2.8-11.5 6.6z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Female' && theme.style === 'hijab' && (
              <path
                d="M19.5 31c0-9 5.2-15.5 12.5-15.5S44.5 22 44.5 31c-2.8-5.8-7.2-8.2-12.5-8.2S22.3 25.2 19.5 31z"
                fill={theme.hair}
              />
            )}
            {theme.gender === 'Female' && theme.style !== 'hijab' && (
              <path
                d="M20.2 28.5c0.6-7.5 5.6-12.5 11.8-12.5 6.2 0 11.2 5 11.8 12.5-2.8-3.8-6.4-5.3-11.8-5.3s-9 1.5-11.8 5.3z"
                fill={theme.hair}
              />
            )}

            {/* Facial features */}
            <circle cx="27.5" cy="30.5" r="1.25" fill="#1F2937" />
            <circle cx="36.5" cy="30.5" r="1.25" fill="#1F2937" />
            {theme.gender === 'Male' && (
              <>
                <path d="M25.5 27.6h4M34.5 27.6h4" stroke={theme.hair} strokeWidth="1.2" strokeLinecap="round" />
              </>
            )}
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
