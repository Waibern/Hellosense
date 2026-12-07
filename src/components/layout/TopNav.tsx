import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  ShieldAlert,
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
import { Badge } from '@/components/ui/badge';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';

const NAV_ITEMS: {
  id: NavPage;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'students', label: 'Students', shortLabel: 'Students', icon: Users },
  { id: 'stations', label: 'QR Gate', shortLabel: 'Gate', icon: QrCode },
  { id: 'attendance', label: 'Attendance', shortLabel: 'Logs', icon: Clock },
  { id: 'recap', label: 'Recap', shortLabel: 'Recap', icon: FileSpreadsheet },
  { id: 'leaves', label: 'Leave Requests', shortLabel: 'Leaves', icon: FileCheck2 },
];

const MOBILE_DOCK_IDS: NavPage[] = ['dashboard', 'stations', 'attendance', 'leaves'];

export const TopNav: React.FC = () => {
  const {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    setScanModalOpen,
    setKioskOpen,
    events,
    leaveRequests,
    unreadAlertsCount,
    clearUnreadAlerts,
    resetDemoData,
  } = useAttendance();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const recentAlerts = events.slice(0, 4);
  const pendingLeavesCount = leaveRequests.filter((lv) => lv.approvalStatus === 'Pending').length;
  const mobileDockItems = MOBILE_DOCK_IDS.map(
    (id) => NAV_ITEMS.find((item) => item.id === id)!
  );

  const handleSelectPage = (page: NavPage) => {
    setActivePage(page);
    setMobileSheetOpen(false);
  };

  return (
    <>
      <header className="hs-glass-chrome sticky top-0 z-40 border-b border-border/50 pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-2.5 px-4 sm:px-6 lg:px-8">
          {/* Brand Pill */}
          <button
            type="button"
            onClick={() => setActivePage('attendance')}
            className="apple-press inline-flex shrink-0 items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pr-4 pl-2 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
            aria-label="HelloSense Home"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.34 6.34l2.48 2.48M15.18 15.18l2.48 2.48M17.66 6.34l-2.48 2.48M8.82 15.18l-2.48 2.48" />
              </svg>
            </span>
            <span className="text-[11.5px] font-bold tracking-[0.06em] text-foreground">
              HELLOSENSE
            </span>
          </button>

          {/* Desktop Center Translucent Pill Nav with Apple Spring */}
          <nav
            aria-label="Primary navigation"
            className="hs-glass-pill hidden items-center gap-0.5 rounded-full p-1 lg:flex"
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
                    'apple-press relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors xl:px-3.5',
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
                      className="absolute inset-0 -z-10 rounded-full border border-border/80 bg-card shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
                    />
                  )}
                  <span>{item.label}</span>
                  {item.id === 'leaves' && pendingLeavesCount > 0 && (
                    <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                      {pendingLeavesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Cluster */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Desktop/Tablet Quick Search Pill */}
            <InputGroup className="hidden w-[180px] md:flex xl:w-[220px]">
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick search..."
                aria-label="Quick search students, classes, or QR gate"
                className="text-[12px]"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label="Clear search"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </InputGroup>

            {/* Quick QR Scan Simulator Button */}
            <button
              type="button"
              onClick={() => setScanModalOpen(true)}
              title="Simulate QR Check-In Scan"
              aria-label="Simulate QR Check-In Scan"
              className="apple-press relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-primary/45 hover:text-primary"
            >
              <ScanLine className="size-[18px]" />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-[#0D8A5A]" />
            </button>

            {/* Notification Bell (shadcn Popover with Apple glass) */}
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
                  className="apple-press relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground/80 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:text-foreground"
                >
                  <Bell className="size-[18px]" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute top-2 right-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 rounded-[22px] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-foreground">
                    Recent QR Scans
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setActivePage('stations');
                    }}
                    className="text-[12px] font-medium text-primary hover:underline"
                  >
                    Open Gate QR
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {recentAlerts.map((evt) => (
                    <div
                      key={evt.id}
                      className="flex items-start gap-2.5 rounded-[14px] border border-border/70 bg-secondary/60 p-2.5"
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
                        <p className="truncate text-[12px] font-medium text-foreground">
                          {evt.studentName} · {evt.direction}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {evt.stationName} · {evt.studentCode}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {evt.timeLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Verified Admin Avatar + Menu */}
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
                  className="apple-press rounded-full transition-transform hover:scale-[1.03]"
                >
                  <PortraitAvatar seed={3} name="Rebecca Miller" size="md" verified />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 rounded-[22px] p-3">
                <div className="px-2 pb-2.5">
                  <p className="text-[13px] font-semibold text-foreground">Rebecca Miller</p>
                  <p className="text-[12px] text-muted-foreground">Academic Coordinator · Admin</p>
                </div>
                <Separator />
                <div className="mt-2 flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setKioskOpen(true);
                    }}
                    className="apple-press flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-secondary"
                  >
                    <TvMinimalPlay className="size-4 text-primary" />
                    Launch QR Kiosk Display
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setScanModalOpen(true);
                    }}
                    className="apple-press flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-secondary"
                  >
                    <ScanLine className="size-4 text-[#0D8A5A]" />
                    Simulate Mobile QR Scan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setActivePage('leaves');
                    }}
                    className="apple-press flex w-full items-center justify-between gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-foreground hover:bg-secondary"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileCheck2 className="size-4 text-primary" />
                      Leave Requests
                    </span>
                    {pendingLeavesCount > 0 && (
                      <Badge variant="softPrimary">{pendingLeavesCount}</Badge>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      resetDemoData();
                    }}
                    className="apple-press flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[13px] font-medium text-destructive hover:bg-[#FEF2F2]"
                  >
                    <RotateCcw className="size-4" />
                    Reset Demo Data
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Mobile Sheet Menu Trigger */}
            <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="apple-press flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-[0_1px_4px_rgba(15,23,42,0.03)] lg:hidden"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>

              <SheetContent className="max-w-xs justify-between p-5">
                <div className="flex flex-col gap-5">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2.5">
                      <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
                        <svg
                          viewBox="0 0 24 24"
                          className="size-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        >
                          <path d="M12 4v3.5M12 16.5V20M4 12h3.5M16.5 12H20M6.34 6.34l2.48 2.48M15.18 15.18l2.48 2.48M17.66 6.34l-2.48 2.48M8.82 15.18l-2.48 2.48" />
                        </svg>
                      </span>
                      HELLOSENSE
                    </SheetTitle>
                    <SheetDescription>Student QR Attendance Navigation</SheetDescription>
                  </SheetHeader>

                  {/* Search Field */}
                  <InputGroup className="bg-secondary/70">
                    <InputGroupAddon>
                      <Search aria-hidden="true" />
                    </InputGroupAddon>
                    <InputGroupInput
                      type="search"
                      enterKeyHint="search"
                      value={globalSearch}
                      onChange={(e) => setGlobalSearch(e.target.value)}
                      placeholder="Search students or classes..."
                    />
                    {globalSearch && (
                      <button
                        type="button"
                        onClick={() => setGlobalSearch('')}
                        aria-label="Clear search"
                        className="text-muted-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </InputGroup>

                  {/* Mobile Drawer Routes */}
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
                            'apple-press flex min-h-[44px] items-center justify-between rounded-[14px] px-3.5 py-2.5 text-left text-[14px] font-medium transition-all',
                            isActive
                              ? 'bg-primary text-primary-foreground shadow-[0_6px_16px_rgba(45,115,219,0.28)]'
                              : 'text-foreground hover:bg-secondary'
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="size-4 shrink-0" />
                            {item.label}
                          </span>
                          {item.id === 'leaves' && pendingLeavesCount > 0 ? (
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                                isActive
                                  ? 'bg-white/25 text-white'
                                  : 'bg-accent text-accent-foreground'
                              )}
                            >
                              {pendingLeavesCount}
                            </span>
                          ) : (
                            isActive && <span className="size-1.5 rounded-full bg-white" />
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
                    <ScanLine data-icon="inline-start" />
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
                    <TvMinimalPlay data-icon="inline-start" />
                    QR Kiosk Display
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Apple-style Floating Glass Mobile Bottom Dock (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="hs-glass-surface fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-[430px] -translate-x-1/2 items-center justify-between rounded-full p-1.5 lg:hidden"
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
                'apple-press relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-medium transition-colors',
                isActive ? 'text-white' : 'text-muted-foreground'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
                  className="absolute inset-0 -z-10 rounded-full bg-primary shadow-[0_4px_12px_rgba(45,115,219,0.32)]"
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
            'apple-press relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-medium transition-colors',
            activePage === 'recap' || activePage === 'students'
              ? 'text-white'
              : 'text-muted-foreground'
          )}
        >
          {(activePage === 'recap' || activePage === 'students') && (
            <motion.span
              layoutId="mobile-dock-pill"
              transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
              className="absolute inset-0 -z-10 rounded-full bg-primary shadow-[0_4px_12px_rgba(45,115,219,0.32)]"
            />
          )}
          <Menu className="size-4 shrink-0" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
};
