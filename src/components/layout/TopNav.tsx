import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  TvMinimalPlay,
  Users,
  X,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { NavPage } from '@/types/attendance';
import { cn } from '@/lib/utils';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';

const NAV_ITEMS: { id: NavPage; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'students', label: 'Students', shortLabel: 'Students', icon: Users },
  { id: 'stations', label: 'QR Gate', shortLabel: 'Gate', icon: QrCode },
  { id: 'attendance', label: 'Attendance', shortLabel: 'Logs', icon: Clock },
  { id: 'recap', label: 'Recap', shortLabel: 'Recap', icon: FileSpreadsheet },
  { id: 'insights', label: 'AI Insights', shortLabel: 'AI', icon: Sparkles },
];

const MOBILE_DOCK_IDS: NavPage[] = ['dashboard', 'stations', 'attendance', 'students'];

export const TopNav: React.FC = () => {
  const {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    setScanModalOpen,
    setKioskOpen,
    events,
    unreadAlertsCount,
    clearUnreadAlerts,
    resetDemoData,
  } = useAttendance();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const recentAlerts = events.slice(0, 4);
  const mobileDockItems = MOBILE_DOCK_IDS.map(
    (id) => NAV_ITEMS.find((item) => item.id === id)!
  );

  const handleSelectPage = (page: NavPage) => {
    setActivePage(page);
    setMobileSheetOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F3F5F8]/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-2.5 px-4 sm:px-6 lg:px-8">
          {/* Brand Pill */}
          <button
            type="button"
            onClick={() => setActivePage('attendance')}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-[#E6EAF0] bg-white py-1.5 pr-4 pl-2 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all active:scale-[0.97] hover:shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
            aria-label="HireSense Home"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-[#0F172A] text-white">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.34 6.34l2.48 2.48M15.18 15.18l2.48 2.48M17.66 6.34l-2.48 2.48M8.82 15.18l-2.48 2.48" />
              </svg>
            </span>
            <span className="text-[12px] font-bold tracking-[0.06em] text-[#0F172A]">
              HIRESENSE
            </span>
          </button>

          {/* Desktop Center Pill Nav with smooth shared layoutId spring */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative rounded-full px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors xl:px-4',
                    isActive
                      ? 'text-[#0F172A]'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full border border-[#E6EAF0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Cluster */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Desktop/Tablet Quick Search Pill */}
            <label className="hidden items-center gap-2 rounded-full border border-[#E6EAF0] bg-white px-3.5 py-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)] focus-within:border-[#2D73DB] focus-within:ring-3 focus-within:ring-[#2D73DB]/15 md:flex">
              <Search className="size-4 shrink-0 text-[#64748B]" aria-hidden="true" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick search..."
                aria-label="Quick search students, classes, or QR stations"
                className="w-[125px] bg-transparent text-[13px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none xl:w-[175px]"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label="Clear search"
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </label>

            {/* Quick QR Scan Simulator Button */}
            <button
              type="button"
              onClick={() => setScanModalOpen(true)}
              title="Simulate QR Check-In Scan"
              aria-label="Simulate QR Check-In Scan"
              className="relative flex size-10 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#334155] shadow-[0_1px_4px_rgba(15,23,42,0.03)] transition-all active:scale-[0.95] hover:border-[#2D73DB]/40 hover:text-[#2D73DB]"
            >
              <ScanLine className="size-[18px]" />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-[#0D8A5A]" />
            </button>

            {/* Notification Bell (shadcn Popover) */}
            <Popover
              open={notificationsOpen}
              onOpenChange={(open) => {
                setNotificationsOpen(open);
                if (open) {
                  setProfileOpen(false);
                  clearUnreadAlerts();
                }
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="relative flex size-10 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#334155] shadow-[0_1px_4px_rgba(15,23,42,0.03)] transition-all active:scale-[0.95] hover:text-[#0F172A]"
                >
                  <Bell className="size-[18px]" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute top-2 right-2.5 size-2 rounded-full bg-[#D13B38] ring-2 ring-white" />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 rounded-[20px] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-[#0F172A]">
                    Recent QR Scans
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setActivePage('stations');
                    }}
                    className="text-[12px] font-medium text-[#2D73DB] hover:underline"
                  >
                    Open Gate QR
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {recentAlerts.map((evt) => (
                    <div
                      key={evt.id}
                      className="flex items-start gap-2.5 rounded-[12px] border border-[#F1F5F9] bg-[#F8FAFC] p-2.5"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full',
                          evt.result === 'Granted'
                            ? 'bg-[#ECFDF5] text-[#0D8A5A]'
                            : 'bg-[#FEF2F2] text-[#D13B38]'
                        )}
                      >
                        {evt.result === 'Granted' ? (
                          <QrCode className="size-3.5" />
                        ) : (
                          <ShieldAlert className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-[#0F172A]">
                          {evt.studentName} · {evt.direction}
                        </p>
                        <p className="truncate text-[11px] text-[#64748B]">
                          {evt.stationName} · {evt.studentCode}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                        {evt.timeLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Verified Admin Avatar + Menu (shadcn Popover) */}
            <Popover
              open={profileOpen}
              onOpenChange={(open) => {
                setProfileOpen(open);
                if (open) setNotificationsOpen(false);
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Account and workspace controls"
                  className="rounded-full transition-transform active:scale-[0.95] hover:scale-[1.03]"
                >
                  <PortraitAvatar seed={3} name="Rebecca Miller" size="md" verified />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 rounded-[20px] p-3">
                <div className="px-2 pb-2.5">
                  <p className="text-[13px] font-semibold text-[#0F172A]">Rebecca Miller</p>
                  <p className="text-[12px] text-[#64748B]">Academic Coordinator · Admin</p>
                </div>
                <Separator />
                <div className="mt-2 flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setKioskOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-[#0F172A] hover:bg-[#F4F6FA]"
                  >
                    <TvMinimalPlay className="size-4 text-[#2D73DB]" />
                    Launch QR Kiosk Display
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setScanModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-[#0F172A] hover:bg-[#F4F6FA]"
                  >
                    <ScanLine className="size-4 text-[#0D8A5A]" />
                    Simulate Mobile QR Scan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setActivePage('insights');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-[#0F172A] hover:bg-[#F4F6FA]"
                  >
                    <Sparkles className="size-4 text-[#2D73DB]" />
                    AI Risk Forecast
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      resetDemoData();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-[#D13B38] hover:bg-[#FEF2F2]"
                  >
                    <RotateCcw className="size-4" />
                    Reset Demo Data
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Mobile Sheet Menu Trigger (shadcn Sheet) */}
            <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="flex size-10 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#0F172A] shadow-[0_1px_4px_rgba(15,23,42,0.03)] transition-transform active:scale-[0.95] lg:hidden"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>

              <SheetContent className="max-w-xs justify-between p-5">
                <div className="flex flex-col gap-5">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2.5">
                      <span className="flex size-7 items-center justify-center rounded-full bg-[#0F172A] text-white">
                        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.34 6.34l2.48 2.48M15.18 15.18l2.48 2.48M17.66 6.34l-2.48 2.48M8.82 15.18l-2.48 2.48" />
                        </svg>
                      </span>
                      HIRESENSE
                    </SheetTitle>
                    <SheetDescription>
                      Student QR Attendance Navigation
                    </SheetDescription>
                  </SheetHeader>

                  {/* Search Field (16px touch-safe) */}
                  <label className="flex items-center gap-2 rounded-full border border-[#E6EAF0] bg-[#F8FAFC] px-3.5 py-2.5 focus-within:border-[#2D73DB] focus-within:bg-white">
                    <Search className="size-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                    <input
                      type="search"
                      enterKeyHint="search"
                      value={globalSearch}
                      onChange={(e) => setGlobalSearch(e.target.value)}
                      placeholder="Search students or classes..."
                      className="w-full bg-transparent text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
                    />
                    {globalSearch && (
                      <button
                        type="button"
                        onClick={() => setGlobalSearch('')}
                        aria-label="Clear search"
                        className="text-[#64748B]"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </label>

                  {/* Smooth Mobile Drawer Routes */}
                  <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectPage(item.id)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between rounded-[14px] px-3.5 py-2.5 text-left text-[14px] font-medium transition-all active:scale-[0.98]',
                            isActive
                              ? 'bg-[#2D73DB] text-white shadow-[0_6px_16px_rgba(45,115,219,0.28)]'
                              : 'text-[#0F172A] hover:bg-[#F4F6FA]'
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="size-4 shrink-0" />
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="size-1.5 rounded-full bg-white" />
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Drawer Quick QR Actions */}
                <div className="flex flex-col gap-2 pt-4">
                  <Separator className="mb-2" />
                  <Button
                    className="min-h-[44px] w-full"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setScanModalOpen(true);
                    }}
                  >
                    <ScanLine className="size-4" />
                    Simulate QR Scan
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-[44px] w-full"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setKioskOpen(true);
                    }}
                  >
                    <TvMinimalPlay className="size-4" />
                    QR Kiosk Display
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Smooth Floating Mobile Bottom Navbar Dock (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-[420px] -translate-x-1/2 items-center justify-between rounded-full border border-[#E6EAF0] bg-white/95 p-1.5 shadow-[0_12px_34px_rgba(15,23,42,0.12)] backdrop-blur-md lg:hidden"
      >
        {mobileDockItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-medium transition-colors active:scale-[0.95]',
                isActive ? 'text-white' : 'text-[#475569]'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  className="absolute inset-0 -z-10 rounded-full bg-[#2D73DB] shadow-[0_4px_12px_rgba(45,115,219,0.32)]"
                />
              )}
              <Icon className="size-4 shrink-0" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-label="More pages and search"
          className={cn(
            'relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-medium transition-colors active:scale-[0.95]',
            activePage === 'recap' || activePage === 'insights'
              ? 'text-white'
              : 'text-[#475569]'
          )}
        >
          {(activePage === 'recap' || activePage === 'insights') && (
            <motion.span
              layoutId="mobile-dock-pill"
              transition={{ type: 'spring', stiffness: 440, damping: 34 }}
              className="absolute inset-0 -z-10 rounded-full bg-[#2D73DB] shadow-[0_4px_12px_rgba(45,115,219,0.32)]"
            />
          )}
          <Menu className="size-4 shrink-0" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
};
