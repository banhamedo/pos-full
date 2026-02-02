import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { SidebarProvider } from '@/components/ui/sidebar';
import Header from './Header';
import AppSidebar from './AppSidebar';
import MobileBottomNav from './MobileBottomNav';

export default function DashboardLayout() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-dvh flex w-full bg-background">
        {/* Sidebar - يظهر فقط على الشاشات الكبيرة */}
        <div className="hidden md:block">
          <AppSidebar />
        </div>
        
        <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
          <Header />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-24 md:pb-6">
            <Outlet />
          </main>
        </div>

        {/* Bottom Navigation - يظهر فقط على الموبايل */}
        <MobileBottomNav />
      </div>
    </SidebarProvider>
  );
}
