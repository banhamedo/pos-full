import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UsersRound,
  CreditCard,
  UserCheck,
  Calendar,
  User,
  ClipboardCheck,
  Menu,
  Wallet,
  BarChart3,
  FileText,
  Settings,
  Bell,
  MessageSquare,
  StickyNote,
  Clock,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

// القوائم الأساسية للموبايل
const adminMobileItems: NavItem[] = [
  { title: 'الرئيسية', url: '/dashboard', icon: LayoutDashboard },
  { title: 'المعلمين', url: '/dashboard/teachers-management', icon: Users },
  { title: 'الباقات', url: '/dashboard/subscriptions', icon: CreditCard },
  { title: 'المجموعات', url: '/dashboard/groups', icon: UsersRound },
  { title: 'الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'المشرفين', url: '/dashboard/users', icon: UserCheck },
];

const supervisorMobileItems: NavItem[] = [
  { title: 'الرئيسية', url: '/dashboard', icon: LayoutDashboard },
  { title: 'المعلمين', url: '/dashboard/teachers', icon: Users },
  { title: 'الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'الحصص', url: '/dashboard/sessions', icon: Calendar },
  { title: 'التجريبية', url: '/dashboard/trial-sessions', icon: Calendar },
];

const teacherMobileItems: NavItem[] = [
  { title: 'الرئيسية', url: '/dashboard', icon: LayoutDashboard },
  { title: 'الملف', url: '/dashboard/profile', icon: User },
  { title: 'الجدول', url: '/dashboard/schedule', icon: Calendar },
  { title: 'الحصص', url: '/dashboard/execute', icon: ClipboardCheck },
  { title: 'الحضور', url: '/dashboard/attendance', icon: UserCheck },
];

// القوائم الكاملة للـ Sheet
const adminAllItems: NavItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  { title: 'إدارة المعلمين', url: '/dashboard/teachers-management', icon: Users },
  { title: 'إدارة الباقات', url: '/dashboard/subscriptions', icon: CreditCard },
  { title: 'إدارة المجموعات', url: '/dashboard/groups', icon: UsersRound },
  { title: 'إدارة الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'إدارة المشرفين', url: '/dashboard/users', icon: UserCheck },
  { title: 'الإدارة المالية', url: '/dashboard/finance', icon: Wallet },
  { title: 'التقارير والإحصائيات', url: '/dashboard/reports', icon: BarChart3 },
  { title: 'التقارير العامة', url: '/dashboard/general-reports', icon: FileText },
  { title: 'سجل المراجعة', url: '/dashboard/audit', icon: ClipboardCheck },
  { title: 'إعدادات النظام', url: '/dashboard/settings', icon: Settings },
];

const supervisorAllItems: NavItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  { title: 'متابعة المعلمين', url: '/dashboard/teachers', icon: Users },
  { title: 'متابعة الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'تتبع الحصص', url: '/dashboard/sessions', icon: Calendar },
  { title: 'الحصص التجريبية', url: '/dashboard/trial-sessions', icon: Calendar },
  { title: 'التنبيهات', url: '/dashboard/alerts', icon: Bell },
  { title: 'الإشعارات', url: '/dashboard/notifications', icon: MessageSquare },
  { title: 'الملاحظات الداخلية', url: '/dashboard/notes', icon: StickyNote },
];

const teacherAllItems: NavItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  { title: 'الملف الشخصي', url: '/dashboard/profile', icon: User },
  { title: 'الجدول', url: '/dashboard/schedule', icon: Calendar },
  { title: 'تنفيذ الحصص', url: '/dashboard/execute', icon: ClipboardCheck },
  { title: 'الحضور', url: '/dashboard/attendance', icon: UserCheck },
  { title: 'التقارير', url: '/dashboard/my-reports', icon: FileText },
  { title: 'الأداء', url: '/dashboard/performance', icon: Clock },
];

export default function MobileBottomNav() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);

  const getMobileItems = (): NavItem[] => {
    switch (user?.role) {
      case 'admin':
        return adminMobileItems;
      case 'supervisor':
        return supervisorMobileItems;
      case 'teacher':
        return teacherMobileItems;
      default:
        return [];
    }
  };

  const getAllItems = (): NavItem[] => {
    switch (user?.role) {
      case 'admin':
        return adminAllItems;
      case 'supervisor':
        return supervisorAllItems;
      case 'teacher':
        return teacherAllItems;
      default:
        return getMobileItems();
    }
  };

  const mobileItems = getMobileItems();
  const allItems = getAllItems();

  const handleNavClick = (url: string) => {
    navigate(url);
    setIsSheetOpen(false);
  };

  return (
    <>
      {/* Bottom Navigation Bar - يظهر فقط على الموبايل */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-t-2 border-primary/20 shadow-2xl">
        <div className="flex items-center justify-around px-1 py-2 overflow-x-auto scrollbar-hide">
          {mobileItems.slice(0, 5).map((item) => {
            const isActive = location.pathname === item.url;
            const Icon = item.icon;
            
            return (
              <button
                key={item.url}
                onClick={() => handleNavClick(item.url)}
                className={`flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl transition-all duration-300 min-w-[60px] flex-shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg scale-105'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-primary/10 active:scale-95'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'animate-pulse' : ''}`} />
                <span className="text-[10px] font-bold leading-tight text-center">{item.title}</span>
              </button>
            );
          })}
          
          {/* زر القائمة الكاملة - يظهر فقط إذا كان هناك أكثر من 5 عناصر */}
          {mobileItems.length > 5 && (
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <button className="flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-xl transition-all duration-300 min-w-[60px] flex-shrink-0 text-slate-600 dark:text-slate-400 hover:bg-primary/10 active:scale-95">
                  <Menu className="h-5 w-5" />
                  <span className="text-[10px] font-bold leading-tight">المزيد</span>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl">
                <div className="py-4 h-full flex flex-col">
                  <h2 className="text-xl font-black mb-4 text-center">جميع الأقسام</h2>
                  <div className="grid grid-cols-2 gap-3 overflow-y-auto flex-1 pb-4">
                    {allItems.map((item) => {
                      const isActive = location.pathname === item.url;
                      const Icon = item.icon;
                      
                      return (
                        <button
                          key={item.url}
                          onClick={() => handleNavClick(item.url)}
                          className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl transition-all duration-300 h-24 ${
                            isActive
                              ? 'bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg'
                              : 'bg-primary/5 text-slate-700 dark:text-slate-300 hover:bg-primary/10 active:scale-95'
                          }`}
                        >
                          <Icon className="h-6 w-6" />
                          <span className="text-sm font-bold text-center leading-tight">{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          )}
        </div>
      </div>

      {/* Spacer لمنع المحتوى من الاختفاء خلف الـ Bottom Nav */}
      <div className="md:hidden h-20"></div>
    </>
  );
}
