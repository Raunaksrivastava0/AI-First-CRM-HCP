import React from 'react';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import ToastContainer from '../components/Toast';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {

  return (
    <div className="min-h-screen bg-bg-main flex">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Panel Content Area */}
      <div 
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-300 md:pl-64`}
      >
        {/* Status Monitoring Header */}
        <Navbar />

        {/* Dynamic Nested Page Content */}
        <main className="flex-1 p-6 md:p-10 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Actionable Toasts Drawer */}
      <ToastContainer />
    </div>
  );
};

export default DashboardLayout;
