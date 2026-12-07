import React from 'react';
import { AttendanceStatus, PresenceState, StationStatus, StudentStatus } from '@/types/attendance';
import { cn } from '@/lib/utils';

export const PresencePill: React.FC<{ presence: PresenceState; className?: string }> = ({
  presence,
  className,
}) => {
  const styles: Record<PresenceState, string> = {
    'Check-In': 'bg-[#0D8A5A] text-white',
    'Check-Out': 'bg-[#475569] text-white',
    Absent: 'bg-[#D13B38] text-white',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-tight tracking-[0.01em] whitespace-nowrap',
        styles[presence],
        className
      )}
    >
      {presence}
    </span>
  );
};

export const AttendanceStatusPill: React.FC<{
  status: AttendanceStatus;
  className?: string;
}> = ({ status, className }) => {
  const styles: Record<AttendanceStatus, string> = {
    'Late Check-in': 'bg-[#FDE047] text-[#422006]',
    Punctual: 'bg-[#0D8A5A] text-white',
    Excused: 'bg-[#2D73DB] text-white',
    'Sick Leave': 'bg-[#0F8F76] text-white',
    Alpha: 'bg-[#D13B38] text-white',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-[11.5px] font-medium leading-none whitespace-nowrap',
        styles[status],
        className
      )}
    >
      {status}
    </span>
  );
};

export const StudentStatusPill: React.FC<{ status: StudentStatus; className?: string }> = ({
  status,
  className,
}) => {
  const styles: Record<StudentStatus, string> = {
    Active: 'bg-[#0D8A5A] text-white',
    Suspended: 'bg-[#D13B38] text-white',
    Graduated: 'bg-[#F4F6FA] text-[#475569]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        styles[status],
        className
      )}
    >
      {status}
    </span>
  );
};

export const StationStatusPill: React.FC<{ status: StationStatus; className?: string }> = ({
  status,
  className,
}) => {
  const styles: Record<StationStatus, string> = {
    Online: 'bg-[#0D8A5A] text-white',
    Degraded: 'bg-[#FDE047] text-[#422006]',
    Offline: 'bg-[#D13B38] text-white',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        styles[status],
        className
      )}
    >
      {status}
    </span>
  );
};
