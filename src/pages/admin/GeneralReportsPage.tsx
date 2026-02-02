import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FileBarChart, 
  Download, 
  TrendingUp, 
  Users, 
  GraduationCap, 
  DollarSign,
  Calendar,
  BarChart3,
  PieChart,
  LineChart,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Clock,
  Target,
  Award,
  BookOpen,
  Wallet,
  UserCheck,
  UserX,
  ServerCrash
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function GeneralReportsPage() {
  const { toast } = useToast();
  const [reportPeriod, setReportPeriod] = useState('month');
  const [reportType, setReportType] = useState('all');
  const API_URL = 'https://refaq.online/backend/reports.php';

  type Overview = {
    totalStudents: number; activeStudents: number; frozenStudents: number;
    totalTeachers: number; activeTeachers: number; todaySessions: number; monthSessions: number;
    monthlyRevenue: number; monthlyExpenses: number; netProfit: number;
  };
  type MonthlyRow = { month: string; revenue: number; expenses: number; profit: number };
  type TeacherPerf = { name: string; sessions: number; attendance: number; rating: number; students: number };
  type AttWeek = { week: string; present: number; absent: number; late: number };
  type PaymentItem = { status: string; count: number; amount: number; percentage: number };
  type SubscriptionItem = { type: string; count: number; percentage: number; revenue?: number; color: string };

  const handleExport = (format: string) => {
    toast({
      title: "جاري التصدير",
      description: `جاري تصدير التقرير بصيغة ${format}`,
    });
  };

  const [stats, setStats] = useState<Array<{title:string; value:string; change:string; icon:any; gradient:string;}>>([]);
  const [overview, setOverview] = useState<Overview | null>(null);

  const [financialData, setFinancialData] = useState<Array<{ month: string; revenue: number; expenses: number; profit: number; growth: number }>>([]);

  const [attendanceWeekly, setAttendanceWeekly] = useState<AttWeek[]>([]);

  // Helpers now that types and state are declared
  const buildStatsFromOverview = (ov: Overview): Array<{title:string; value:string; change:string; icon:any; gradient:string;}> => [
    { title: 'إجمالي الطلاب', value: (ov.totalStudents ?? 0).toLocaleString('ar-EG'), change: '+', icon: GraduationCap, gradient: 'from-blue-500 to-cyan-500' },
    { title: 'إجمالي المعلمين', value: (ov.totalTeachers ?? 0).toLocaleString('ar-EG'), change: '+', icon: Users, gradient: 'from-purple-500 to-pink-500' },
    { title: 'الإيرادات الشهرية', value: `${(ov.monthlyRevenue ?? 0).toLocaleString('ar-EG')} ج.م`, change: '+', icon: DollarSign, gradient: 'from-green-500 to-emerald-500' },
    { title: 'الحصص المكتملة', value: (ov.monthSessions ?? 0).toLocaleString('ar-EG'), change: '+', icon: Calendar, gradient: 'from-orange-500 to-red-500' },
  ];

  const fetchAll = async () => {
    try {
      const [ovRes, mfRes, tpRes, attRes, payRes, anaRes] = await Promise.all([
        fetch(`${API_URL}?resource=overview`).then(r => r.json()).catch(e => {
          console.error('Error fetching overview:', e);
          toast({ title: 'خطأ', description: 'فشل تحميل البيانات الأساسية', variant: 'destructive' });
          return null;
        }),
        fetch(`${API_URL}?resource=monthly_financial`).then(r => r.json()).catch(e => {
          console.error('Error fetching financial data:', e);
          return { success: false };
        }),
        fetch(`${API_URL}?resource=teacher_performance`).then(r => r.json()).catch(e => {
          console.error('Error fetching teacher performance:', e);
          return { success: false };
        }),
        fetch(`${API_URL}?resource=attendance_weekly`).then(r => r.json()).catch(e => {
          console.error('Error fetching attendance:', e);
          return { success: false };
        }),
        fetch(`${API_URL}?resource=payment_analytics`).then(r => r.json()).catch(e => {
          console.error('Error fetching payment analytics:', e);
          return { success: false };
        }),
        fetch(`${API_URL}?resource=analytics`).then(r => r.json()).catch(e => {
          console.error('Error fetching analytics:', e);
          return { success: false };
        }),
      ]);

      // Process overview data
      if (ovRes?.success) {
        const ovData = ovRes.data as Overview;
        setOverview(ovData);
        setStats(buildStatsFromOverview(ovData));
      }

      // Process financial data
      if (mfRes?.success && Array.isArray(mfRes.data)) {
        const rows = mfRes.data as MonthlyRow[];
        const processedRows = rows.map((r, i, arr) => ({
          ...r,
          growth: i > 0 && arr[i-1].revenue > 0 
            ? Math.round(((r.revenue - arr[i-1].revenue) / arr[i-1].revenue) * 100)
            : 0
        }));
        setFinancialData(processedRows);
      }

      // Process teacher performance
      if (tpRes?.success && Array.isArray(tpRes.data)) {
        const list = tpRes.data.map(t => ({
          name: t.name || 'غير معروف',
          sessions: Number(t.sessions || 0),
          attendance: Number(t.attendance || 0),
          rating: Number(t.rating || 0),
          students: Number(t.students || 0)
        }));
        setTeacherPerformance(list);
      }

      // Process attendance data
      if (attRes?.success && Array.isArray(attRes.data)) {
        setAttendanceWeekly(attRes.data);
      }

      // Process payment analytics
      if (payRes?.success && Array.isArray(payRes.data)) {
        const payments = payRes.data.map((p: any) => ({
          status: p.status || 'غير معروف',
          count: Number(p.count || 0),
          amount: Number(p.amount || 0),
          percentage: Number(p.percentage || 0)
        }));
        setPaymentItems(payments);
      }

      // Process subscription analytics
      if (anaRes?.success && anaRes.data?.subscriptionTypes) {
        const types = Array.isArray(anaRes.data.subscriptionTypes) 
          ? anaRes.data.subscriptionTypes 
          : [];
          
        const total = types.reduce((a: number, t: any) => a + Number(t.count || 0), 0) || 0;
        const palette = ['bg-green-500', 'bg-blue-500', 'bg-purple-500', 'bg-emerald-600', 'bg-orange-500', 'bg-pink-500'];
        
        const mapped: SubscriptionItem[] = types.map((t: any, idx: number) => ({
          type: String(t.name || t.type || 'غير محدد'),
          count: Number(t.count || t.value || 0),
          percentage: total ? Math.round((Number(t.count || t.value || 0) / total) * 100) : 0,
          revenue: Number(t.amount || t.revenue || 0),
          color: palette[idx % palette.length],
        }));
        
        setSubscriptionItems(mapped);
      }
    } catch (error) {
      console.error('Error in fetchAll:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء تحميل البيانات. يرجى المحاولة مرة أخرى لاحقاً.',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const attendanceData = (() => {
    if (!attendanceWeekly.length) return [
      { category: 'حاضر', value: 0, color: 'bg-green-500', count: 0 },
      { category: 'غائب', value: 0, color: 'bg-red-500', count: 0 },
      { category: 'متأخر', value: 0, color: 'bg-yellow-500', count: 0 },
      { category: 'بعذر', value: 0, color: 'bg-blue-500', count: 0 },
    ];
    const avg = attendanceWeekly.reduce((acc, w) => ({
      present: acc.present + w.present,
      absent: acc.absent + w.absent,
      late: acc.late + w.late,
    }), {present:0, absent:0, late:0});
    const n = attendanceWeekly.length;
    return [
      { category: 'حاضر', value: Math.round(avg.present/n), color: 'bg-green-500', count: 0 },
      { category: 'غائب', value: Math.round(avg.absent/n), color: 'bg-red-500', count: 0 },
      { category: 'متأخر', value: Math.round(avg.late/n), color: 'bg-yellow-500', count: 0 },
      { category: 'بعذر', value: 0, color: 'bg-blue-500', count: 0 },
    ];
  })();

  const [teacherPerformance, setTeacherPerformance] = useState<TeacherPerf[]>([]);
  const [paymentItems, setPaymentItems] = useState<PaymentItem[]>([]);
  const [subscriptionItems, setSubscriptionItems] = useState<SubscriptionItem[]>([]);
  // subscriptionItems and paymentItems are fetched من الباك اند عبر التقارير

  // مشتقات للعرض من القيم الحية
  const presentAvg = attendanceData.find((i) => i.category === 'حاضر')?.value ?? 0;
  const totalTeacherSessions = teacherPerformance.reduce((acc, t) => acc + (t.sessions || 0), 0);
  const revenueSum = financialData.reduce((a, b) => a + (b.revenue || 0), 0);
  const expenseSum = financialData.reduce((a, b) => a + (b.expenses || 0), 0);
  const profitSum = financialData.reduce((a, b) => a + (b.profit || 0), 0);
  const lastIdx = financialData.length - 1;
  const prevIdx = financialData.length - 2;
  const revGrowth = lastIdx >= 0 && prevIdx >= 0 && financialData[prevIdx].revenue > 0
    ? Math.round(((financialData[lastIdx].revenue - financialData[prevIdx].revenue) / financialData[prevIdx].revenue) * 100)
    : 0;
  const expGrowth = lastIdx >= 0 && prevIdx >= 0 && financialData[prevIdx].expenses > 0
    ? Math.round(((financialData[lastIdx].expenses - financialData[prevIdx].expenses) / financialData[prevIdx].expenses) * 100)
    : 0;
  const profGrowth = lastIdx >= 0 && prevIdx >= 0 && financialData[prevIdx].profit > 0
    ? Math.round(((financialData[lastIdx].profit - financialData[prevIdx].profit) / financialData[prevIdx].profit) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-500 to-indigo-500 p-4 sm:p-6 md:p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <FileBarChart className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">التقارير العامة</h1>
                <p className="text-cyan-100 mt-1 text-xs sm:text-sm">تقارير شاملة عن أداء المنصة</p>
              </div>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button 
                variant="secondary" 
                className="gap-1 sm:gap-2 flex-1 sm:flex-none text-xs sm:text-sm"
                onClick={() => handleExport('PDF')}
              >
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                PDF
              </Button>
              <Button 
                variant="secondary" 
                className="gap-1 sm:gap-2 flex-1 sm:flex-none text-xs sm:text-sm"
                onClick={() => handleExport('Excel')}
              >
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                Excel
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-32 h-32 sm:w-64 sm:h-64 bg-cyan-400/20 rounded-full -mr-16 sm:-mr-32 -mt-16 sm:-mt-32"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 sm:w-48 sm:h-48 bg-indigo-400/20 rounded-full -ml-12 sm:-ml-24 -mb-12 sm:-mb-24"></div>
      </div>

      {/* فلاتر التقارير */}
      <Card className="border-0 shadow-xl">
        <CardContent className="pt-4 sm:pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">الفترة الزمنية</Label>
              <Select value={reportPeriod} onValueChange={setReportPeriod}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">هذا الأسبوع</SelectItem>
                  <SelectItem value="month">هذا الشهر</SelectItem>
                  <SelectItem value="quarter">هذا الربع</SelectItem>
                  <SelectItem value="year">هذا العام</SelectItem>
                  <SelectItem value="custom">فترة مخصصة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">نوع التقرير</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع التقارير</SelectItem>
                  <SelectItem value="financial">مالي</SelectItem>
                  <SelectItem value="academic">أكاديمي</SelectItem>
                  <SelectItem value="attendance">حضور</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end sm:col-span-2 md:col-span-1">
              <Button className="w-full text-xs sm:text-sm">
                <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 ml-2" />
                إنشاء التقرير
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">{stat.title}</p>
                  <p className="text-lg sm:text-2xl font-bold">{stat.value}</p>
                  <div className="flex items-center gap-1 mt-2">
                    <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
                    <span className="text-xs sm:text-sm text-green-600 font-semibold">{stat.change}</span>
                  </div>
                </div>
                <div className={`p-3 sm:p-4 rounded-2xl bg-gradient-to-br ${stat.gradient} shadow-lg`}>
                  <stat.icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-1 h-auto p-1">
          <TabsTrigger value="overview" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">نظرة عامة</span>
            <span className="sm:hidden">عامة</span>
          </TabsTrigger>
          <TabsTrigger value="financial" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <DollarSign className="h-3 w-3 sm:h-4 sm:w-4" />
            مالي
          </TabsTrigger>
          <TabsTrigger value="academic" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <GraduationCap className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">أكاديمي</span>
            <span className="sm:hidden">دراسي</span>
          </TabsTrigger>
          <TabsTrigger value="attendance" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
            حضور
          </TabsTrigger>
          <TabsTrigger value="subscriptions" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <Target className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">اشتراكات</span>
            <span className="sm:hidden">اشتراك</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2">
            <LineChart className="h-3 w-3 sm:h-4 sm:w-4" />
            النظام
          </TabsTrigger>
        </TabsList>

        {/* نظرة عامة */}
        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* ملخص الأداء */}
            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border-b p-4 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Target className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-600 dark:text-indigo-400" />
                  ملخص الأداء العام
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-6 space-y-3 sm:space-y-4 p-4 sm:p-6">
                <div className="p-3 sm:p-4 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs sm:text-sm font-semibold text-green-700 dark:text-green-300">معدل النمو الشهري</span>
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600">{revGrowth > 0 ? `+${revGrowth}%` : `${revGrowth}%`}</p>
                  <p className="text-xs text-green-600 mt-1">مقارنة بالشهر الماضي</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300">معدل الرضا العام</span>
                    <Award className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600">—</p>
                  <p className="text-xs text-blue-600 mt-1">من الطلاب وأولياء الأمور</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs sm:text-sm font-semibold text-purple-700 dark:text-purple-300">معدل الاحتفاظ</span>
                    <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600">—</p>
                  <p className="text-xs text-purple-600 mt-1">نسبة تجديد الاشتراكات</p>
                </div>
              </CardContent>
            </Card>

            {/* التنبيهات والملاحظات */}
            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-b p-4 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600 dark:text-orange-400" />
                  تنبيهات تحتاج متابعة
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-6 space-y-3 p-4 sm:p-6">
                <div className="p-3 sm:p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm sm:text-base text-red-900 dark:text-red-100">لا توجد بيانات متاحة</p>
                      <p className="text-xs sm:text-sm text-red-700 dark:text-red-300 mt-1">ستظهر التنبيهات هنا</p>
                    </div>
                  </div>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm sm:text-base text-yellow-900 dark:text-yellow-100">لا توجد بيانات متاحة</p>
                      <p className="text-xs sm:text-sm text-yellow-700 dark:text-yellow-300 mt-1">ستظهر التنبيهات هنا</p>
                    </div>
                  </div>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm sm:text-base text-blue-900 dark:text-blue-100">لا توجد بيانات متاحة</p>
                      <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 mt-1">ستظهر التنبيهات هنا</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* أفضل المعلمين أداءً */}
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-b p-4 sm:p-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Award className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-purple-400" />
                أفضل المعلمين أداءً
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">بناءً على الحضور والتقييم وعدد الطلاب</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 sm:pt-6 p-4 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
                {teacherPerformance.map((teacher, index) => (
                  <div key={index} className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-200 dark:border-purple-800">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm sm:text-base">
                          {index + 1}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm sm:text-lg">{teacher.name}</h3>
                          <p className="text-xs sm:text-sm text-muted-foreground">{teacher.students} طالب</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 sm:gap-2">
                        <Award className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
                        <span className="text-lg sm:text-xl font-bold text-yellow-600">{teacher.rating}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                      <div className="text-center p-2 rounded-lg bg-white/50 dark:bg-slate-800/50">
                        <p className="text-xs text-muted-foreground mb-1">الحصص</p>
                        <p className="text-sm sm:text-lg font-bold text-blue-600">{teacher.sessions}</p>
                      </div>
                      <div className="text-center p-2 rounded-lg bg-white/50 dark:bg-slate-800/50">
                        <p className="text-xs text-muted-foreground mb-1">الحضور</p>
                        <p className="text-sm sm:text-lg font-bold text-green-600">{teacher.attendance}%</p>
                      </div>
                      <div className="text-center p-2 rounded-lg bg-white/50 dark:bg-slate-800/50">
                        <p className="text-xs text-muted-foreground mb-1">التقييم</p>
                        <p className="text-sm sm:text-lg font-bold text-purple-600">{teacher.rating}/5</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* التقارير المالية */}
        <TabsContent value="financial" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {/* إجمالي الإيرادات */}
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">إجمالي الإيرادات</p>
                    <p className="text-2xl font-bold text-green-600">
                      {overview?.monthlyRevenue?.toLocaleString('ar-EG') || '0'} ج.م
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="text-xs text-green-600 font-medium">
                        {financialData.length > 1 
                          ? `${Math.round(((
                              financialData[financialData.length-1].revenue - 
                              financialData[financialData.length-2].revenue
                            ) / financialData[financialData.length-2].revenue * 100))}%` 
                          : '0%'}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/30">
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* إجمالي المصروفات */}
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">إجمالي المصروفات</p>
                    <p className="text-2xl font-bold text-red-600">
                      {overview?.monthlyExpenses?.toLocaleString('ar-EG') || '0'} ج.م
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="h-4 w-4 text-red-600" />
                      <span className="text-xs text-red-600 font-medium">
                        {financialData.length > 1 
                          ? `${Math.round(((
                              financialData[financialData.length-1].expenses - 
                              financialData[financialData.length-2].expenses
                            ) / financialData[financialData.length-2].expenses * 100))}%` 
                          : '0%'}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/30">
                    <TrendingDown className="h-6 w-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* صافي الربح */}
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">صافي الربح</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {overview?.netProfit?.toLocaleString('ar-EG') || '0'} ج.م
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <span className="text-xs text-blue-600 font-medium">
                        {financialData.length > 1 
                          ? `${Math.round(((
                              financialData[financialData.length-1].profit - 
                              financialData[financialData.length-2].profit
                            ) / financialData[financialData.length-2].profit * 100))}%` 
                          : '0%'}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/30">
                    <Wallet className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-b p-4 sm:p-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <LineChart className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                الأداء المالي الشهري
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">تحليل مفصل للإيرادات والمصروفات والأرباح</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 sm:pt-6 p-4 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
                {financialData.map((item, index) => (
                  <div key={index} className="p-3 sm:p-5 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-2 border-green-200 dark:border-green-800">
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div>
                        <h3 className="font-bold text-base sm:text-xl">{item.month} 2024</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs sm:text-sm text-muted-foreground">معدل النمو:</span>
                          <span className="text-xs sm:text-sm font-bold text-green-600">+{item.growth}%</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs sm:text-sm text-muted-foreground">هامش الربح</p>
                        <p className="text-xl sm:text-2xl font-bold text-blue-600">{((item.profit / item.revenue) * 100).toFixed(1)}%</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                      <div className="p-2 sm:p-3 rounded-lg bg-white dark:bg-slate-800 border border-green-200 dark:border-green-800">
                        <p className="text-xs text-muted-foreground mb-1">الإيرادات</p>
                        <p className="text-sm sm:text-lg font-bold text-green-600">{item.revenue.toLocaleString()} ج.م</p>
                      </div>
                      <div className="p-2 sm:p-3 rounded-lg bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800">
                        <p className="text-xs text-muted-foreground mb-1">المصروفات</p>
                        <p className="text-sm sm:text-lg font-bold text-red-600">{item.expenses.toLocaleString()} ج.م</p>
                      </div>
                      <div className="p-2 sm:p-3 rounded-lg bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800">
                        <p className="text-xs text-muted-foreground mb-1">الربح</p>
                        <p className="text-sm sm:text-lg font-bold text-blue-600">{item.profit.toLocaleString()} ج.م</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* تحليل المدفوعات */}
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                تحليل المدفوعات
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {paymentItems.map((payment, index) => (
                  <div key={index} className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${
                          payment.status === 'مدفوع بالكامل' ? 'bg-green-500' :
                          payment.status === 'دفعات جزئية' ? 'bg-yellow-500' : 'bg-red-500'
                        }`}></div>
                        <span className="font-semibold">{payment.status}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">{payment.count} طالب</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-muted-foreground">المبلغ</span>
                          <span className="text-lg font-bold">{payment.amount.toLocaleString('ar-EG')} ج.م</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${
                              payment.status === 'مدفوع بالكامل' ? 'bg-green-500' :
                              payment.status === 'دفعات جزئية' ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${payment.percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* التقارير الأكاديمية */}
        <TabsContent value="academic" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border-b">
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  أداء الطلاب
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                    <span className="font-semibold">ممتاز</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600" style={{ width: '75%' }}></div>
                      </div>
                      <span className="text-sm font-bold">75%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
                    <span className="font-semibold">جيد جداً</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-green-600" style={{ width: '60%' }}></div>
                      </div>
                      <span className="text-sm font-bold">60%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20">
                    <span className="font-semibold">جيد</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-600" style={{ width: '45%' }}></div>
                      </div>
                      <span className="text-sm font-bold">45%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
                    <span className="font-semibold">يحتاج تحسين</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-red-600" style={{ width: '20%' }}></div>
                      </div>
                      <span className="text-sm font-bold">20%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-b">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  أداء المعلمين
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">معدل الحضور</span>
                      <span className="text-2xl font-bold text-purple-600">95%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-purple-600 to-pink-600" style={{ width: '95%' }}></div>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">معدل التقارير</span>
                      <span className="text-2xl font-bold text-blue-600">88%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-600" style={{ width: '88%' }}></div>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">رضا الطلاب</span>
                      <span className="text-2xl font-bold text-green-600">92%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-green-600 to-emerald-600" style={{ width: '92%' }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* تقارير الحضور */}
        <TabsContent value="attendance" className="space-y-4 sm:space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-b p-4 sm:p-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <PieChart className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600 dark:text-orange-400" />
                إحصائيات الحضور التفصيلية
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">تحليل شامل لحضور وغياب الطلاب</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 sm:pt-6 p-4 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-3 sm:space-y-4">
                  {attendanceData.map((item, index) => (
                    <div key={index} className="p-3 sm:p-5 rounded-xl bg-muted/50 border-2 hover:shadow-lg transition-all">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full ${item.color}`}></div>
                          <span className="font-bold text-sm sm:text-lg">{item.category}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xl sm:text-2xl font-bold">{item.value}%</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">{item.count} طالب</p>
                        </div>
                      </div>
                      <div className="w-full h-2 sm:h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${item.value}%` }}></div>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 sm:p-5 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border-2 border-indigo-200 dark:border-indigo-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs sm:text-sm text-muted-foreground mb-1">إجمالي الطلاب</p>
                        <p className="text-2xl sm:text-3xl font-bold">1,234</p>
                      </div>
                      <Users className="h-8 w-8 sm:h-12 sm:w-12 text-indigo-600" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <div className="relative w-48 h-48 sm:w-72 sm:h-72">
                    <svg viewBox="0 0 100 100" className="transform -rotate-90">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="12" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray="251" strokeDashoffset="38" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#ef4444" strokeWidth="12" strokeDasharray="251" strokeDashoffset="-213" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#eab308" strokeWidth="12" strokeDasharray="251" strokeDashoffset="-233" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#3b82f6" strokeWidth="12" strokeDasharray="251" strokeDashoffset="-246" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-2xl sm:text-4xl font-bold">85%</p>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">معدل الحضور</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* تقارير الاشتراكات */}
        <TabsContent value="subscriptions" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {subscriptionItems.map((sub, index) => (
              <Card key={index} className="border-0 shadow-lg">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <div className={`p-2 sm:p-3 rounded-xl ${sub.color}`}>
                      <Target className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                    </div>
                    <span className="text-xl sm:text-2xl font-bold">{sub.percentage}%</span>
                  </div>
                  <h3 className="font-semibold text-base sm:text-lg mb-2">{sub.type}</h3>
                  <p className="text-2xl sm:text-3xl font-bold mb-1">{sub.count}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {sub.revenue && sub.revenue > 0 ? `${sub.revenue.toLocaleString('ar-EG')} ج.م` : 'لا يوجد إيراد'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                تحليل الاشتراكات التفصيلي
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {subscriptionItems.map((sub, index) => (
                  <div key={index} className="p-5 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-2 border-purple-200 dark:border-purple-800">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl ${sub.color} flex items-center justify-center`}>
                          <Target className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-xl">{sub.type}</h3>
                          <p className="text-sm text-muted-foreground">{sub.count} اشتراك ({sub.percentage}%)</p>
                        </div>
                      </div>
                      {sub.revenue && sub.revenue > 0 && (
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">الإيراد</p>
                          <p className="text-xl font-bold text-green-600">{sub.revenue.toLocaleString('ar-EG')} ج.م</p>
                        </div>
                      )}
                    </div>
                    <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div className={`h-full ${sub.color}`} style={{ width: `${sub.percentage}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* تقارير النظام */}
        <TabsContent value="system" className="space-y-4 sm:space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-950/20 dark:to-blue-950/20 border-b p-4 sm:p-6">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-600 dark:text-cyan-400" />
                استخدام ميزات النظام
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">معدل استخدام المعلمين لميزات المنصة</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 sm:pt-6 p-4 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
                <div className="text-center p-6 rounded-lg bg-muted/50">
                  <ServerCrash className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <h4 className="font-medium text-muted-foreground">لا توجد بيانات متاحة حالياً</h4>
                  <p className="text-sm text-muted-foreground mt-1">سيتم تفعيل هذه الوحدة عند توفر بيانات النظام</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-b p-4 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                  أداء النظام
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-6 space-y-3 sm:space-y-4 p-4 sm:p-6">
                <div className="p-3 sm:p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs sm:text-sm">وقت التشغيل</span>
                    <span className="text-xl sm:text-2xl font-bold text-green-600">99.9%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: '99.9%' }}></div>
                  </div>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs sm:text-sm">سرعة الاستجابة</span>
                    <span className="text-xl sm:text-2xl font-bold text-blue-600">0.8s</span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">متوسط وقت التحميل</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs sm:text-sm">المستخدمون النشطون</span>
                    <span className="text-xl sm:text-2xl font-bold text-purple-600">1,279</span>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground">خلال آخر 24 ساعة</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-b p-4 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600 dark:text-orange-400" />
                  الأخطاء والمشاكل
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-6 space-y-3 sm:space-y-4 p-4 sm:p-6">
                <div className="p-3 sm:p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border-l-4 border-green-500">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs sm:text-sm">أخطاء حرجة</span>
                    <span className="text-xl sm:text-2xl font-bold text-green-600">0</span>
                  </div>
                  <p className="text-xs sm:text-sm text-green-600 mt-1">لا توجد مشاكل حرجة</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs sm:text-sm">تحذيرات</span>
                    <span className="text-xl sm:text-2xl font-bold text-yellow-600">3</span>
                  </div>
                  <p className="text-xs sm:text-sm text-yellow-600 mt-1">تحتاج مراجعة</p>
                </div>
                <div className="p-3 sm:p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs sm:text-sm">معلومات</span>
                    <span className="text-xl sm:text-2xl font-bold text-blue-600">12</span>
                  </div>
                  <p className="text-xs sm:text-sm text-blue-600 mt-1">إشعارات عامة</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
