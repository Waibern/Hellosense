import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, RefreshCw, ShieldAlert, Smartphone } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Field, FieldLabel } from '@/components/ui/field';
import { QrScanEvent } from '@/types/attendance';
import { buildStationQrPayload, cn, generateRandomQrToken } from '@/lib/utils';

export const QrKioskModal: React.FC = () => {
  const { kioskOpen, setKioskOpen, students, stations, simulateQrScan } = useAttendance();
  const [selectedStationId, setSelectedStationId] = useState(stations[0]?.id ?? 'st-a1');
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [secondsLeft, setSecondsLeft] = useState(
    () => (stations.find((s) => s.id === (stations[0]?.id ?? 'st-a1'))?.refreshIntervalSec || 5)
  );
  const [nonce, setNonce] = useState(() => generateRandomQrToken('HS'));
  const [issuedAtMs, setIssuedAtMs] = useState(() => Date.now());
  const [lastResult, setLastResult] = useState<QrScanEvent | null>(null);

  const activeStation = stations.find((s) => s.id === selectedStationId) ?? stations[0];
  const isDynamic = activeStation?.qrMode !== 'Static Poster';
  const intervalTotal = activeStation?.refreshIntervalSec || 5;

  useEffect(() => {
    setSecondsLeft(intervalTotal);
    setNonce(generateRandomQrToken('HS'));
    setIssuedAtMs(Date.now());
  }, [intervalTotal, selectedStationId, activeStation?.qrMode]);

  useEffect(() => {
    if (!kioskOpen) return;
    const id = setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      if (isDynamic) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setNonce(generateRandomQrToken('HS'));
            setIssuedAtMs(Date.now());
            return intervalTotal;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [kioskOpen, isDynamic, intervalTotal]);

  const qrPayload = useMemo(() => {
    const expiresAt = new Date(issuedAtMs + intervalTotal * 1000).toISOString();
    return buildStationQrPayload(activeStation?.id ?? 'st-a1', nonce, expiresAt);
  }, [activeStation?.id, nonce, issuedAtMs, intervalTotal]);

  const triggerKioskScan = (studentCode: string) => {
    const evt = simulateQrScan({
      studentCode,
      stationId: selectedStationId,
      scanMethod: 'Mobile App',
    });
    if (evt) setLastResult(evt);
  };

  const handleManualRotate = () => {
    setNonce(generateRandomQrToken('HS'));
    setIssuedAtMs(Date.now());
    setSecondsLeft(intervalTotal);
  };

  return (
    <DialogShell
      open={kioskOpen}
      onOpenChange={setKioskOpen}
      title="School Gate QR Display"
      description="Live rotating gate QR code for the student React Native app to scan."
      maxWidthClass="max-w-3xl"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Left Simulated Classroom/Gate QR Screen */}
        <div className="md:col-span-6">
          <div className="hs-insight-hero flex h-full min-h-[370px] flex-col justify-between p-5 text-white">
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium tracking-wider uppercase text-white/80">
                  {activeStation?.zone}
                </p>
                <p className="truncate text-[14px] font-semibold text-white">
                  {activeStation?.name}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium tabular-nums">
                {clock}
              </span>
            </div>

            <div className="relative z-10 my-4 flex flex-col items-center text-center">
              <div className="rounded-[20px] bg-white p-3.5 shadow-[0_12px_30px_rgba(15,23,42,0.22)]">
                <QRCodeSVG
                  value={qrPayload}
                  size={156}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0F172A"
                />
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white">
                  {nonce}
                </span>
                {isDynamic ? (
                  <button
                    type="button"
                    onClick={handleManualRotate}
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white transition-colors hover:bg-white/25"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {secondsLeft}s
                  </button>
                ) : (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                    Static Poster
                  </span>
                )}
              </div>

              {isDynamic && (
                <div className="mt-2.5 h-1.5 w-44 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{
                      width: `${Math.max(
                        6,
                        (secondsLeft / intervalTotal) * 100
                      )}%`,
                    }}
                  />
                </div>
              )}
            </div>

            <div
              className={cn(
                'relative z-10 flex items-center justify-between gap-2 rounded-[14px] border px-3 py-2 text-[12px] backdrop-blur-sm transition-all duration-200',
                lastResult?.result === 'Granted'
                  ? 'border-[#A7F3D0]/50 bg-[#0D8A5A]/35 text-white'
                  : lastResult
                  ? 'border-[#FECACA]/50 bg-[#D13B38]/40 text-white'
                  : 'border-white/20 bg-white/10 text-white/90'
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                {lastResult?.result === 'Granted' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A7F3D0]" />
                ) : lastResult ? (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#FECACA]" />
                ) : (
                  <Smartphone className="h-4 w-4 shrink-0 text-white/85" />
                )}
                <span className="truncate font-medium">
                  {lastResult
                    ? `${lastResult.studentName} · ${lastResult.direction}`
                    : 'Scan with Student Mobile App'}
                </span>
              </div>
              <span className="shrink-0 text-[11px] text-white/80 tabular-nums">
                {lastResult ? lastResult.timeLabel : activeStation?.status}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls & Student Phone Scan Trigger */}
        <div className="flex flex-col justify-between gap-4 md:col-span-6">
          <Field>
            <FieldLabel htmlFor="kiosk-station-select">Station Screen Location</FieldLabel>
            <Select value={selectedStationId} onValueChange={setSelectedStationId}>
              <SelectTrigger
                id="kiosk-station-select"
                className="h-9 w-full rounded-[12px] text-[13px] font-medium"
              >
                <SelectValue placeholder="Select station" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {stations.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.name} · {st.qrMode} ({st.status})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <div className="flex-1">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-foreground">
                Simulate Student App Scan
              </p>
              <span className="text-[11px] text-muted-foreground">One-click demo</span>
            </div>
            <div className="flex max-h-[215px] flex-col gap-2 overflow-y-auto pr-1">
              {students.slice(0, 7).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => triggerKioskScan(st.studentCode)}
                  className="apple-press flex w-full items-center justify-between rounded-[14px] border border-border bg-card px-3 py-2 text-left transition-colors hover:border-primary/45 hover:bg-secondary/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PortraitAvatar seed={st.portraitSeed} name={st.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#0F172A]">
                        {st.name}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {st.classGroup} · {st.studentCode}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-medium text-[#2D73DB]">
                    Scan QR
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => triggerKioskScan('EXP-SCREENSHOT')}
            className="w-full border-[#FECACA] bg-[#FEF2F2] text-[12px] text-[#B91C1C] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
          >
            Test Expired QR Rejection
          </Button>
        </div>
      </div>
    </DialogShell>
  );
};
