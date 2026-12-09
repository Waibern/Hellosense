import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  ArrowUpRight,
  Clock,
  Maximize2,
  Minimize2,
  Power,
  QrCode,
  RefreshCw,
  Settings2,
  ShieldAlert,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatStationStatusLabel } from '@/lib/i18n';
import { CardIconHeader } from '@/components/ui/CardIconHeader';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { StationStatusPill } from '@/components/ui/StatusPills';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Fog } from '@/components/ui/fog';
import { FullscreenClock } from '@/components/ui/FullscreenClock';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { QrStation } from '@/types/attendance';
import { mintGateQrPayload } from '@/services/kioskService';
import { buildDemoQrPayload } from '@/data/demoDataset';
import { computeGateThroughputSeries } from '@/lib/supabaseMappers';
import { cn } from '@/lib/utils';

const MODE_ORDER: QrStation['directionMode'][] = ['Entry Gate'];

const QR_MODES: QrStation['qrMode'][] = [
  'Dynamic 5s',
  'Kiosk Camera',
  'Static Poster',
];

const REFRESH_OPTIONS = [5, 10, 15, 30] as const;

export const StationsPage: React.FC = () => {
  const {
    stations,
    events,
    students,
    isDemoMode,
    toggleStationStatus,
    setStationMode,
    setStationQrMode,
    setStationRefreshInterval,
    setSelectedStudentId,
  } = useAttendance();
  const { language, tr } = useLanguage();

  const gate = stations[0];

  const [activeChartIdx, setActiveChartIdx] = useState<number>(1);
  const [nonce, setNonce] = useState<string>('HS-LOADING');
  const [gateQrPayload, setGateQrPayload] = useState<string>('');
  const [mintError, setMintError] = useState<string | null>(null);
  const intervalTotal = gate?.refreshIntervalSec || 5;
  const [secondsLeft, setSecondsLeft] = useState<number>(intervalTotal);
  const [fullscreenQr, setFullscreenQr] = useState(false);
  const enteredNativeFsRef = useRef(false);

  const isOnline = gate?.status !== 'Offline';
  const isDynamic = gate?.qrMode !== 'Static Poster';
  const stationEvents = useMemo(
    () => events.filter((e) => e.stationId === gate?.id),
    [events, gate?.id]
  );
  const throughputSeries = useMemo(
    () => computeGateThroughputSeries(stationEvents),
    [stationEvents]
  );
  const deniedCount = stationEvents.filter((e) => e.result !== 'Granted').length;
  const progressPct = Math.max(4, Math.round((secondsLeft / intervalTotal) * 100));

  const latestEvent = stationEvents[0] ?? null;
  const latestStudent = latestEvent?.studentId
    ? students.find((s) => s.id === latestEvent.studentId) ?? null
    : null;
  const recentHistory = stationEvents.slice(1, 5);

  const exitFullscreen = useCallback(() => {
    enteredNativeFsRef.current = false;
    setFullscreenQr(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const openFullscreen = useCallback(() => {
    setFullscreenQr(true);
    document.documentElement
      .requestFullscreen?.()
      .then(() => {
        enteredNativeFsRef.current = true;
      })
      .catch(() => {
        enteredNativeFsRef.current = false;
      });
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && enteredNativeFsRef.current) {
        enteredNativeFsRef.current = false;
        setFullscreenQr(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const refreshSignedQr = useCallback(async () => {
    if (!isOnline) {
      setGateQrPayload('');
      return;
    }
    if (isDemoMode) {
      const demo = buildDemoQrPayload(gate);
      setNonce(demo.token);
      setGateQrPayload(JSON.stringify(demo));
      setMintError(null);
      return;
    }
    try {
      const signed = await mintGateQrPayload();
      setNonce(signed.token);
      setGateQrPayload(JSON.stringify(signed));
      setMintError(null);
    } catch (err) {
      setGateQrPayload('');
      setMintError(err instanceof Error ? err.message : 'Unable to sign gate QR');
    }
  }, [isOnline, isDemoMode, gate]);

  useEffect(() => {
    let cancelled = false;
    setSecondsLeft(intervalTotal);
    (async () => {
      if (cancelled) return;
      await refreshSignedQr();
    })();
    return () => {
      cancelled = true;
    };
  }, [intervalTotal, gate?.qrMode, isOnline, refreshSignedQr]);

  useEffect(() => {
    if (!isOnline || !isDynamic) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isOnline, isDynamic]);

  useEffect(() => {
    if (isOnline && isDynamic && secondsLeft === 0) {
      setSecondsLeft(intervalTotal);
      void refreshSignedQr();
    }
  }, [secondsLeft, isOnline, isDynamic, intervalTotal, refreshSignedQr]);

  const rotateNow = () => {
    setSecondsLeft(intervalTotal);
    void refreshSignedQr();
  };

  const maxChartScans = Math.max(...throughputSeries.map((d) => d.scans), 1);

  if (!gate) return null;

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: 3-Column Bento — Gate Throughput, Verify Latency, Gate Display Hero */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <Card className="flex h-full flex-col justify-between lg:col-span-6">
          <CardHeader className="flex-row items-start justify-between gap-2">
            <CardIconHeader
              icon={<Activity />}
              title={tr('Gate QR Throughput', 'Trafik QR Gerbang')}
            />
            <Badge variant="outline">{tr('Today · 24h', 'Hari Ini · 24j')}</Badge>
          </CardHeader>

          <CardContent className="grid grid-cols-1 items-end gap-5 sm:grid-cols-12">
            <div className="flex flex-col gap-4 sm:col-span-5">
              <div>
                <div className="text-[36px] leading-none font-normal tracking-[-0.03em] text-[#0F172A] tabular-nums">
                  {gate.scansToday}
                </div>
                <p className="mt-1.5 text-[12px] text-[#64748B]">
                  {tr('Gate Scans Today', 'Pemindaian Gerbang Hari Ini')}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <div className="text-[18px] leading-none font-medium text-[#0D8A5A] tabular-nums">
                    {isOnline ? `${gate.scanSuccessRate}%` : '0%'}
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {tr('Success Rate', 'Tingkat Berhasil')}
                  </p>
                </div>
                <Separator orientation="vertical" className="h-7" />
                <div>
                  <div className="text-[18px] leading-none font-medium text-[#D13B38] tabular-nums">
                    {deniedCount}
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">{tr('Denied', 'Ditolak')}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:col-span-7">
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span>{tr('Scans per hour (WIB)', 'Jumlah scan per jam (WIB)')}</span>
                {throughputSeries[activeChartIdx] && (
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {throughputSeries[activeChartIdx].windowLabel} ·{' '}
                    {throughputSeries[activeChartIdx].scans}{' '}
                    {tr('scans', 'scan')}
                  </span>
                )}
              </div>

              <div className="flex h-[126px] items-end gap-2">
                {throughputSeries.map((pt, idx) => {
                  const heightPct = Math.max(16, Math.round((pt.scans / maxChartScans) * 100));
                  const active = idx === activeChartIdx;
                  return (
                    <button
                      key={pt.hour}
                      type="button"
                      onClick={() => setActiveChartIdx(idx)}
                      aria-label={`${pt.windowLabel}: ${pt.scans} QR scans`}
                      className="group flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span
                        className={cn(
                          'text-[10.5px] font-medium tabular-nums transition-opacity',
                          active
                            ? 'text-[#0F172A] opacity-100'
                            : pt.scans > 0
                              ? 'text-[#64748B] opacity-80 group-hover:opacity-100'
                              : 'text-[#94A3B8] opacity-0 group-hover:opacity-100'
                        )}
                      >
                        {pt.scans}
                      </span>
                      <div className="flex h-[82px] w-full items-end">
                        <div
                          className={cn(
                            'w-full rounded-t-[8px] rounded-b-[4px] transition-all duration-200',
                            active
                              ? 'bg-[#2D73DB] shadow-[0_4px_12px_rgba(45,115,219,0.28)]'
                              : 'bg-[#E2E8F0] group-hover:bg-[#93C5FD]'
                          )}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span
                        className={cn(
                          'text-[10.5px] font-medium tabular-nums',
                          active ? 'text-[#2D73DB]' : 'text-[#64748B]'
                        )}
                      >
                        {pt.hour}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col justify-between lg:col-span-3">
          <CardHeader>
            <CardIconHeader icon={<QrCode className="h-4 w-4" />} title={tr('Verify Latency', 'Latensi Verifikasi')} />
            <div className="mt-4 flex items-center gap-2.5">
              <span className="text-[36px] leading-none font-normal tracking-[-0.03em] text-[#0F172A] tabular-nums">
                {isOnline ? `${gate.latencyMs}ms` : '—'}
              </span>
              <Badge variant={isOnline ? 'default' : 'secondary'}>
                {isOnline ? tr('Fast', 'Cepat') : tr('Paused', 'Dijeda')}
              </Badge>
            </div>
          </CardHeader>

          <CardContent>
            <div className="flex items-center justify-between text-[12px] text-[#64748B]">
              <span>{tr('HMAC Signing', 'Tanda Tangan HMAC')}</span>
              <span className="font-medium text-[#0F172A]">
                {mintError
                  ? tr('Error', 'Galat')
                  : isOnline
                    ? `${tr('Active', 'Aktif')} (${nonce})`
                    : tr('Paused', 'Dijeda')}
              </span>
            </div>
          </CardContent>
        </Card>

        <section className="hs-insight-hero flex h-full flex-col justify-between p-5 text-white sm:p-6 lg:col-span-3">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Maximize2 className="h-4 w-4 text-white/95" />
                <h2 className="text-[15px] font-medium text-white">
                  {tr('Gate Display', 'Tampilan Gerbang')}
                </h2>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium">
                {formatStationStatusLabel(language, gate.status)}
              </span>
            </div>

            <div className="mt-5">
              <div className="text-[18px] leading-tight font-medium tracking-[-0.02em] text-white">
                {gate.name}
              </div>
              <p className="mt-1 text-[12px] text-white/90">
                {gate.location} · {gate.qrMode}
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap gap-2">
            <Button size="sm" variant="white" onClick={openFullscreen}>
              <Maximize2 className="size-3.5" />
              {tr('Fullscreen QR', 'QR Layar Penuh')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => toggleStationStatus(gate.id)}
              className="border border-white/35 bg-white/15 text-white hover:bg-white/25 hover:text-white"
            >
              <Power className="size-3.5" />
              {isOnline ? tr('Pause', 'Jeda') : tr('Enable', 'Aktifkan')}
            </Button>
          </div>
        </section>
      </div>

      {/* Row 2: Click-to-Fullscreen Gate QR (5 cols) + Last Scanned & Gate Controls (7 cols) */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left (5 cols): Live Gate QR Display Card */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>{gate.name}</CardTitle>
              <CardDescription>{gate.location}</CardDescription>
            </div>
            <StationStatusPill status={gate.status} />
          </CardHeader>

          <CardContent className="flex flex-1 flex-col items-center justify-center py-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={openFullscreen}
                  aria-label="Open fullscreen centered QR code"
                  className="group relative flex flex-col items-center justify-center rounded-[24px] border border-[#E6EAF0] bg-[#F8FAFC] p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#93C5FD] hover:shadow-[0_14px_32px_rgba(45,115,219,0.14)] active:scale-[0.98]"
                >
                  {isOnline && gateQrPayload ? (
                    <QRCodeSVG
                      value={gateQrPayload}
                      size={208}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#0F172A"
                      className="rounded-[12px] bg-white p-2.5"
                    />
                  ) : (
                    <div className="flex h-[208px] w-[208px] flex-col items-center justify-center rounded-[12px] bg-white text-[#64748B]">
                      <Power className="mb-2 h-8 w-8 text-[#D13B38]" />
                      <span className="text-[13px] font-semibold text-[#0F172A]">
                        {mintError ? 'QR Signing Unavailable' : isOnline ? 'Minting Signed QR...' : 'Gate Paused'}
                      </span>
                      <span className="mt-0.5 text-[11px]">
                        {mintError || 'Click to view screen'}
                      </span>
                    </div>
                  )}

                  <span className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#64748B] transition-colors group-hover:text-[#2D73DB]">
                    <Maximize2 className="size-3.5" />
                    {tr('Click QR for Fullscreen', 'Klik QR untuk Layar Penuh')}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent>Open centered fullscreen display</TooltipContent>
            </Tooltip>

            <div className="mt-5 flex w-full max-w-[260px] flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{gate.qrMode}</Badge>
                {isDynamic && isOnline && (
                  <Button size="sm" variant="outline" onClick={rotateNow}>
                    <RefreshCw className="size-3.5 text-[#2D73DB]" />
                    <span className="tabular-nums">{secondsLeft}s</span>
                  </Button>
                )}
              </div>

              {isDynamic && isOnline && (
                <Progress
                  value={progressPct}
                  className="h-1.5"
                  indicatorClassName={
                    secondsLeft === intervalTotal
                      ? 'bg-[#2D73DB] transition-none'
                      : 'bg-[#2D73DB] transition-all duration-300 ease-linear'
                  }
                />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right (7 cols): Last Scanned (shadcn UI) + Gate Configuration */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Last Scanned Card with shadcn Card, Badge, Separator, Sheet & ScrollArea */}
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#2D73DB]">
                  <Clock className="size-4" />
                </span>
                <div>
                  <CardTitle>{tr('Last Scanned', 'Pemindaian Terakhir')}</CardTitle>
                  <CardDescription>
                    {tr(`Most recent student check-in at ${gate.name}`, `Check-in siswa terbaru di ${gate.name}`)}
                  </CardDescription>
                </div>
              </div>

              <Sheet>
                <SheetTrigger asChild>
                  <Button size="sm" variant="outline">
                    {tr('All Logs', 'Semua Log')} ({stationEvents.length})
                    <ArrowUpRight className="size-3.5" />
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>{gate.name} Scan History</SheetTitle>
                    <SheetDescription>
                      Chronological student mobile QR check-ins &amp; rejections.
                    </SheetDescription>
                  </SheetHeader>
                  <ScrollArea className="mt-4 flex-1 pr-3">
                    <div className="divide-y divide-[#F1F5F9]">
                      {stationEvents.map((ev) => {
                        const st = ev.studentId
                          ? students.find((s) => s.id === ev.studentId)
                          : null;
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              {st ? (
                                <PortraitAvatar seed={st.portraitSeed} gender={st.gender} name={st.name} size="sm" />
                              ) : (
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D13B38]">
                                  <ShieldAlert className="size-4" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                                  {ev.studentName}
                                </p>
                                <p className="truncate text-[11px] text-[#64748B]">
                                  {st ? st.classGroup : ev.studentCode} · {ev.scanMethod}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="text-[11px] text-[#64748B] tabular-nums">
                                {ev.timeLabel}
                              </span>
                              <Badge
                                variant={
                                  ev.result === 'Granted'
                                    ? ev.direction === 'Check-In'
                                      ? 'softSuccess'
                                      : 'secondary'
                                    : 'softDestructive'
                                }
                              >
                                {ev.result === 'Granted' ? ev.direction : 'Denied'}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </SheetContent>
              </Sheet>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {latestEvent ? (
                <div
                  role={latestStudent ? 'button' : undefined}
                  tabIndex={latestStudent ? 0 : undefined}
                  onClick={() => {
                    if (latestStudent) setSelectedStudentId(latestStudent.id);
                  }}
                  onKeyDown={(e) => {
                    if (latestStudent && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setSelectedStudentId(latestStudent.id);
                    }
                  }}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5 transition-colors',
                    latestStudent && 'cursor-pointer hover:border-[#93C5FD] hover:bg-[#EFF6FF]/40'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {latestStudent ? (
                      <PortraitAvatar
                        seed={latestStudent.portraitSeed}
                        gender={latestStudent.gender}
                        name={latestStudent.name}
                        size="lg"
                      />
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D13B38]">
                        <ShieldAlert className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-[#0F172A]">
                        {latestEvent.studentName}
                      </p>
                      <p className="truncate text-[12px] text-[#64748B]">
                        {latestStudent
                          ? latestStudent.classGroup
                          : latestEvent.result}{' '}
                        · <span className="tabular-nums">{latestEvent.timeLabel}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        latestEvent.result === 'Granted'
                          ? latestEvent.direction === 'Check-In'
                            ? 'success'
                            : 'secondary'
                          : 'destructive'
                      }
                    >
                      {latestEvent.result === 'Granted' ? latestEvent.direction : 'Denied'}
                    </Badge>
                    <Badge variant="outline">{latestEvent.scanMethod}</Badge>
                  </div>
                </div>
              ) : (
                <p className="text-[13px] text-[#64748B]">No scans recorded today.</p>
              )}

              {recentHistory.length > 0 && (
                <div>
                  <Separator className="mb-2.5" />
                  <div className="divide-y divide-[#F1F5F9]">
                    {recentHistory.map((ev) => {
                      const st = ev.studentId
                        ? students.find((s) => s.id === ev.studentId)
                        : null;
                      return (
                        <div
                          key={ev.id}
                          onClick={() => {
                            if (st) setSelectedStudentId(st.id);
                          }}
                          className={cn(
                            'flex items-center justify-between gap-3 py-2 text-[12.5px]',
                            st && 'cursor-pointer rounded-[8px] px-1.5 transition-colors hover:bg-[#F8FAFC]'
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {st ? (
                              <PortraitAvatar seed={st.portraitSeed} gender={st.gender} name={st.name} size="sm" />
                            ) : (
                              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D13B38]">
                                <ShieldAlert className="size-3.5" />
                              </span>
                            )}
                            <span className="truncate font-medium text-[#0F172A]">
                              {ev.studentName}
                            </span>
                            <span className="hidden text-[11px] text-[#64748B] sm:inline">
                              {st ? st.classGroup : ev.studentCode}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[11px] text-[#64748B] tabular-nums">
                              {ev.timeLabel}
                            </span>
                            <Badge
                              variant={
                                ev.result === 'Granted'
                                  ? ev.direction === 'Check-In'
                                    ? 'softSuccess'
                                    : 'secondary'
                                  : 'softDestructive'
                              }
                            >
                              {ev.result === 'Granted' ? ev.direction : 'Denied'}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Gate Configuration Card */}
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#0F172A]">
                  <Settings2 className="size-4" />
                </span>
                <div>
                  <CardTitle>{tr('Gate Configuration', 'Konfigurasi Gerbang')}</CardTitle>
                  <CardDescription>
                    {tr('QR mode, rotation speed, and gate direction', 'Mode QR, kecepatan rotasi, dan arah gerbang')}
                  </CardDescription>
                </div>
              </div>

              <Switch
                checked={isOnline}
                aria-label="Toggle gate active"
                onCheckedChange={() => toggleStationStatus(gate.id)}
              />
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-[11.5px] font-medium text-[#64748B]">
                    QR Code Mode
                  </span>
                  <ToggleGroup
                    type="single"
                    value={gate.qrMode}
                    onValueChange={(v) => {
                      if (v) setStationQrMode(gate.id, v as QrStation['qrMode']);
                    }}
                    className="flex w-full [&>button]:flex-1"
                  >
                    {QR_MODES.map((qm) => (
                      <ToggleGroupItem key={qm} value={qm} className="px-2 text-[11px]">
                        {qm.replace(' Poster', '').replace(' Camera', '')}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11.5px] font-medium text-[#64748B]">
                    Rotation &amp; Direction
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={String(intervalTotal)}
                      disabled={!isDynamic}
                      onValueChange={(v) => setStationRefreshInterval(gate.id, Number(v))}
                    >
                      <SelectTrigger aria-label="QR refresh interval">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {REFRESH_OPTIONS.map((sec) => (
                            <SelectItem key={sec} value={String(sec)}>
                              Every {sec}s
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>

                    <Select
                      value={gate.directionMode}
                      onValueChange={(v) => setStationMode(gate.id, v as QrStation['directionMode'])}
                    >
                      <SelectTrigger aria-label="Gate direction mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {MODE_ORDER.map((mode) => (
                            <SelectItem key={mode} value={mode}>
                              Check-In Only ({mode})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bare Fullscreen QR Display: Fog Background + Clock + QR + Instruction + Last Check-In */}
      <Dialog
        open={fullscreenQr}
        onOpenChange={(open) => {
          if (!open) exitFullscreen();
        }}
      >
        <DialogContent
          variant="fullscreen"
          showCloseButton={false}
          className="p-0 sm:p-0"
        >
          <DialogTitle className="sr-only">
            {gate.name} Fullscreen QR Code
          </DialogTitle>
          <DialogDescription className="sr-only">
            Scan the QR code to record student attendance. Auto-refreshes every 5 seconds.
          </DialogDescription>

          <Fog
            density={1.3}
            light={0.42}
            className="flex min-h-full w-full flex-1 flex-col justify-between bg-[#F3F5F8] p-5 sm:p-8"
          >
            {/* Top Bar: Minimal Glass Exit (Right) */}
            <header className="flex w-full items-center justify-end gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={exitFullscreen}
                className="hs-glass-pill hs-glass-interactive border-white/85 bg-white/75 text-[#0F172A] hover:border-white hover:text-[#0F172A]"
              >
                <Minimize2 className="size-4" />
                Exit
              </Button>
            </header>

            {/* Center: Bare QR Code + Instruction */}
            <main className="flex flex-1 flex-col items-center justify-center gap-5 py-4 text-center">
              {isOnline && gateQrPayload ? (
                <div className="rounded-[24px] border border-[#E6EAF0] bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
                  <QRCodeSVG
                    value={gateQrPayload}
                    size={300}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0F172A"
                    className="aspect-square h-auto w-[220px] sm:w-[280px] md:w-[300px]"
                  />
                </div>
              ) : (
                <div className="flex h-[240px] w-[240px] flex-col items-center justify-center rounded-[24px] border border-[#FECACA] bg-[#FEF2F2] p-6 text-center sm:h-[280px] sm:w-[280px]">
                  <Power className="mb-3 h-10 w-10 text-[#D13B38]" />
                  <p className="text-[16px] font-semibold text-[#0F172A]">Gate Paused</p>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => toggleStationStatus(gate.id)}
                  >
                    Resume
                  </Button>
                </div>
              )}

              <p className="text-[15px] font-medium tracking-[-0.01em] text-[#0F172A] sm:text-[16px]">
                Scan with Student Mobile App to check in
              </p>
            </main>

            {/* Bottom: Large Apple-Design Clock (Left) + Last Check-In (Right) */}
            <footer className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row sm:items-end">
              <FullscreenClock />

              {latestEvent ? (
                <div className="hs-glass-pill flex flex-wrap items-center justify-center gap-2.5 rounded-full px-4 py-2 text-[13px]">
                  <span className="text-[#475569]">Last Check-In:</span>
                  {latestStudent && (
                    <PortraitAvatar
                      seed={latestStudent.portraitSeed}
                      gender={latestStudent.gender}
                      name={latestStudent.name}
                      size="sm"
                    />
                  )}
                  <span className="font-semibold text-[#0F172A]">
                    {latestEvent.studentName}
                  </span>
                  <span className="text-[12px] text-[#475569] tabular-nums">
                    {latestEvent.timeLabel}
                  </span>
                  <Badge
                    variant={
                      latestEvent.result === 'Granted'
                        ? latestEvent.direction === 'Check-In'
                          ? 'success'
                          : 'secondary'
                        : 'destructive'
                    }
                  >
                    {latestEvent.result === 'Granted' ? latestEvent.direction : 'Denied'}
                  </Badge>
                </div>
              ) : (
                <p className="hs-glass-pill rounded-full px-4 py-2 text-[13px] text-[#475569]">
                  Last Check-In: Waiting for scan
                </p>
              )}
            </footer>
          </Fog>
        </DialogContent>
      </Dialog>
    </div>
  );
};
