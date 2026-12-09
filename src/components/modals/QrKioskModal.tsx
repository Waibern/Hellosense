import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, RefreshCw, ShieldAlert, Smartphone } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Badge } from '@/components/ui/badge';
import { mintGateQrPayload } from '@/services/kioskService';
import { buildDemoQrPayload } from '@/data/demoDataset';
import { cn } from '@/lib/utils';

export const QrKioskModal: React.FC = () => {
  const { kioskOpen, setKioskOpen, students, stations, events, isDemoMode } = useAttendance();
  const activeStation = stations[0];
  const isOnline = activeStation?.status !== 'Offline';
  const isDynamic = activeStation?.qrMode !== 'Static Poster';
  const intervalTotal = activeStation?.refreshIntervalSec || 5;

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [secondsLeft, setSecondsLeft] = useState(intervalTotal);
  const [nonce, setNonce] = useState('HS-LOADING');
  const [qrPayload, setQrPayload] = useState('');
  const [mintError, setMintError] = useState<string | null>(null);

  const refreshSignedQr = useCallback(async () => {
    if (!kioskOpen || !isOnline) {
      setQrPayload('');
      return;
    }
    if (isDemoMode) {
      const demo = buildDemoQrPayload(activeStation);
      setNonce(demo.token);
      setQrPayload(JSON.stringify(demo));
      setMintError(null);
      return;
    }
    try {
      const signed = await mintGateQrPayload();
      setNonce(signed.token);
      setQrPayload(JSON.stringify(signed));
      setMintError(null);
    } catch (err) {
      setQrPayload('');
      setMintError(err instanceof Error ? err.message : 'Unable to sign gate QR');
    }
  }, [kioskOpen, isOnline, isDemoMode, activeStation]);

  useEffect(() => {
    if (!kioskOpen) return;
    let cancelled = false;
    setSecondsLeft(intervalTotal);
    (async () => {
      if (cancelled) return;
      await refreshSignedQr();
    })();
    return () => {
      cancelled = true;
    };
  }, [kioskOpen, intervalTotal, activeStation?.qrMode, isOnline, refreshSignedQr]);

  useEffect(() => {
    if (!kioskOpen) return;
    const id = setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      if (isDynamic && isOnline) {
        setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [kioskOpen, isDynamic, isOnline]);

  useEffect(() => {
    if (kioskOpen && isDynamic && isOnline && secondsLeft === 0) {
      setSecondsLeft(intervalTotal);
      void refreshSignedQr();
    }
  }, [kioskOpen, isDynamic, isOnline, secondsLeft, intervalTotal, refreshSignedQr]);

  const handleManualRotate = () => {
    setSecondsLeft(intervalTotal);
    void refreshSignedQr();
  };

  const recentEvents = events.slice(0, 6);
  const lastResult = recentEvents[0] ?? null;

  return (
    <DialogShell
      open={kioskOpen}
      onOpenChange={setKioskOpen}
      title="School Gate QR Display"
      description="Live HMAC-signed rotating gate QR code for the student mobile app."
      maxWidthClass="max-w-3xl"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="md:col-span-6">
          <div className="hs-insight-hero flex h-full min-h-[370px] flex-col justify-between p-5 text-white">
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium tracking-wider uppercase text-white/80">
                  {activeStation?.zone ?? 'Main Gate'}
                </p>
                <p className="truncate text-[14px] font-semibold text-white">
                  {activeStation?.name ?? 'Main Gate QR A1'}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium tabular-nums">
                {clock}
              </span>
            </div>

            <div className="relative z-10 my-4 flex flex-col items-center text-center">
              <div className="rounded-[20px] bg-white p-3.5 shadow-[0_12px_30px_rgba(15,23,42,0.22)]">
                {isOnline && qrPayload ? (
                  <QRCodeSVG
                    value={qrPayload}
                    size={156}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0F172A"
                  />
                ) : (
                  <div className="flex h-[156px] w-[156px] items-center justify-center px-3 text-center text-[12px] font-medium text-[#475569]">
                    {mintError || (isOnline ? 'Minting signed QR...' : 'Gate Offline')}
                  </div>
                )}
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

              {isDynamic && isOnline && (
                <div className="mt-2.5 h-1.5 w-44 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{
                      width: `${Math.max(6, (secondsLeft / intervalTotal) * 100)}%`,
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

        <div className="flex flex-col justify-between gap-4 md:col-span-6">
          <div className="rounded-[14px] border border-border bg-secondary/60 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">Active School Gate</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-foreground">
                {activeStation?.name ?? 'Main Gate QR A1'}
              </span>
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#0D8A5A]">
                {activeStation?.qrMode ?? 'Dynamic 5s'} · {activeStation?.status ?? 'Online'}
              </span>
            </div>
          </div>

          <div className="flex-1">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-foreground">
                Live Gate Scan Feed
              </p>
              <span className="text-[11px] text-muted-foreground">Realtime sync</span>
            </div>
            <div className="flex max-h-[260px] flex-col gap-2 overflow-y-auto pr-1">
              {recentEvents.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
                  Waiting for students to scan the gate QR code from the mobile app.
                </div>
              ) : (
                recentEvents.map((ev) => {
                  const matched = ev.studentId
                    ? students.find((s) => s.id === ev.studentId)
                    : undefined;
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-[14px] border border-border bg-card px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PortraitAvatar
                          seed={matched?.portraitSeed ?? 1}
                          gender={matched?.gender}
                          name={ev.studentName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-[#0F172A]">
                            {ev.studentName}
                          </p>
                          <p className="text-[11px] text-[#64748B] tabular-nums">
                            {ev.studentCode} · {ev.timeLabel}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={ev.result === 'Granted' ? 'softSuccess' : 'softDestructive'}
                        className="shrink-0"
                      >
                        {ev.result === 'Granted' ? 'Granted' : 'Denied'}
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </DialogShell>
  );
};
