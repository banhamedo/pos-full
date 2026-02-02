import React, { useEffect, useMemo, useState } from 'react';
import StatCard from '@/components/dashboard/StatCard';
import AlertsWidget from '@/components/dashboard/AlertsWidget';
import TodaySessionsWidget from '@/components/dashboard/TodaySessionsWidget';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  GraduationCap,
  Users,
  Wallet,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CreditCard,
  FileText,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const API_REPORTS = 'https://refaq.online/backend/reports.php';
const API_ALERTS = 'https://refaq.online/backend/alerts.php';
const API_SUP_MONITOR = 'https://refaq.online/backend/supervisor_monitor.php';

export default function AdminDashboard() {
  const { toast } = useToast();
  const [overview, setOverview] = useState<any | null>(null);
  const [revenueData, setRevenueData] = useState<Array<{month: string; revenue: number; expenses: number; profit?: number}>>([]);
  const [alertsList, setAlertsList] = useState<any[]>([]);
  const [todaySessions, setTodaySessions] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [resOverview, resMonthly, resAlerts, resSessions] = await Promise.all([
          fetch(`${API_REPORTS}?resource=overview`),
          fetch(`${API_REPORTS}?resource=monthly_financial`),
          fetch(`${API_ALERTS}?role=admin`),
          fetch(`${API_SUP_MONITOR}?date=${new Date().toISOString().slice(0,10)}`),
        ]);
        const jsonO = await resOverview.json();
        const jsonM = await resMonthly.json();
        const jsonA = await resAlerts.json();
        const jsonS = await resSessions.json();
        if (jsonO?.success && jsonO?.data) setOverview(jsonO.data); else setOverview(null);
        if (jsonM?.success && Array.isArray(jsonM.data)) setRevenueData(jsonM.data); else setRevenueData([]);
        if (jsonA?.success && Array.isArray(jsonA.data)) setAlertsList(jsonA.data); else setAlertsList([]);
        if (jsonS?.success && jsonS?.data && Array.isArray(jsonS.data.sessions)) setTodaySessions(jsonS.data.sessions.filter((s:any)=>s.date===new Date().toISOString().slice(0,10))); else setTodaySessions([]);
      } catch (e) {
        toast({ title: 'خطأ', description: 'تعذر تحميل بيانات لوحة التحكم', variant: 'destructive' });
        setOverview(null); setRevenueData([]); setAlertsList([]); setTodaySessions([]);
      }
    };
    load();
  }, []);

  const studentStatusData = useMemo(() => {
    const total = overview?.totalStudents || 0;
    const active = overview?.activeStudents || 0;
    const frozen = overview?.frozenStudents || 0;
    const archived = Math.max(total - active - frozen, 0);
    return [
      { name: 'نشط', value: active, color: 'hsl(174, 62%, 47%)' },
      { name: 'مجمد', value: frozen, color: 'hsl(38, 92%, 50%)' },
      { name: 'مؤرشف', value: archived, color: 'hsl(200, 15%, 45%)' },
    ];
  }, [overview]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">لوحة تحكم الإدارة العامة</h1>
        <p className="text-muted-foreground">نظرة عامة على أداء المؤسسة</p>
      </div>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي الطلاب"
          value={overview?.totalStudents ?? 0}
          icon={GraduationCap}
          description={`${overview?.activeStudents ?? 0} نشط`}
          variant="primary"
          href="/dashboard/students"
        />
        <StatCard
          title="إجمالي المعلمين"
          value={overview?.totalTeachers ?? 0}
          icon={Users}
          description={`${overview?.activeTeachers ?? 0} نشط`}
          variant="success"
          href="/dashboard/teachers-management"
        />
        <StatCard
          title="إيرادات الشهر"
          value={`${Number(overview?.monthlyRevenue ?? 0).toLocaleString('ar-EG')} ج.م`}
          icon={Wallet}
          trend={{ value: 7.5, isPositive: true }}
          variant="primary"
          href="/dashboard/finance"
        />
        <StatCard
          title="حصص اليوم"
          value={overview?.todaySessions ?? 0}
          icon={Calendar}
          description="حصة مجدولة"
          variant="default"
          href="/dashboard/groups"
        />
      </div>

      {/* الصف الثاني من الإحصائيات */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="صافي الربح"
          value={`${Number(overview?.netProfit ?? 0).toLocaleString('ar-EG')} ج.م`}
          icon={TrendingUp}
          description="هذا الشهر"
          variant="success"
          href="/dashboard/finance"
        />
        <StatCard
          title="المبالغ المتأخرة"
          value={`${Number(overview?.unpaidAmount ?? 0).toLocaleString('ar-EG')} ج.م`}
          icon={CreditCard}
          variant="warning"
          href="/dashboard/finance"
        />
        <StatCard
          title="تقارير ناقصة"
          value={0}
          icon={FileText}
          description="تحتاج متابعة"
          variant="destructive"
          href="/dashboard/reports"
        />
        <StatCard
          title="تنبيهات جديدة"
          value={alertsList.filter(a => !a.read).length}
          icon={AlertTriangle}
          variant="destructive"
          href="/dashboard/alerts"
        />
      </div>

      {/* الرسوم البيانية والويدجات */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* مخطط الإيرادات */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>الإيرادات والمصروفات (آخر 5 شهور)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[...revenueData].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `${v/1000}ك`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      direction: 'rtl',
                    }}
                    formatter={(value: number) => [`${value.toLocaleString('ar-EG')} ج.م`]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="الإيرادات"
                    stroke="hsl(174, 62%, 47%)"
                    fill="hsl(174, 62%, 47%)"
                    fillOpacity={0.3}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="المصروفات"
                    stroke="hsl(0, 84%, 60%)"
                    fill="hsl(0, 84%, 60%)"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* مخطط حالة الطلاب */}
        <Card>
          <CardHeader>
            <CardTitle>توزيع حالة الطلاب</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={studentStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {studentStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string) => [`${value} طالب`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {studentStatusData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الويدجات السفلية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodaySessionsWidget sessions={todaySessions} />
        <AlertsWidget alerts={alertsList} />
      </div>
    </div>
  );
}
