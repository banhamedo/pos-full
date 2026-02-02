import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// تم استبدال البيانات التجريبية بجلب فعلي من الباك اند
import { Search, Mail, Phone, AlertTriangle, CheckCircle2, XCircle, Clock, Users, Calendar, MessageSquare, UserCheck, TrendingUp, Send, Bell, Video } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export default function TeachersMonitorPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [assignedTeachers, setAssignedTeachers] = useState<string[]>([]);
  const [todayStr, setTodayStr] = useState<string>('');
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [isAttendanceDialogOpen, setIsAttendanceDialogOpen] = useState(false);
  const [isZoomDialogOpen, setIsZoomDialogOpen] = useState(false);
  const [zoomLink, setZoomLink] = useState('');
  const [attendanceNote, setAttendanceNote] = useState('');
  const { toast } = useToast();

  const API_URL = 'https://refaq.online/backend/supervisor_monitor.php';
  const USERS_API = 'https://refaq.online/backend/users.php';

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch(API_URL);
        const json = await res.json();
        if (json?.success && json.data) {
          setTeachers(Array.isArray(json.data.teachers) ? json.data.teachers : []);
          setGroups(Array.isArray(json.data.groups) ? json.data.groups : []);
          setStudents(Array.isArray(json.data.students) ? json.data.students : []);
          setSessionsList(Array.isArray(json.data.sessions) ? json.data.sessions : []);
          setTodayStr(String(json.data.today || ''));
        } else {
          toast({ title: 'خطأ', description: 'تعذر تحميل بيانات المتابعة', variant: 'destructive' });
        }
      } catch (e) {
        toast({ title: 'خطأ', description: 'تعذر الاتصال بالخادم', variant: 'destructive' });
      }
    };
    const loadAssigned = async () => {
      try {
        if (!user?.id) return;
        const res = await fetch(`${USERS_API}?role=supervisor&id=${encodeURIComponent(user.id)}`);
        const json = await res.json();
        if (json?.success && Array.isArray(json.data) && json.data[0]) {
          const sup = json.data[0];
          setAssignedTeachers(Array.isArray(sup.assignedTeachers) ? sup.assignedTeachers.map((x: any) => String(x)) : []);
        } else {
          setAssignedTeachers([]);
        }
      } catch (e) {
        setAssignedTeachers([]);
      }
    };
    loadData();
    loadAssigned();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getTeacherStats = (teacherId: string) => {
    const teacherSessions = sessionsList.filter(s => s.teacherId === teacherId);
    const completed = teacherSessions.filter(s => s.status === 'completed');
    const reportsSubmitted = completed.filter(s => s.reportSubmitted).length;
    const reportPercentage = completed.length > 0 ? (reportsSubmitted / completed.length) * 100 : 100;
    const today = todayStr || new Date().toISOString().slice(0,10);
    const todaySessions = teacherSessions.filter(s => s.date === today);
    return { 
      completed: completed.length, 
      reportPercentage,
      todaySessions,
      totalSessions: teacherSessions.length
    };
  };

  const getGroup = (groupId: string) => groups.find(g => String(g.id) === String(groupId));

  const handleMarkAttendance = (session: any, teacher: any, attended: boolean) => {
    setSelectedSession(session);
    setSelectedTeacher(teacher);
    setAttendanceNote('');
    
    if (attended) {
      // تسجيل حضور مباشر
      toast({
        title: "تم تسجيل الحضور",
        description: `تم تسجيل حضور ${teacher.name} للحصة`,
      });
    } else {
      // فتح نافذة لسبب الغياب
      setIsAttendanceDialogOpen(true);
    }
  };

  const confirmAbsence = () => {
    if (selectedTeacher && selectedSession) {
      toast({
        title: "تم تسجيل الغياب",
        description: `تم تسجيل غياب ${selectedTeacher.name} عن الحصة`,
        variant: "destructive",
      });
      setIsAttendanceDialogOpen(false);
      setSelectedSession(null);
      setSelectedTeacher(null);
      setAttendanceNote('');
    }
  };

  // إرسال رابط Zoom للمعلم
  const openZoomDialog = (teacher: any, session: any) => {
    setSelectedTeacher(teacher);
    setSelectedSession(session);
    setZoomLink('');
    setIsZoomDialogOpen(true);
  };

  const sendZoomLink = () => {
    if (!zoomLink.trim()) {
      toast({
        title: "خطأ",
        description: "الرجاء إدخال رابط Zoom",
        variant: "destructive",
      });
      return;
    }

    if (selectedTeacher && selectedSession) {
      const group = getGroup(selectedSession.groupId);
      
      // حفظ الرابط في الحصة
      setSessionsList(sessionsList.map(session =>
        session.id === selectedSession.id
          ? { ...session, zoomLink: zoomLink }
          : session
      ));
      
      const message = `مرحباً ${selectedTeacher.name}،\n\nرابط حصة ${group?.name} في ${selectedSession.time}:\n${zoomLink}\n\nنتمنى لك حصة موفقة!`;
      
      // فتح واتساب مع الرسالة
      const whatsappUrl = `https://wa.me/${selectedTeacher.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      
      toast({
        title: "تم إرسال رابط Zoom",
        description: `تم إرسال رابط الحصة إلى ${selectedTeacher.name} وحفظه`,
      });

      setIsZoomDialogOpen(false);
      setZoomLink('');
      setSelectedTeacher(null);
      setSelectedSession(null);
    }
  };

  // تذكير أولياء الأمور
  const remindParent = (teacher: any, session: any) => {
    const group = getGroup(session.groupId);
    
    // الحصول على جميع الطلاب الذين يدرسون مع هذا المعلم
    const teacherStudents = students.filter(student => 
      student.teacherId === teacher.id && 
      student.status === 'active'
    );
    
    if (teacherStudents.length === 0) {
      toast({
        title: "لا يوجد طلاب",
        description: "لا يوجد طلاب نشطون مع هذا المعلم",
        variant: "destructive",
      });
      return;
    }
    
    // إرسال رسالة لكل ولي أمر
    let sentCount = 0;
    teacherStudents.forEach((student, index) => {
      const parentPhone = student.parentPhone || student.phone;
      const message = `تذكير: حصة ${group?.name} مع المعلم ${teacher.name} اليوم في ${session.time}.\n\nالطالب: ${student.name}\nنتمنى حضور الطالب في الموعد.`;
      
      // فتح واتساب مع الرسالة (مع تأخير بسيط بين كل رسالة)
      setTimeout(() => {
        const whatsappUrl = `https://wa.me/${parentPhone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
      }, index * 1000); // تأخير ثانية واحدة بين كل رسالة
      
      sentCount++;
    });
    
    toast({
      title: "تم إرسال التذكيرات",
      description: `تم إرسال ${sentCount} تذكير لأولياء أمور طلاب ${group?.name}`,
    });
  };

  // فلترة حسب البحث
  const searchedTeachers = teachers.filter(teacher => {
    const q = (searchQuery || '').toLowerCase();
    const name = String(teacher.name || '').toLowerCase();
    const email = String(teacher.email || '').toLowerCase();
    const spec = String(teacher.specialization || '').toLowerCase();
    return name.includes(q) || email.includes(q) || spec.includes(q);
  });

  // إظهار المعلمين المعيّنين فقط لهذا المشرف
  const filteredTeachers = searchedTeachers.filter(t => assignedTeachers.includes(String(t.id)));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-cyan-500/20 via-blue-500/15 to-indigo-500/10 p-10 rounded-3xl border-2 border-cyan-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-cyan-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-cyan-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-indigo-400/20 rounded-full blur-3xl"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 shadow-xl">
              <Users className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-5xl font-black text-foreground tracking-tight bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent dark:from-cyan-400 dark:to-blue-400">
              متابعة المعلمين
            </h1>
          </div>
          <p className="text-lg text-muted-foreground font-semibold mr-20">
            مراقبة أداء وحضور المعلمين في الحصص اليومية
          </p>
        </div>
      </div>

      {/* البحث */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="بحث عن معلم..." 
              className="pr-12 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredTeachers.length === 0 && (
          <Card className="shadow-xl border-2 border-border/50 col-span-1 lg:col-span-2">
            <CardContent className="py-14 text-center text-muted-foreground font-semibold">
              لا توجد نتائج مطابقة. تأكد من وجود معلمين في قاعدة البيانات أو غيّر معيار البحث.
            </CardContent>
          </Card>
        )}
        {filteredTeachers.map((teacher) => {
          const stats = getTeacherStats(teacher.id);
          return (
            <Card key={teacher.id} className="shadow-xl border-2 border-border/50 hover:border-cyan-400/50 transition-all hover:shadow-2xl">
              <CardHeader className="bg-gradient-to-r from-cyan-500/10 to-blue-500/5 border-b-2 border-border/50 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg flex items-center justify-center text-white text-2xl font-black">
                      {teacher.name.charAt(0)}
                    </div>
                    <div>
                      <CardTitle className="text-2xl font-black mb-2">{teacher.name}</CardTitle>
                      <Badge className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white border-0 font-bold">
                        {teacher.specialization}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      className="h-9"
                      onClick={() => navigate(`/supervisor/notes?entity_type=teacher&entity_id=${teacher.id}`)}
                    >
                      ملاحظات
                    </Button>
                  </div>
                  <Badge className={`font-black text-base px-4 py-2 ${
                    teacher.status === 'active' 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white' 
                      : 'bg-gray-400 text-white'
                  }`}>
                    {teacher.status === 'active' ? '✓ نشط' : '✗ غير نشط'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                {/* معلومات الاتصال */}
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <Mail className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                    <span className="text-sm font-semibold">{teacher.email}</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <Phone className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-semibold" dir="ltr">{teacher.phone}</span>
                  </div>
                </div>

                {/* نسبة تقديم التقارير */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border-2 border-amber-200 dark:border-amber-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-muted-foreground flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      نسبة تقديم التقارير
                    </span>
                    <div className="flex items-center gap-2">
                      {stats.reportPercentage >= 80 ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      )}
                      <span className="text-xl font-black">{stats.reportPercentage.toFixed(0)}%</span>
                    </div>
                  </div>
                  <Progress value={stats.reportPercentage} className="h-3" />
                </div>

                {/* الإحصائيات */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border-2 border-emerald-200 dark:border-emerald-800 text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">المكتملة</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats.completed}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800 text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">الساعات</p>
                    <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{teacher.totalHours}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/20 border-2 border-purple-200 dark:border-purple-800 text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">اليوم</p>
                    <p className="text-2xl font-black text-purple-600 dark:text-purple-400">{stats.todaySessions.length}</p>
                  </div>
                </div>

                {/* حصص اليوم */}
                {stats.todaySessions.length > 0 && (
                  <div className="space-y-3">
                    <Label className="text-base font-black flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      حصص اليوم ({stats.todaySessions.length})
                    </Label>
                    {stats.todaySessions.map((session) => {
                      const group = getGroup(session.groupId);
                      return (
                        <div 
                          key={session.id}
                          className="p-4 rounded-xl bg-gradient-to-r from-muted/50 to-muted/30 border-2 border-border/50"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/10">
                                <Users className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                              </div>
                              <div>
                                <p className="font-black text-base">{group?.name}</p>
                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {session.time}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {group?.studentCount} طالب
                                  </span>
                                </div>
                              </div>
                            </div>
                            <Badge className={`font-bold ${
                              session.status === 'completed' ? 'bg-emerald-500' :
                              session.status === 'cancelled' ? 'bg-red-500' :
                              'bg-amber-500'
                            } text-white`}>
                              {session.status === 'completed' ? 'مكتملة' :
                               session.status === 'cancelled' ? 'ملغاة' : 'مجدولة'}
                            </Badge>
                          </div>

                          {/* أزرار الحضور */}
                          {session.status === 'scheduled' && (
                            <div className="space-y-3 mt-3">
                              <div className="grid grid-cols-2 gap-3">
                                <Button
                                  onClick={() => handleMarkAttendance(session, teacher, true)}
                                  className="gap-2 py-5 font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                                >
                                  <UserCheck className="h-5 w-5" />
                                  حضر
                                </Button>
                                <Button
                                  onClick={() => handleMarkAttendance(session, teacher, false)}
                                  variant="outline"
                                  className="gap-2 py-5 font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-400 dark:hover:bg-red-950/30"
                                >
                                  <XCircle className="h-5 w-5" />
                                  غائب
                                </Button>
                              </div>
                              
                              {/* أزرار إرسال التقرير وتذكير ولي الأمر */}
                              <div className="grid grid-cols-2 gap-3">
                                <Button
                                  onClick={() => openZoomDialog(teacher, session)}
                                  variant="outline"
                                  className="gap-2 py-5 font-bold hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 dark:hover:bg-blue-950/30"
                                >
                                  <Video className="h-5 w-5" />
                                  إرسال رابط Zoom
                                </Button>
                                <Button
                                  onClick={() => remindParent(teacher, session)}
                                  variant="outline"
                                  className="gap-2 py-5 font-bold hover:bg-amber-50 hover:text-amber-600 hover:border-amber-400 dark:hover:bg-amber-950/30"
                                >
                                  <Bell className="h-5 w-5" />
                                  تذكير أولياء الأمور
                                </Button>
                              </div>
                            </div>
                          )}

                          {session.status === 'completed' && (
                            <div className="flex items-center gap-2 mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-400/30">
                              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                                حضر المعلم وأكمل الحصة
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {stats.todaySessions.length === 0 && (
                  <div className="text-center p-6 rounded-xl bg-muted/30">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-bold text-muted-foreground">لا توجد حصص اليوم</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialog تسجيل الغياب */}
      <Dialog open={isAttendanceDialogOpen} onOpenChange={setIsAttendanceDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-red-500/20 to-rose-500/10">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              تسجيل غياب المعلم
            </DialogTitle>
            <DialogDescription className="text-base">
              تسجيل غياب <span className="font-bold text-foreground">{selectedTeacher?.name}</span> عن حصة{' '}
              <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                سبب الغياب (اختياري)
              </Label>
              <Textarea
                placeholder="أضف سبب غياب المعلم..."
                className="resize-none h-24 text-base"
                value={attendanceNote}
                onChange={(e) => setAttendanceNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAttendanceDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              onClick={confirmAbsence}
              className="bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600"
            >
              تأكيد الغياب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إرسال رابط Zoom */}
      <Dialog open={isZoomDialogOpen} onOpenChange={setIsZoomDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/10">
                <Video className="h-6 w-6 text-blue-600" />
              </div>
              إرسال رابط Zoom
            </DialogTitle>
            <DialogDescription className="text-base">
              إرسال رابط الحصة للمعلم <span className="font-bold text-foreground">{selectedTeacher?.name}</span>
              {' '}لحصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="zoom-link" className="text-base font-bold flex items-center gap-2">
                <Video className="h-4 w-4" />
                رابط Zoom
              </Label>
              <Input
                id="zoom-link"
                placeholder="https://zoom.us/j/..."
                className="h-12 text-base"
                value={zoomLink}
                onChange={(e) => setZoomLink(e.target.value)}
                dir="ltr"
              />
              <p className="text-sm text-muted-foreground">
                أدخل رابط Zoom الخاص بالحصة
              </p>
            </div>
            
            {/* معاينة الرسالة */}
            {zoomLink && (
              <div className="p-4 rounded-xl bg-muted/50 border-2 border-border/50">
                <Label className="text-sm font-bold text-muted-foreground mb-2 block">معاينة الرسالة:</Label>
                <div className="text-sm space-y-1 whitespace-pre-wrap">
                  <p>مرحباً {selectedTeacher?.name}،</p>
                  <p className="mt-2">رابط حصة {selectedSession && getGroup(selectedSession.groupId)?.name} في {selectedSession?.time}:</p>
                  <p className="text-blue-600 font-medium break-all" dir="ltr">{zoomLink}</p>
                  <p className="mt-2">نتمنى لك حصة موفقة!</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsZoomDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              onClick={sendZoomLink}
              disabled={!zoomLink.trim()}
              className="gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              <Send className="h-4 w-4" />
              إرسال عبر واتساب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
