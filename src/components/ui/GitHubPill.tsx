import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export const GITHUB_REPO_URL = 'https://github.com/Waibern/Hellosense';

interface GitHubPillProps {
  className?: string;
}

export const GitHubPill: React.FC<GitHubPillProps> = ({ className }) => {
  return (
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View HelloSense on GitHub"
      className={cn(
        'apple-press inline-flex items-center gap-2 rounded-full border border-[#E6EAF0] bg-white/95 px-3.5 py-2 text-[12px] font-medium text-[#0F172A] shadow-[0_6px_18px_rgba(15,23,42,0.08)] backdrop-blur-md transition-all hover:border-[#2D73DB]/50 hover:text-[#2D73DB]',
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-3.5 shrink-0 fill-current"
        aria-hidden="true"
      >
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
      <span>built in less than 4 days btw</span>
      <ArrowUpRight className="size-3.5 text-[#64748B]" aria-hidden="true" />
    </a>
  );
};
