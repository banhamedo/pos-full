import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Clock, BookOpen, CheckCircle2, Target, TrendingUp, Award, Star, Zap, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

export default function PerformancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const API_SCHEDULE = 'https://refaq.online/backend/teacher_schedule.php';
  const API_PROFILE = 'https://refaq.online/backend/teacher_profile.php';

  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [profile, setProfile] = useState<{ totalHours?: number; rating?: number } | null>(null);

  const teacherId = user?.id ? String(user.id) : '';
  const now = new Date();
  const fromStr = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString().slice(0, 10);
  const toStr = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

  useEffect(() => {
    const load = async () => {
      if (!teacherId) return;
      try {
        const [resSch, resProf] = await Promise.all([
          fetch(`${API_SCHEDULE}?teacher_id=${teacherId}&from=${fromStr}&to=${toStr}`),
          fetch(`${API_PROFILE}?id=${teacherId}`),
        ]);
        const jsonSch = await resSch.json();
        const jsonProf = await resProf.json();
        if (jsonSch?.success && jsonSch?.data) {
          setSessionsList(Array.isArray(jsonSch.data.sessions) ? jsonSch.data.sessions : []);
          setGroups(Array.isArray(jsonSch.data.groups) ? jsonSch.data.groups : []);
        } else {
          setSessionsList([]);
          setGroups([]);
        }
        if (jsonProf?.success && jsonProf?.data) {
          setProfile({ totalHours: Number(jsonProf.data.totalHours || 0), rating: jsonProf.data.rating != null ? Number(jsonProf.data.rating) : undefined });
        } else {
          setProfile(null);
        }
      } catch (e) {
        setSessionsList([]);
        setGroups([]);
        setProfile(null);
        toast({ title: 'خطأ', description: 'تعذر تحميل بيانات الأداء', variant: 'destructive' });
      }
    };
    load();
  }, [teacherId]);

  const sessionsThisMonth = useMemo(() => (
    sessionsList.filter((s) => {
      const d = new Date(s.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
  ), [sessionsList, now]);

  const completedSessionsMonth = useMemo(
    () => sessionsThisMonth.filter((s) => (s.status === 'completed') || (new Date(s.date) < now && s.status !== 'cancelled')),
    [sessionsThisMonth, now]
  );
  const reportsSubmitted = useMemo(
    () => sessionsThisMonth.filter((s) => ((s.status === 'completed') || (new Date(s.date) < now && s.status !== 'cancelled')) && s.note && String(s.note).trim() !== '').length,
    [sessionsThisMonth, now]
  );

  const totalHoursMonth = useMemo(() => completedSessionsMonth.reduce((sum, s) => sum + (Number(s.duration || 0) / 60), 0), [completedSessionsMonth]);
  const reportPercentage = useMemo(() => completedSessionsMonth.length > 0 ? (reportsSubmitted / completedSessionsMonth.length) * 100 : 0, [completedSessionsMonth, reportsSubmitted]);

  // هدف الساعات الشهرية
  const monthlyGoal = 40;
  const goalProgress = (totalHoursMonth / monthlyGoal) * 100;
  
  // التقييم العام
  const overallRating = profile?.rating != null ? Number(profile.rating) : 0;
  // لا يوجد مصدر رضا الطلاب حتى الآن؛ نستخدم نسبة التقارير كمؤشر مبدئي
  const studentSatisfaction = Math.min(100, Math.max(0, Math.round(reportPercentage)));

  // بيانات المخططات الديناميكية
  const weeklyData = useMemo(() => {
    // آخر 4 أسابيع بناءً على تاريخ الجلسة
    const map: Record<string, { weekLabel: string; hours: number; sessions: number; order: number }> = {};
    const toMonday = (d: Date) => {
      const day = d.getDay();
      const diff = (day === 0 ? -6 : 1) - day; // إلى الاثنين
      const nd = new Date(d);
      nd.setDate(d.getDate() + diff);
      nd.setHours(0,0,0,0);
      return nd;
    };
    sessionsList.forEach((s) => {
      const considered = (s.status === 'completed') || (new Date(s.date) < now && s.status !== 'cancelled');
      if (!considered) return;
      const ds = new Date(s.date);
      const monday = toMonday(ds);
      const key = monday.toISOString().slice(0,10);
      const order = Number(monday.getTime());
      if (!map[key]) {
        map[key] = { weekLabel: `الأسبوع ${Object.keys(map).length + 1}`, hours: 0, sessions: 0, order };
      }
      map[key].hours += Number(s.duration || 0) / 60;
      map[key].sessions += 1;
    });
    const arr = Object.values(map).sort((a,b) => a.order - b.order);
    // آخر 4 فقط
    const last4 = arr.slice(-4);
    return last4.map((x, idx) => ({ week: `الأسبوع ${idx+1}`, hours: Number(x.hours.toFixed(1)), sessions: x.sessions }));
  }, [sessionsList]);

  const monthlyData = useMemo(() => {
    // آخر 6 شهور: مجموع الساعات لكل شهر
    const map: Record<string, { ym: string; hours: number; order: number }> = {};
    sessionsList.forEach((s) => {
      const considered = (s.status === 'completed') || (new Date(s.date) < now && s.status !== 'cancelled');
      if (!considered) return;
      const ds = new Date(s.date);
      const ym = `${ds.getFullYear()}-${String(ds.getMonth()+1).padStart(2,'0')}`;
      const order = ds.getFullYear()*12 + ds.getMonth();
      if (!map[ym]) map[ym] = { ym, hours: 0, order };
      map[ym].hours += Number(s.duration || 0) / 60;
    });
    const formatter = new Intl.DateTimeFormat('ar-EG', { month: 'long' });
    const arr = Object.values(map).sort((a,b) => a.order - b.order);
    const last6 = arr.slice(-6);
    return last6.map((x) => {
      const [y, m] = x.ym.split('-').map(Number);
      const label = formatter.format(new Date(y, (m||1)-1, 1));
      return { month: label, hours: Number(x.hours.toFixed(1)) };
    });
  }, [sessionsList]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-yellow-500/10 p-10 rounded-3xl border-2 border-amber-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-amber-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-orange-400/20 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4 mb-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 shadow-xl">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-5xl font-black text-foreground tracking-tight bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent dark:from-amber-400 dark:to-orange-400">
                الأداء والإحصائيات
              </h1>
            </div>
            <p className="text-lg text-muted-foreground font-semibold mr-20">
              تتبع أدائك وساعاتك والحصص المكتملة
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <div className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 shadow-xl">
              <Star className="h-6 w-6 text-white fill-white" />
              <span className="text-2xl font-black text-white">{overallRating}</span>
            </div>
            <span className="text-sm text-muted-foreground font-bold">التقييم العام</span>
          </div>
        </div>
      </div>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-2 border-border/50 hover:border-blue-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">ساعات هذا الشهر</p>
                <p className="text-4xl font-black text-foreground">{totalHoursMonth.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground mt-1">ساعة تدريس</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Clock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-emerald-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">الحصص المكتملة</p>
                <p className="text-4xl font-black text-emerald-600 dark:text-emerald-400">{completedSessionsMonth.length}</p>
                <p className="text-xs text-muted-foreground mt-1">حصة ناجحة</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10">
                <BookOpen className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-purple-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">التقارير المقدمة</p>
                <p className="text-4xl font-black text-foreground">{reportsSubmitted}</p>
                <p className="text-xs text-muted-foreground mt-1">تقرير مكتمل</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/10">
                <CheckCircle2 className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-amber-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">نسبة التقارير</p>
                <p className="text-4xl font-black text-amber-600 dark:text-amber-400">{reportPercentage.toFixed(0)}%</p>
                <p className="text-xs text-muted-foreground mt-1">معدل الإنجاز</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10">
                <TrendingUp className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* التقدم والإنجازات */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* التقدم نحو الهدف */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10">
                <Target className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              التقدم نحو الهدف الشهري
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-muted-foreground">الهدف: {monthlyGoal} ساعة شهرياً</span>
              <span className="text-2xl font-black">{totalHoursMonth.toFixed(1)} / {monthlyGoal}</span>
            </div>
            <div className="space-y-2">
              <Progress value={Math.min(goalProgress, 100)} className="h-6" />
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {Math.min(goalProgress, 100).toFixed(0)}% مكتمل
                </span>
                {goalProgress < 100 && (
                  <span className="font-bold text-muted-foreground">
                    متبقي {(monthlyGoal - totalHoursMonth).toFixed(1)} ساعة
                  </span>
                )}
              </div>
            </div>
            {goalProgress >= 100 ? (
              <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-2 border-emerald-300 dark:border-emerald-700">
                <div className="flex items-center gap-3">
                  <Award className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="font-black text-emerald-700 dark:text-emerald-300 text-lg">
                      🎉 تهانينا! لقد حققت هدفك الشهري!
                    </p>
                    <p className="text-sm text-muted-foreground font-bold">
                      استمر في العمل الرائع
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-3">
                  <Zap className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
                    متبقي {(monthlyGoal - totalHoursMonth).toFixed(1)} ساعة للوصول للهدف
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* الإنجازات والتقييم */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-amber-500/10 to-orange-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10">
                <Award className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              الإنجازات والتقييم
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* التقييم العام */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border-2 border-amber-200 dark:border-amber-800 text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star 
                    key={star} 
                    className={`h-8 w-8 ${star <= Math.floor(overallRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                  />
                ))}
              </div>
              <p className="text-5xl font-black text-amber-600 dark:text-amber-400 mb-2">
                {overallRating}
              </p>
              <p className="text-sm text-muted-foreground font-bold">من 5.0</p>
            </div>

            {/* رضا الطلاب */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-muted-foreground">رضا الطلاب</span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {studentSatisfaction}%
                </span>
              </div>
              <Progress value={studentSatisfaction} className="h-4" />
            </div>

            {/* الشارات */}
            <div className="space-y-3">
              <p className="text-base font-bold text-muted-foreground">الشارات المكتسبة</p>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800 text-center">
                  <Award className="h-8 w-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                  <p className="text-xs font-bold">معلم متميز</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border-2 border-emerald-200 dark:border-emerald-800 text-center">
                  <Star className="h-8 w-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2 fill-emerald-600 dark:fill-emerald-400" />
                  <p className="text-xs font-bold">أعلى تقييم</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/20 border-2 border-purple-200 dark:border-purple-800 text-center">
                  <CheckCircle2 className="h-8 w-8 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
                  <p className="text-xs font-bold">100+ حصة</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الرسوم البيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ساعات العمل الأسبوعية */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-blue-500/10 to-indigo-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              ساعات العمل الأسبوعية
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      direction: 'rtl',
                    }}
                    formatter={(value: number) => [`${value} ساعة`]}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="الساعات"
                    stroke="#3b82f6"
                    fill="url(#colorHours)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* الأداء الشهري */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-purple-500/10 to-pink-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/10">
                <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              الأداء الشهري
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      direction: 'rtl',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="hours" name="الساعات" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
