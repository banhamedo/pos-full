import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { NavLink } from '@/components/NavLink';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UsersRound,
  CreditCard,
  Wallet,
  BarChart3,
  FileText,
  Calendar,
  ClipboardCheck,
  UserCheck,
  Bell,
  MessageSquare,
  StickyNote,
  User,
  Clock,
  FileBarChart,
  Settings,
} from 'lucide-react';

interface MenuItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

const adminMenuItems: MenuItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  // تسلسل العمل
  { title: 'إدارة المعلمين', url: '/dashboard/teachers-management', icon: Users },
  { title: 'إدارة الباقات', url: '/dashboard/subscriptions', icon: CreditCard },
  { title: 'إدارة المجموعات', url: '/dashboard/groups', icon: UsersRound },
  { title: 'إدارة الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'إدارة المشرفين', url: '/dashboard/users', icon: UserCheck },
  // باقي الأقسام
  { title: 'الإدارة المالية', url: '/dashboard/finance', icon: Wallet },
  { title: 'التقارير والإحصائيات', url: '/dashboard/reports', icon: BarChart3 },
  { title: 'التقارير العامة', url: '/dashboard/general-reports', icon: FileBarChart },
  { title: 'سجل المراجعة', url: '/dashboard/audit', icon: FileText },
  { title: 'إعدادات النظام', url: '/dashboard/settings', icon: Settings },
];

const supervisorMenuItems: MenuItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  { title: 'متابعة المعلمين', url: '/dashboard/teachers', icon: Users },
  { title: 'متابعة الطلاب', url: '/dashboard/students', icon: GraduationCap },
  { title: 'تتبع الحصص', url: '/dashboard/sessions', icon: Calendar },
  { title: 'الحصص التجريبية', url: '/dashboard/trial-sessions', icon: Calendar },
  { title: 'التنبيهات', url: '/dashboard/alerts', icon: Bell },
  { title: 'الإشعارات', url: '/dashboard/notifications', icon: MessageSquare },
  { title: 'الملاحظات الداخلية', url: '/dashboard/notes', icon: StickyNote },
];

const teacherMenuItems: MenuItem[] = [
  { title: 'لوحة التحكم', url: '/dashboard', icon: LayoutDashboard },
  { title: 'الملف الشخصي', url: '/dashboard/profile', icon: User },
  { title: 'الجدول', url: '/dashboard/schedule', icon: Calendar },
  { title: 'تنفيذ الحصص', url: '/dashboard/execute', icon: ClipboardCheck },
  { title: 'الحضور', url: '/dashboard/attendance', icon: UserCheck },
  { title: 'التقارير', url: '/dashboard/my-reports', icon: FileText },
  { title: 'الأداء', url: '/dashboard/performance', icon: Clock },
];

export default function AppSidebar() {
  const { user } = useAuth();
  const { state, setOpenMobile } = useSidebar();
  const location = useLocation();
  const collapsed = state === 'collapsed';

  const getMenuItems = (): MenuItem[] => {
    switch (user?.role) {
      case 'admin':
        return adminMenuItems;
      case 'supervisor':
        return supervisorMenuItems;
      case 'teacher':
        return teacherMenuItems;
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'admin':
        return 'الإدارة العامة';
      case 'supervisor':
        return 'الإشراف الأكاديمي';
      case 'teacher':
        return 'لوحة المعلم';
      default:
        return '';
    }
  };

  // إغلاق القائمة عند الضغط على رابط (خاصة على الموبايل)
  const handleLinkClick = () => {
    // إغلاق القائمة على الموبايل
    if (window.innerWidth < 768) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar
      side="right"
      className={`${collapsed ? 'w-16' : 'w-64'} transition-all duration-300 bg-gradient-to-b from-white via-primary/5 to-primary/10 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border-l-2 border-primary/20 dark:border-slate-700/50 shadow-2xl`}
      collapsible="icon"
    >
      <SidebarContent className="py-6">
        <SidebarGroup>
          {!collapsed && (
            <div className="px-4 mb-6">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-primary/90 to-primary/80 p-5 shadow-xl">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="relative z-10">
                  <h2 className="text-white text-lg font-black mb-1">{getRoleLabel()}</h2>
                  <p className="text-white/90 text-sm font-medium">{user?.name}</p>
                </div>
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12"></div>
                <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full -ml-8 -mb-8"></div>
              </div>
            </div>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="space-y-2 px-3">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.url}
                        end={item.url === '/dashboard'}
                        onClick={handleLinkClick}
                        className={`group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${isActive
                            ? 'bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg shadow-primary/30'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-primary/10 dark:hover:bg-slate-700/50 hover:text-primary dark:hover:text-white hover:shadow-md'
                          }`}
                        activeClassName="bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg shadow-primary/30"
                      >
                        <div className={`p-2 rounded-lg transition-all ${isActive
                            ? 'bg-white/20'
                            : 'bg-primary/10 dark:bg-slate-700/50 group-hover:bg-primary/20 dark:group-hover:bg-slate-600/50'
                          }`}>
                          <item.icon className={`h-5 w-5 shrink-0 ${collapsed ? 'mx-auto' : ''}`} />
                        </div>
                        {!collapsed && (
                          <span className="text-sm font-semibold flex-1">{item.title}</span>
                        )}
                        {!collapsed && isActive && (
                          <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
