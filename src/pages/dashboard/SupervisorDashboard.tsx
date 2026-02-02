import React, { useEffect, useState } from 'react';
import StatCard from '@/components/dashboard/StatCard';
import AlertsWidget from '@/components/dashboard/AlertsWidget';
import TodaySessionsWidget from '@/components/dashboard/TodaySessionsWidget';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  AlertTriangle,
  FileText,
  UserX,
  CreditCard,
  TrendingUp,
  Users,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';

export default function SupervisorDashboard() {
  const { toast } = useToast();
  const API_MONITOR = 'https://refaq.online/backend/supervisor_monitor.php';
  const API_ALERTS = 'https://refaq.online/backend/alerts.php';

  const [monitorToday, setMonitorToday] = useState<string>('');
  const [monitorSessions, setMonitorSessions] = useState<any[]>([]);
  const [monitorTeachers, setMonitorTeachers] = useState<any[]>([]);
  const [monitorStudents, setMonitorStudents] = useState<any[]>([]);
  const [supervisorAlerts, setSupervisorAlerts] = useState<any[]>([]);

  const loadMonitor = async () => {
    try {
      const res = await fetch(API_MONITOR);
      const json = await res.json();
      if (json?.success && json?.data) {
        setMonitorToday(String(json.data.today || ''));
        setMonitorSessions(Array.isArray(json.data.sessions) ? json.data.sessions : []);
        setMonitorTeachers(Array.isArray(json.data.teachers) ? json.data.teachers : []);
        setMonitorStudents(Array.isArray(json.data.students) ? json.data.students : []);
      } else {
        toast({ title: 'خطأ', description: 'تعذر تحميل بيانات المتابعة', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ', description: 'تعذر الاتصال بالخادم', variant: 'destructive' });
    }
  };

  const loadAlerts = async () => {
    try {
      const res = await fetch(`${API_ALERTS}?role=supervisor`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setSupervisorAlerts(json.data);
      } else {
        setSupervisorAlerts([]);
      }
    } catch (e) {
      setSupervisorAlerts([]);
    }
  };

  useEffect(() => {
    loadMonitor();
    loadAlerts();
  }, []);

  const todayStr = monitorToday || new Date().toISOString().slice(0, 10);
  const todaySessions = monitorSessions.filter((s) => s.date === todayStr);
  const pendingReports = monitorSessions.filter((s) => s.status === 'completed' && !s.reportSubmitted);
  const lowSessionsStudents = monitorStudents.filter((s: any) => typeof s.remainingSessions === 'number' && s.remainingSessions > 0 && s.remainingSessions <= 2);

  // حساب أداء المعلمين (نسبة تقديم التقارير)
  const teacherPerformance = monitorTeachers.map((teacher: any) => {
    const teacherSessions = monitorSessions.filter((s) => s.teacherId === teacher.id && s.status === 'completed');
    const submittedReports = teacherSessions.filter((s) => s.reportSubmitted).length;
    const percentage = teacherSessions.length > 0 ? (submittedReports / teacherSessions.length) * 100 : 100;
    return { ...teacher, reportPercentage: percentage };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10">
          <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">لوحة تحكم الإشراف الأكاديمي</h1>
          <p className="text-muted-foreground font-medium">متابعة المعلمين والطلاب والحصص</p>
        </div>
      </div>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="حصص قليلة"
          value={lowSessionsStudents.length}
          icon={CreditCard}
          description="طلاب يحتاجون تجديد"
          variant="warning"
          href="/dashboard/students"
        />
        <StatCard
          title="التقارير الناقصة"
          value={pendingReports.length}
          icon={FileText}
          description="تحتاج متابعة"
          variant="destructive"
          href="/dashboard/sessions"
        />
        <StatCard
          title="المعلمين المتابَعين"
          value={monitorTeachers.length}
          icon={Users}
          variant="primary"
          href="/dashboard/teachers"
        />
        <StatCard
          title="الطلاب المتابَعين"
          value={monitorStudents.filter((s: any) => s.status === 'active').length}
          icon={GraduationCap}
          variant="success"
          href="/dashboard/students"
        />
      </div>

      {/* محتوى الصفحة */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* أداء المعلمين */}
        <Card className="lg:col-span-2 shadow-xl border-2 border-border/50 hover:border-primary/30 transition-all duration-300">
          <CardHeader className="border-b border-border/50 bg-gradient-to-r from-primary/5 to-transparent">
            <CardTitle className="flex items-center gap-3 text-2xl">
              <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <span className="font-black">أداء المعلمين</span>
              <span className="text-sm font-normal text-muted-foreground">(نسبة تقديم التقارير)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {teacherPerformance.map((teacher) => (
              <div key={teacher.id} className="space-y-3 p-5 rounded-2xl bg-gradient-to-l from-muted/20 to-muted/40 hover:from-muted/40 hover:to-muted/60 transition-all duration-300 border border-border/50 hover:border-primary/30 shadow-md hover:shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-foreground text-lg">{teacher.name}</span>
                    <Badge variant="outline" className="text-xs font-bold">{teacher.specialization}</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    {teacher.reportPercentage >= 80 ? (
                      <div className="p-2 rounded-full bg-success/20">
                        <CheckCircle2 className="h-5 w-5 text-success" />
                      </div>
                    ) : (
                      <div className="p-2 rounded-full bg-warning/20">
                        <AlertTriangle className="h-5 w-5 text-warning" />
                      </div>
                    )}
                    <span className="text-lg font-black">{teacher.reportPercentage.toFixed(0)}%</span>
                  </div>
                </div>
                <Progress 
                  value={teacher.reportPercentage} 
                  className="h-3"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* الطلاب بحصص قليلة */}
        <Card className="shadow-xl border-2 border-border/50 hover:border-warning/30 transition-all duration-300">
          <CardHeader className="border-b border-border/50 bg-gradient-to-r from-warning/5 to-transparent">
            <CardTitle className="flex items-center gap-3 text-2xl">
              <div className="p-3 rounded-xl bg-gradient-to-br from-warning/20 to-warning/10 shadow-lg">
                <UserX className="h-6 w-6 text-warning" />
              </div>
              <span className="font-black">طلاب يحتاجون تجديد</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-6">
            {lowSessionsStudents.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-success/20 to-success/10 flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="h-10 w-10 text-success" />
                </div>
                <p className="text-sm text-muted-foreground font-bold">جميع الطلاب لديهم حصص كافية</p>
              </div>
            ) : (
              lowSessionsStudents.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-l from-warning/10 to-warning/20 border-2 border-warning/30 hover:border-warning/50 hover:shadow-xl transition-all duration-300"
                >
                  <div>
                    <p className="font-black text-foreground mb-1 text-lg">{student.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-2 font-medium">
                      <span className="w-2 h-2 rounded-full bg-warning animate-pulse"></span>
                      {student.phone}
                    </p>
                  </div>
                  <Badge variant="outline" className="font-black text-base px-4 py-2 shadow-lg border-warning text-warning">
                    {student.remainingSessions} حصة متبقية
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* الويدجات السفلية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodaySessionsWidget sessions={todaySessions} />
        <AlertsWidget alerts={supervisorAlerts} />
      </div>
    </div>
  );
}
