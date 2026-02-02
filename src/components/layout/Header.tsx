import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Moon, Sun, LogOut, User, Menu } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import logo from '@/assets/logo.jpeg';

export default function Header() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toggleSidebar } = useSidebar();
  const navigate = useNavigate();

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'الإدارة العامة';
      case 'supervisor': return 'الإشراف الأكاديمي';
      case 'teacher': return 'معلم';
      default: return role;
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').slice(0, 2);
  };

  const handleProfileClick = () => {
    // توجيه كل مستخدم لصفحة ملفه الشخصي حسب دوره
    switch (user?.role) {
      case 'teacher':
        navigate('/dashboard/profile');
        break;
      case 'admin':
      case 'supervisor':
        // يمكن إضافة صفحة ملف شخصي للإدارة والمشرف لاحقاً
        navigate('/dashboard/profile');
        break;
      default:
        navigate('/dashboard/profile');
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-card/80 backdrop-blur-xl supports-[backdrop-filter]:bg-card/60 shadow-lg">
      <div className="flex h-16 items-center gap-4 px-6">
        {/* زر القائمة الجانبية - مخفي على الموبايل */}
        <Button variant="ghost" size="icon" onClick={toggleSidebar} className="shrink-0 hover:bg-primary/20 hover:text-primary transition-all hidden md:flex">
          <Menu className="h-5 w-5" />
        </Button>

        {/* اللوجو والعنوان */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg ring-2 ring-primary/40 transition-all hover:scale-110 hover:ring-primary/60">
            <img src={logo} alt="Logo" className="w-full h-full object-cover" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-xl font-black bg-gradient-to-r from-primary via-primary/90 to-primary/70 bg-clip-text text-transparent tracking-tight">أكاديمية رفاق</h1>
            <p className="text-[10px] text-muted-foreground font-medium">نظام إدارة التعليم</p>
          </div>
        </div>

        {/* الجزء الأيسر */}
        <div className="flex items-center gap-2 mr-auto">
          {/* تبديل الوضع - يظهر على جميع الأحجام */}
          <Button variant="ghost" size="icon" onClick={toggleTheme} className="hover:bg-primary/20 hover:text-primary transition-all">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </Button>

          {/* قائمة المستخدم */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-3 h-auto py-2 px-3 hover:bg-primary/20 rounded-xl transition-all">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold">{user?.name}</p>
                  <p className="text-xs text-muted-foreground font-medium">{getRoleLabel(user?.role || '')}</p>
                </div>
                <Avatar className="h-11 w-11 ring-2 ring-primary/30 transition-all hover:scale-110 hover:ring-primary/50 shadow-lg">
                  <AvatarFallback className="bg-gradient-to-br from-primary via-primary/90 to-primary/70 text-primary-foreground text-sm font-black">
                    {getInitials(user?.name || 'م')}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem 
                className="flex items-center gap-2 cursor-pointer"
                onClick={handleProfileClick}
              >
                <User className="h-4 w-4" />
                الملف الشخصي
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                onClick={logout}
              >
                <LogOut className="h-4 w-4" />
                تسجيل الخروج
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
