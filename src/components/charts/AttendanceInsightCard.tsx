import React from 'react';
import { ArrowRight, Check, CheckCircle2, ClipboardList, X } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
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
  const { leaveRequests, updateLeaveStatus, setActivePage } = useAttendance();
  const { tr } = useLanguage();

  const pendingRequests = leaveRequests.filter(
    (lv) => lv.approvalStatus === 'Pending'
  );

  const handleOpenLeaves = () => {
    if (onOpenLeaveTab) {
      onOpenLeaveTab();
    } else {
      setActivePage('leaves');
    }
  };

  return (
    <section
      className="hs-insight-hero flex h-full flex-col justify-between p-5 text-white"
      aria-label="Leave Approval Queue"
    >
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="size-4 shrink-0 text-white/95" aria-hidden="true" />
          <h2 className="apple-heading text-[14.5px] font-medium whitespace-nowrap text-white">
            {tr('Leave Queue', 'Antrean Izin')}
          </h2>
        </div>

        <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
          {pendingRequests.length} {tr('Pending', 'Menunggu')}
        </span>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="relative z-10 my-auto flex flex-col items-center justify-center rounded-[16px] bg-white/15 px-4 py-6 text-center backdrop-blur-xs">
          <CheckCircle2 className="mb-2 size-7 text-white" />
          <p className="text-[14px] font-semibold text-white">{tr('All Caught Up', 'Semua Selesai')}</p>
          <p className="mt-1 text-[12px] text-white/85">
            {tr('No pending sick or excused leave requests.', 'Tidak ada pengajuan sakit atau izin yang menunggu.')}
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
                  className="rounded-[15px] bg-white/95 p-2.5 text-foreground shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <PortraitAvatar
                        seed={lv.portraitSeed}
                        gender={lv.gender}
                        name={lv.studentName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium leading-tight text-foreground">
                          {lv.studentName}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] font-normal text-muted-foreground tabular-nums">
                          {lv.dateRange}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={isSick ? 'softDestructive' : 'cobalt'}
                      className="shrink-0"
                    >
                      {isSick ? tr('Sick', 'Sakit') : tr('Excused', 'Izin')}
                    </Badge>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => updateLeaveStatus(lv.id, 'Approved')}
                      aria-label={tr(`Approve ${lv.studentName}`, `Setujui ${lv.studentName}`)}
                      className="h-7 flex-1 bg-[#0D8A5A] px-2 text-[11px] font-semibold text-white hover:bg-[#0B734B] hover:text-white"
                    >
                      <Check data-icon="inline-start" />
                      {tr('Approve', 'Setujui')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateLeaveStatus(lv.id, 'Declined')}
                      aria-label={tr(`Decline ${lv.studentName}`, `Tolak ${lv.studentName}`)}
                      className="h-7 flex-1 border-[#FECACA] bg-[#FEF2F2] px-2 text-[11px] font-semibold text-[#D13B38] hover:border-[#D13B38] hover:bg-[#D13B38] hover:text-white"
                    >
                      <X data-icon="inline-start" />
                      {tr('Decline', 'Tolak')}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}

      <div className="relative z-10 mt-2 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setActivePage('leaves')}
          className="h-auto p-0 text-[11px] font-medium text-white/90 hover:bg-transparent hover:text-white hover:underline"
        >
          {tr('Manage all leaves', 'Kelola semua izin')}
          <ArrowRight data-icon="inline-end" />
        </Button>
        {onOpenLeaveTab && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleOpenLeaves}
            className="h-auto p-0 text-[11px] font-medium text-white/85 hover:bg-transparent hover:text-white hover:underline"
          >
            {tr('View tab', 'Lihat tab')}
          </Button>
        )}
      </div>
    </section>
  );
};
