import React from 'react';
import { Toaster } from 'sonner';
import { AnimatePresence, motion } from 'motion/react';
import { AttendanceProvider, useAttendance } from '@/context/AttendanceContext';
import { TopNav } from '@/components/layout/TopNav';
import { AttendancePage } from '@/pages/AttendancePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { StationsPage } from '@/pages/StationsPage';
import { AttendanceRecapPage } from '@/pages/AttendanceRecapPage';
import { InsightsPage } from '@/pages/InsightsPage';
import { QrScanModal } from '@/components/modals/QrScanModal';
import { AddEmployeeModal } from '@/components/modals/AddEmployeeModal';
import { QrKioskModal } from '@/components/modals/QrKioskModal';
import { EmployeeDetailModal } from '@/components/modals/EmployeeDetailModal';
import { FontPreviewPill } from '@/components/ui/FontPreviewPill';
import { TooltipProvider } from '@/components/ui/tooltip';

const PageRouter: React.FC = () => {
  const { activePage } = useAttendance();

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        return <EmployeesPage />;
      case 'stations':
        return <StationsPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'recap':
        return <AttendanceRecapPage />;
      case 'insights':
        return <InsightsPage />;
      default:
        return <AttendancePage />;
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F3F5F8] text-[#0F172A]">
      <TopNav />
      <main className="mx-auto min-w-0 max-w-[1360px] px-4 pt-2 pb-24 sm:px-6 lg:px-8 lg:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            className="min-w-0"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <QrScanModal />
      <AddEmployeeModal />
      <QrKioskModal />
      <EmployeeDetailModal />
      <FontPreviewPill />
    </div>
  );
};

export function App() {
  return (
    <AttendanceProvider>
      <TooltipProvider delayDuration={150}>
        <PageRouter />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: '16px',
              border: '1px solid #E6EAF0',
              fontFamily: "var(--font-ui-active, 'Inter Variable', sans-serif)",
            },
          }}
        />
      </TooltipProvider>
    </AttendanceProvider>
  );
}

export default App;
