import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StatCard from '@/components/dashboard/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// تم استبدال البيانات التجريبية بجلب فعلي من الباك اند
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Calendar,
  Clock,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Play,
  ChevronRight,
  Users,
  TrendingUp,
  Wallet,
  Star,
  Video,
  Send,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [zoomLink, setZoomLink] = useState('');
  const [hourlyRate, setHourlyRate] = useState<number>(0);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [todayStr, setTodayStr] = useState<string>('');
  
  // محاكاة بيانات المعلم الحالي (محمود علي - ID: 1)
  const currentTeacherId = (typeof window !== 'undefined' && window.localStorage.getItem('teacher_id')) || '1';
  const teacherName = (typeof window !== 'undefined' && window.localStorage.getItem('teacher_name')) || '';
  const API_URL = `https://refaq.online/backend/teacher_dashboard.php?teacher_id=${currentTeacherId}`;

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch(API_URL);
        const json = await res.json();
        if (json?.success && json.data) {
          setSessionsList(Array.isArray(json.data.sessions) ? json.data.sessions : []);
          setGroups(Array.isArray(json.data.groups) ? json.data.groups : []);
          setHourlyRate(Number(json.data.hourlyRate || 0));
          setWalletBalance(Number(json.data.walletBalance || 0));
          setTodayStr(String(json.data.today || ''));
        } else {
          toast({ title: 'خطأ', description: 'تعذر تحميل بيانات المعلم', variant: 'destructive' });
        }
      } catch (e) {
        toast({ title: 'خطأ', description: 'تعذر الاتصال بالخادم', variant: 'destructive' });
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const teacherSessions = sessionsList.filter(s => String(s.teacherId) === currentTeacherId);
  const todaySessions = teacherSessions.filter(s => s.date === (todayStr || new Date().toISOString().slice(0,10)));
  const completedSessions = teacherSessions.filter(s => s.status === 'completed');
  const pendingReports = completedSessions.filter(s => !s.reportSubmitted);
  
  // حساب الساعات المتراكمة
  const totalHours = completedSessions.reduce((sum, s) => sum + (s.duration / 60), 0);
  // hourlyRate و walletBalance تأتي الآن من الباك اند

  const getGroup = (groupId: string) => groups.find(g => String(g.id) === String(groupId));

  const handleStartSession = (session: any) => {
    setSelectedSession(session);
    // إذا كان هناك رابط محفوظ من المشرف، عرضه تلقائياً
    setZoomLink(session.zoomLink || '');
    setIsStartDialogOpen(true);
  };

  const confirmStartSession = () => {
    if (selectedSession) {
      const group = getGroup(selectedSession.groupId);
      
      // إذا كان هناك رابط Zoom، فتحه في نافذة جديدة
      if (zoomLink.trim()) {
        // فتح رابط Zoom
        window.open(zoomLink, '_blank');
        
        // إرسال الرابط للطلاب عبر واتساب
        const message = `مرحباً،\n\nرابط حصة ${group?.name} اليوم في ${selectedSession.time}:\n${zoomLink}\n\nنتمنى لكم حصة موفقة!`;
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
      }
      
      toast({
        title: "تم بدء الحصة",
        description: zoomLink ? `تم فتح رابط Zoom وإرسال الرابط للطلاب` : `تم بدء حصة ${group?.name} بنجاح`,
      });
      setIsStartDialogOpen(false);
      setSelectedSession(null);
      setZoomLink('');
      // الانتقال لصفحة تنفيذ الحصص
      navigate('/dashboard/execute');
    }
  };

  const handleSubmitReport = (session: any) => {
    navigate('/dashboard/my-reports');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-indigo-500/20 via-purple-500/15 to-pink-500/10 p-10 rounded-3xl border-2 border-indigo-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-indigo-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-indigo-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-400/20 rounded-full blur-3xl"></div>
        <div className="relative z-10">
          <h1 className="text-5xl font-black text-foreground mb-2 tracking-tight bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-purple-400">
            لوحة تحكم المعلم
          </h1>
          <p className="text-lg text-muted-foreground font-semibold">مرحباً، {teacherName || 'معلم'} 👋</p>
        </div>
      </div>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card 
          className="border-2 border-border/50 hover:border-blue-400/50 transition-all hover:shadow-xl cursor-pointer active:scale-95"
          onClick={() => navigate('/dashboard/schedule')}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">حصص اليوم</p>
                <p className="text-4xl font-black text-foreground">{todaySessions.length}</p>
                <p className="text-xs text-muted-foreground mt-1">حصة مجدولة</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Calendar className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border-2 border-border/50 hover:border-emerald-400/50 transition-all hover:shadow-xl cursor-pointer active:scale-95"
          onClick={() => navigate('/dashboard/execute')}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">الحصص المكتملة</p>
                <p className="text-4xl font-black text-emerald-600 dark:text-emerald-400">{completedSessions.length}</p>
                <p className="text-xs text-muted-foreground mt-1">هذا الشهر</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border-2 border-border/50 hover:border-purple-400/50 transition-all hover:shadow-xl cursor-pointer active:scale-95"
          onClick={() => navigate('/dashboard/performance')}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">الساعات المتراكمة</p>
                <p className="text-4xl font-black text-foreground">{totalHours.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground mt-1">ساعة تدريس</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/10">
                <Clock className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border-2 border-border/50 hover:border-amber-400/50 transition-all hover:shadow-xl cursor-pointer active:scale-95"
          onClick={() => navigate('/dashboard/performance')}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">رصيد المحفظة</p>
                <p className="text-4xl font-black text-amber-600 dark:text-amber-400">{walletBalance.toLocaleString('ar-EG')}</p>
                <p className="text-xs text-muted-foreground mt-1">جنيه مصري</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10">
                <Wallet className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* المحتوى الرئيسي */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* حصص اليوم */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-blue-500/10 to-indigo-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              حصص اليوم
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-6">
            {todaySessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="p-6 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/10 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-lg font-bold text-muted-foreground">لا توجد حصص مجدولة اليوم</p>
                <p className="text-sm text-muted-foreground mt-2">استمتع بيومك! 🎉</p>
              </div>
            ) : (
              todaySessions.map((session) => {
                const group = getGroup(session.groupId);
                return (
                  <div
                    key={session.id}
                    className="p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <p className="font-black text-foreground text-lg mb-1">{group?.name}</p>
                        <p className="text-sm text-muted-foreground font-bold">{group?.level}</p>
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex items-center gap-1 text-sm font-bold">
                            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            {session.time}
                          </div>
                          <div className="flex items-center gap-1 text-sm font-bold">
                            <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            {group?.studentCount} طالب
                          </div>
                        </div>
                      </div>
                    </div>
                    <Button 
                      onClick={() => handleStartSession(session)}
                      className="w-full gap-2 font-bold bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 shadow-lg"
                    >
                      <Play className="h-4 w-4" />
                      بدء الحصة الآن
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* التقارير الناقصة */}
        <Card className="shadow-xl border-2 border-border/50">
          <CardHeader className="bg-gradient-to-r from-amber-500/10 to-orange-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10">
                <FileText className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              التقارير المطلوبة
              {pendingReports.length > 0 && (
                <Badge className="bg-red-500 text-white font-bold">
                  {pendingReports.length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-6">
            {pendingReports.length === 0 ? (
              <div className="text-center py-12">
                <div className="p-6 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/10 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">جميع التقارير مقدمة</p>
                <p className="text-sm text-muted-foreground mt-2">أحسنت! استمر في العمل الرائع ⭐</p>
              </div>
            ) : (
              pendingReports.map((session) => {
                const group = getGroup(session.groupId);
                return (
                  <div
                    key={session.id}
                    className="p-5 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/20 border-2 border-red-200 dark:border-red-800"
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-black text-foreground text-lg mb-1">{group?.name}</p>
                        <p className="text-sm text-muted-foreground font-bold">
                          {new Date(session.date).toLocaleDateString('ar-EG')} • {session.time}
                        </p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => handleSubmitReport(session)}
                      variant="outline" 
                      className="w-full gap-2 font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-400 dark:hover:bg-red-950/30"
                    >
                      تقديم التقرير
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* الحصص القادمة */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardHeader className="bg-gradient-to-r from-purple-500/10 to-pink-500/5 border-b-2 border-border/50">
          <CardTitle className="flex items-center gap-3 text-2xl font-black">
            <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/10">
              <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            الحصص القادمة
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {teacherSessions
              .filter(s => s.status === 'scheduled' && s.date >= (todayStr || new Date().toISOString().slice(0,10)))
              .slice(0, 6)
              .map((session) => {
                const group = getGroup(session.groupId);
                return (
                  <div
                    key={session.id}
                    className="p-5 rounded-xl border-2 border-border/50 bg-gradient-to-br from-muted/30 to-muted/10 hover:shadow-lg hover:border-purple-400/50 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-base px-3 py-1">
                        {session.time}
                      </Badge>
                      <span className="text-sm text-muted-foreground font-bold">
                        {new Date(session.date).toLocaleDateString('ar-EG', { 
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short'
                        })}
                      </span>
                    </div>
                    <p className="font-black text-foreground text-lg mb-1">{group?.name}</p>
                    <p className="text-sm text-muted-foreground font-bold">{group?.level}</p>
                    <div className="flex items-center gap-2 mt-3 text-sm font-bold">
                      <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      {group?.studentCount} طالب
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {/* Dialog بدء الحصة */}
      <Dialog open={isStartDialogOpen} onOpenChange={setIsStartDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Play className="h-6 w-6 text-blue-600" />
              </div>
              بدء الحصة
            </DialogTitle>
            <DialogDescription className="text-base">
              هل أنت متأكد من بدء حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>؟
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {selectedSession && (
              <>
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-muted-foreground">الوقت:</span>
                      <span className="text-lg font-black">{selectedSession.time}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-muted-foreground">المدة:</span>
                      <span className="text-lg font-black">{selectedSession.duration} دقيقة</span>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/20 border-2 border-purple-200 dark:border-purple-800">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-muted-foreground">عدد الطلاب:</span>
                      <span className="text-lg font-black">{getGroup(selectedSession.groupId)?.studentCount} طالب</span>
                    </div>
                  </div>
                </div>

                {/* حقل رابط Zoom */}
                <div className="space-y-2 pt-2 border-t-2 border-border/30">
                  <Label htmlFor="zoom-link-teacher" className="text-base font-bold flex items-center gap-2">
                    <Video className="h-4 w-4 text-blue-600" />
                    رابط Zoom {selectedSession?.zoomLink && <Badge className="bg-green-500 text-white text-xs">تم الإرسال من المشرف</Badge>}
                  </Label>
                  <Input
                    id="zoom-link-teacher"
                    placeholder="https://zoom.us/j/..."
                    className="h-12 text-base"
                    value={zoomLink}
                    onChange={(e) => setZoomLink(e.target.value)}
                    dir="ltr"
                  />
                  {selectedSession?.zoomLink ? (
                    <p className="text-sm text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4" />
                      تم استلام الرابط من المشرف - يمكنك تعديله إذا لزم الأمر
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      سيتم إرسال الرابط للطلاب عبر واتساب عند بدء الحصة
                    </p>
                  )}
                </div>

                {/* معاينة الرسالة */}
                {zoomLink && (
                  <div className="p-4 rounded-xl bg-muted/50 border-2 border-border/50">
                    <Label className="text-sm font-bold text-muted-foreground mb-2 block">معاينة الرسالة:</Label>
                    <div className="text-sm space-y-1 whitespace-pre-wrap">
                      <p>مرحباً،</p>
                      <p className="mt-2">رابط حصة {getGroup(selectedSession.groupId)?.name} اليوم في {selectedSession.time}:</p>
                      <p className="text-blue-600 font-medium break-all" dir="ltr">{zoomLink}</p>
                      <p className="mt-2">نتمنى لكم حصة موفقة!</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsStartDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              onClick={confirmStartSession}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 gap-2"
            >
              <Play className="h-4 w-4" />
              {zoomLink ? 'بدء وإرسال الرابط' : 'بدء الحصة الآن'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
