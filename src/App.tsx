import React from 'react';
import { Toaster } from 'sonner';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AttendanceProvider, useAttendance } from '@/context/AttendanceContext';
import { TopNav } from '@/components/layout/TopNav';
import { LoginPage } from '@/pages/LoginPage';
import { AttendancePage } from '@/pages/AttendancePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { StationsPage } from '@/pages/StationsPage';
import { AttendanceRecapPage } from '@/pages/AttendanceRecapPage';
import { LeavesPage } from '@/pages/LeavesPage';
import { AddEmployeeModal } from '@/components/modals/AddEmployeeModal';
import { ManageClassesModal } from '@/components/modals/ManageClassesModal';
import { ImportStudentsModal } from '@/components/modals/ImportStudentsModal';
import { AddLeaveModal } from '@/components/modals/AddLeaveModal';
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
      case 'leaves':
        return <LeavesPage />;
      default:
        return <AttendancePage />;
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <TopNav />
      <main className="mx-auto min-w-0 max-w-[1360px] px-4 pt-3 pb-24 sm:px-6 lg:px-8 lg:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            className="min-w-0"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <AddEmployeeModal />
      <ManageClassesModal />
      <ImportStudentsModal />
      <AddLeaveModal />
      <QrKioskModal />
      <EmployeeDetailModal />
      <FontPreviewPill />
    </div>
  );
};

const AppShell: React.FC = () => {
  const { isAuthenticated, authLoading } = useAttendance();

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Connecting to HelloSense...
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {isAuthenticated ? (
        <motion.div
          key="dashboard-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <PageRouter />
        </motion.div>
      ) : (
        <motion.div
          key="login-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <LoginPage />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AttendanceProvider>
        <TooltipProvider delayDuration={150}>
          <AppShell />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                borderRadius: '18px',
                border: '1px solid var(--border)',
                background: 'rgba(255, 255, 255, 0.92)',
                backdropFilter: 'blur(20px)',
                fontFamily: "var(--font-ui-active, 'Inter Variable', sans-serif)",
              },
            }}
          />
        </TooltipProvider>
      </AttendanceProvider>
    </MotionConfig>
  );
}

export default App;
