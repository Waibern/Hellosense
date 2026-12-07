import React, { useState } from 'react';
import { QrCode, ScanLine, ShieldAlert, Smartphone } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { PresencePill } from '@/components/ui/StatusPills';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

export const QrScanModal: React.FC = () => {
  const {
    scanModalOpen,
    setScanModalOpen,
    students,
    stations,
    simulateQrScan,
  } = useAttendance();

  const activeStations = stations.filter((s) => s.status !== 'Offline');
  const [selectedStationId, setSelectedStationId] = useState<string>(
    activeStations[0]?.id ?? stations[0]?.id ?? 'st-a1'
  );
  const [customCode, setCustomCode] = useState('');
  const [direction, setDirection] = useState<'auto' | 'Check-In' | 'Check-Out'>('auto');
  const [pulsingId, setPulsingId] = useState<string | null>(null);

  const handleScan = (studentCode: string, key: string) => {
    setPulsingId(key);
    simulateQrScan({
      studentCode,
      stationId: selectedStationId,
      directionOverride: direction,
      scanMethod: 'Mobile App',
    });
    setTimeout(() => setPulsingId(null), 550);
  };

  return (
    <DialogShell
      open={scanModalOpen}
      onOpenChange={setScanModalOpen}
      title="Student QR Check-In Simulator"
      description="Simulate a student scanning the station QR code using their mobile app."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sim-station-select"
              className="mb-1.5 block text-[11px] font-medium text-[#64748B]"
            >
              Target QR Station
            </label>
            <Select value={selectedStationId} onValueChange={setSelectedStationId}>
              <SelectTrigger
                id="sim-station-select"
                className="h-9 w-full rounded-[12px] border-[#E6EAF0] bg-white text-[13px] font-medium text-[#0F172A]"
              >
                <SelectValue placeholder="Select station" />
              </SelectTrigger>
              <SelectContent>
                {stations.map((st) => (
                  <SelectItem key={st.id} value={st.id}>
                    {st.name} ({st.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-medium text-[#64748B]">
              Scan Direction Mode
            </span>
            <ToggleGroup
              type="single"
              value={direction}
              onValueChange={(val) => {
                if (val) setDirection(val as 'auto' | 'Check-In' | 'Check-Out');
              }}
              className="flex w-full [&>button]:flex-1"
            >
              <ToggleGroupItem value="auto" className="text-[12px]">
                Auto Toggle
              </ToggleGroupItem>
              <ToggleGroupItem value="Check-In" className="text-[12px]">
                Check-In
              </ToggleGroupItem>
              <ToggleGroupItem value="Check-Out" className="text-[12px]">
                Check-Out
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#0F172A]">
              Select Student to Simulate Mobile Scan
            </h3>
            <span className="text-[11.5px] text-[#64748B]">
              Updates Attendance, Dashboard &amp; Recap
            </span>
          </div>

          <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {students.map((st) => {
              const isPulsing = pulsingId === st.id;
              const isSuspended = st.accountStatus === 'Suspended';
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleScan(st.studentCode, st.id)}
                  className={cn(
                    'flex items-center justify-between rounded-[14px] border p-2.5 text-left transition-all',
                    isPulsing
                      ? 'scale-[0.98] border-[#2D73DB] bg-[#EFF6FF]'
                      : isSuspended
                      ? 'border-[#FECACA] bg-[#FEF2F2]/60 hover:border-[#D13B38]'
                      : 'border-[#E6EAF0] bg-white hover:border-[#93C5FD] hover:bg-[#F8FAFC]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PortraitAvatar seed={st.portraitSeed} name={st.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold text-[#0F172A]">
                          {st.name}
                        </span>
                        <PresencePill presence={st.presence} />
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                        <span>{st.classGroup}</span>
                        <span>· {st.studentCode}</span>
                        {isSuspended && (
                          <span className="font-semibold text-[#D13B38]">· Suspended</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4F6FA] text-[#2D73DB]">
                    {isSuspended ? (
                      <ShieldAlert className="h-4 w-4 text-[#D13B38]" />
                    ) : (
                      <Smartphone className="h-4 w-4" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F172A]">
              <QrCode className="h-3.5 w-3.5 text-[#2D73DB]" />
              Test Student ID or Expired QR
            </span>
            <button
              type="button"
              onClick={() => handleScan('EXP-SCREENSHOT', 'unknown')}
              className="text-[11.5px] font-medium text-[#D13B38] hover:underline"
            >
              Simulate Expired Screenshot
            </button>
          </div>
          <div className="flex gap-2">
            <Input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
              placeholder="STD2026101 or EXP-SCREENSHOT"
              aria-label="Student ID"
              className="flex-1 rounded-[12px] font-mono text-[13px]"
            />
            <Button
              type="button"
              onClick={() => handleScan(customCode || 'EXP-SCREENSHOT', 'custom')}
              className="h-9 gap-1.5 rounded-[12px] px-4 text-[13px]"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Verify Scan
            </Button>
          </div>
        </div>
      </div>
    </DialogShell>
  );
};
