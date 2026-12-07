import React from 'react';
import { Check, CheckCircle2, ClipboardList, X } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AttendanceInsightCardProps {
  onOpenLeaveTab?: () => void;
}

export const AttendanceInsightCard: React.FC<AttendanceInsightCardProps> = ({
  onOpenLeaveTab,
}) => {
  const { leaveRequests, updateLeaveStatus } = useAttendance();

  const pendingRequests = leaveRequests.filter(
    (lv) => lv.approvalStatus === 'Pending'
  );

  return (
    <section
      className="hs-insight-hero flex h-full flex-col justify-between p-5 text-white"
      aria-label="Action Queue"
    >
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 shrink-0 text-white/95" aria-hidden="true" />
          <h2 className="text-[15px] font-medium tracking-[-0.01em] whitespace-nowrap text-white">
            Action Queue
          </h2>
        </div>

        <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
          {pendingRequests.length} Pending
        </span>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="relative z-10 my-auto flex flex-col items-center justify-center rounded-[16px] bg-white/15 px-4 py-6 text-center backdrop-blur-xs">
          <CheckCircle2 className="mb-2 h-7 w-7 text-white" />
          <p className="text-[14px] font-semibold text-white">All Caught Up</p>
          <p className="mt-1 text-[12px] text-white/85">
            No pending sick or izin requests.
          </p>
        </div>
      ) : (
        <ScrollArea className="relative z-10 mt-2.5 h-[192px] pr-1">
          <div className="flex flex-col gap-2">
            {pendingRequests.map((lv) => {
              const isSick = lv.leaveType === 'Sick Leave';
              return (
                <div
                  key={lv.id}
                  title={lv.reason}
                  className="rounded-[14px] bg-white/95 p-2.5 text-[#0F172A] shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <PortraitAvatar
                        seed={lv.portraitSeed}
                        name={lv.studentName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold leading-tight text-[#0F172A]">
                          {lv.studentName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B] tabular-nums">
                          {lv.dateRange}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={isSick ? 'softDestructive' : 'cobalt'}
                      className="shrink-0"
                    >
                      {isSick ? 'Sick' : 'Izin'}
                    </Badge>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                      aria-label={`Approve ${lv.studentName}`}
                      className="h-7 flex-1 gap-1 bg-[#0D8A5A] px-2 text-[11px] font-semibold text-white hover:bg-[#0B734B] hover:text-white"
                    >
                      <Check className="h-3 w-3" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                      aria-label={`Decline ${lv.studentName}`}
                      className="h-7 flex-1 gap-1 border-[#FECACA] bg-[#FEF2F2] px-2 text-[11px] font-semibold text-[#D13B38] hover:border-[#D13B38] hover:bg-[#D13B38] hover:text-white"
                    >
                      <X className="h-3 w-3" />
                      Decline
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {onOpenLeaveTab && (
        <div className="relative z-10 mt-2 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenLeaveTab}
            className="h-auto p-0 text-[11px] font-medium text-white/90 hover:bg-transparent hover:text-white hover:underline"
          >
            View all leave requests
          </Button>
        </div>
      )}
    </section>
  );
};
