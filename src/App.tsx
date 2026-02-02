import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import LoginPage from "./pages/LoginPage";
import DashboardLayout from "./components/layout/DashboardLayout";
import Dashboard from "./pages/dashboard/Dashboard";
import NotFound from "./pages/NotFound";

// صفحات الإدارة
import UsersPage from "./pages/admin/UsersPage";
import StudentsPage from "./pages/admin/StudentsPage";
import TeachersPage from "./pages/admin/TeachersPage";
import GroupsPage from "./pages/admin/GroupsPage";
import SubscriptionsPage from "./pages/admin/SubscriptionsPage";
import FinancePage from "./pages/admin/FinancePage";
import ReportsPage from "./pages/admin/ReportsPage";
import AuditPage from "./pages/admin/AuditPage";
import GeneralReportsPage from "./pages/admin/GeneralReportsPage";
import SettingsPage from "./pages/admin/SettingsPage";
import Courses from "./pages/Courses";

// صفحات المشرف
import TeachersMonitorPage from "./pages/supervisor/TeachersMonitorPage";
import StudentsMonitorPage from "./pages/supervisor/StudentsMonitorPage";
import SessionsTrackingPage from "./pages/supervisor/SessionsTrackingPage";
import TrialSessionsPage from "./pages/supervisor/TrialSessionsPage";
import AlertsPage from "./pages/supervisor/AlertsPage";
import NotificationsPage from "./pages/supervisor/NotificationsPage";
import NotesPage from "./pages/supervisor/NotesPage";

// صفحات المعلم
import ProfilePage from "./pages/teacher/ProfilePage";
import SchedulePage from "./pages/teacher/SchedulePage";
import ExecutePage from "./pages/teacher/ExecutePage";
import AttendancePage from "./pages/teacher/AttendancePage";
import MyReportsPage from "./pages/teacher/MyReportsPage";
import PerformancePage from "./pages/teacher/PerformancePage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<LoginPage />} />
              
              {/* لوحة التحكم */}
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<Dashboard />} />
                
                {/* صفحات الإدارة */}
                <Route path="users" element={<UsersPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="teachers-management" element={<TeachersPage />} />
                <Route path="groups" element={<GroupsPage />} />
                <Route path="courses" element={<Courses />} />
                <Route path="subscriptions" element={<SubscriptionsPage />} />
                <Route path="finance" element={<FinancePage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="general-reports" element={<GeneralReportsPage />} />
                <Route path="audit" element={<AuditPage />} />
                <Route path="settings" element={<SettingsPage />} />
                
                {/* صفحات المشرف */}
                <Route path="teachers" element={<TeachersMonitorPage />} />
                <Route path="sessions" element={<SessionsTrackingPage />} />
                <Route path="trial-sessions" element={<TrialSessionsPage />} />
                <Route path="alerts" element={<AlertsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="notes" element={<NotesPage />} />
                
                {/* صفحات المعلم */}
                <Route path="profile" element={<ProfilePage />} />
                <Route path="schedule" element={<SchedulePage />} />
                <Route path="execute" element={<ExecutePage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="my-reports" element={<MyReportsPage />} />
                <Route path="performance" element={<PerformancePage />} />
              </Route>
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
