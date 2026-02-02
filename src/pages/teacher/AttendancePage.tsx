import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { UserCheck, Save, Users, CheckCircle2, XCircle, AlertCircle, MessageSquare, Clock, Star, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AttendanceRecord {
  studentId: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  note?: string;
  lateMinutes?: number;
  rating?: number;
}

export default function AttendancePage() {
  const { user } = useAuth();
  const API_SCHEDULE = 'https://refaq.online/backend/teacher_schedule.php';
  const API_STUDENTS = 'https://refaq.online/backend/students.php';
  const API_ATTEND = 'https://refaq.online/backend/attendance.php';

  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord>>({});
  const [sessionNotes, setSessionNotes] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const teacherId = user?.id ? String(user.id) : '';
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySessions = sessionsList.filter(
    (s) => String(s.teacherId) === teacherId && s.date === todayStr && s.status === 'scheduled'
  );

  useEffect(() => {
    const load = async () => {
      if (!teacherId) return;
      try {
        const [resSch, resStu] = await Promise.all([
          fetch(`${API_SCHEDULE}?teacher_id=${teacherId}`),
          fetch(API_STUDENTS),
        ]);
        const jsonSch = await resSch.json();
        const jsonStu = await resStu.json();
        if (jsonSch?.success && jsonSch?.data) {
          setSessionsList(Array.isArray(jsonSch.data.sessions) ? jsonSch.data.sessions : []);
          setGroups(Array.isArray(jsonSch.data.groups) ? jsonSch.data.groups : []);
        } else { setSessionsList([]); setGroups([]); }
        if (jsonStu?.success && Array.isArray(jsonStu.data)) {
          setStudentsList(jsonStu.data);
        } else { setStudentsList([]); }
      } catch (e) {
        setSessionsList([]); setGroups([]); setStudentsList([]);
      }
    };
    load();
  }, [teacherId]);

  const loadAttendance = async (sessionId: string) => {
    try {
      const res = await fetch(`${API_ATTEND}?session_id=${Number(sessionId)}`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setAttendance((prev) => {
          const next = { ...prev } as Record<string, AttendanceRecord>;
          (json.data as Array<any>).forEach((r) => {
            const sid = String(r.studentId || r.student_id);
            next[sid] = {
              studentId: sid,
              status: r.status,
              note: r.note || '',
              lateMinutes: r.lateMinutes ?? undefined,
              rating: r.rating ?? undefined,
            } as AttendanceRecord;
          });
          return next;
        });
        toast({ title: 'تم تحميل الحضور', description: 'تم جلب سجلات الحضور السابقة للجلسة' });
      } else {
        toast({ title: 'لا توجد سجلات', description: 'لم يتم العثور على حضور محفوظ لهذه الجلسة' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر تحميل الحضور من الخادم', variant: 'destructive' });
    }
  };

  const getGroup = (groupId: string) => groups.find((g: any) => String(g.id) === String(groupId));
  // لا يوجد ارتباط صريح للطالب بالمجموعة في الـ API الحالي، سنكتفي بطلاب هذا المعلم كنطاق لهذه المجموعة
  const getGroupStudents = (groupId: string) => studentsList.filter((s: any) => String(s.teacherId) === teacherId && s.status === 'active');

  const handleToggleAttendance = (studentId: string, status: 'present' | 'absent' | 'late' | 'excused') => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: {
        studentId,
        status,
        note: prev[studentId]?.note || '',
        lateMinutes: status === 'late' ? (prev[studentId]?.lateMinutes || 15) : undefined,
        rating: prev[studentId]?.rating || 0,
      }
    }));
  };

  const handleUpdateNote = (studentId: string, note: string) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        studentId,
        status: prev[studentId]?.status || 'absent',
        note,
      }
    }));
  };

  const handleUpdateLateMinutes = (studentId: string, minutes: number) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        studentId,
        status: 'late',
        lateMinutes: minutes,
      }
    }));
  };

  const handleUpdateRating = (studentId: string, rating: number) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        studentId,
        status: prev[studentId]?.status || 'present',
        rating,
      }
    }));
  };

  const handleSaveAttendance = async (groupId: string, sessionId: string) => {
    const groupStudents = getGroupStudents(groupId);
    const records = groupStudents
      .map((s: any) => attendance[s.id])
      .filter(Boolean) as AttendanceRecord[];
    try {
      const res = await fetch(`${API_ATTEND}?action=save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: Number(sessionId), records: records.map(r => ({
          studentId: Number(r.studentId),
          status: r.status,
          note: r.note || null,
          lateMinutes: r.lateMinutes ?? null,
          rating: r.rating ?? null,
        })) }),
      });
      const json = await res.json();
      if (json?.success) {
        const presentCount = records.filter(r => r.status === 'present').length;
        const absentCount = records.filter(r => r.status === 'absent').length;
        const lateCount = records.filter(r => r.status === 'late').length;
        const excusedCount = records.filter(r => r.status === 'excused').length;
        toast({ title: 'تم حفظ الحضور بنجاح', description: `حاضر: ${presentCount} | غائب: ${absentCount} | متأخر: ${lateCount} | بعذر: ${excusedCount}` });
      } else {
        toast({ title: 'فشل حفظ الحضور', description: json?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const getStatusBadge = (status: 'present' | 'absent' | 'late' | 'excused') => {
    switch (status) {
      case 'present':
        return <Badge className="bg-success text-success-foreground font-bold">حاضر</Badge>;
      case 'absent':
        return <Badge className="bg-destructive text-destructive-foreground font-bold">غائب</Badge>;
      case 'late':
        return <Badge className="bg-warning text-warning-foreground font-bold">متأخر</Badge>;
      case 'excused':
        return <Badge className="bg-blue-500 text-white font-bold">بعذر</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-emerald-500/20 via-green-500/15 to-teal-500/10 p-10 rounded-3xl border-2 border-emerald-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-teal-400/20 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4 mb-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-xl">
                <UserCheck className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-5xl font-black text-foreground tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-400">
                تسجيل الحضور والتقييم
              </h1>
            </div>
            <p className="text-lg text-muted-foreground font-semibold mr-20">
              تسجيل حضور الطلاب وتقييم أدائهم في الحصة
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 font-black text-lg px-6 py-3 shadow-lg">
              📅 اليوم
            </Badge>
            <span className="text-sm text-muted-foreground font-bold">
              {todaySessions.length} حصة
            </span>
          </div>
        </div>
      </div>

      {todaySessions.length === 0 ? (
        <Card className="shadow-xl border-2 border-border/50">
          <CardContent className="py-16 text-center">
            <div className="p-6 rounded-full bg-gradient-to-br from-muted/40 to-muted/20 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Users className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-black mb-2">لا توجد حصص لتسجيل الحضور</h3>
            <p className="text-muted-foreground font-medium">ابدأ حصة لتتمكن من تسجيل الحضور</p>
          </CardContent>
        </Card>
      ) : (
        todaySessions.map((session) => {
          const group = getGroup(session.groupId);
          const groupStudents = getGroupStudents(session.groupId);
          const presentCount = groupStudents.filter(s => attendance[s.id]?.status === 'present').length;
          const absentCount = groupStudents.filter(s => attendance[s.id]?.status === 'absent').length;
          const lateCount = groupStudents.filter(s => attendance[s.id]?.status === 'late').length;
          const excusedCount = groupStudents.filter(s => attendance[s.id]?.status === 'excused').length;
          
          return (
            <Card key={session.id} className="shadow-2xl border-2 border-border/50 hover:border-primary/40 transition-all duration-300 overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-emerald-500/15 via-green-500/10 to-teal-500/5 border-b-2 border-border/50 pb-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <CardTitle className="flex items-center gap-4 text-3xl font-black">
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-teal-500/20 shadow-xl border-2 border-emerald-400/30">
                      <Users className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-400">
                      {group?.name}
                    </span>
                  </CardTitle>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0 font-black text-base px-5 py-2.5 shadow-lg">
                      🕐 {session.time}
                    </Badge>
                    <Badge className="bg-gradient-to-r from-emerald-500 to-green-500 text-white border-0 font-black text-base px-5 py-2.5 shadow-lg">
                      ✓ {presentCount}
                    </Badge>
                    <Badge className="bg-gradient-to-r from-red-500 to-rose-500 text-white border-0 font-black text-base px-5 py-2.5 shadow-lg">
                      ✗ {absentCount}
                    </Badge>
                    {lateCount > 0 && (
                      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 font-black text-base px-5 py-2.5 shadow-lg">
                        ⏰ {lateCount}
                      </Badge>
                    )}
                    {excusedCount > 0 && (
                      <Badge className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0 font-black text-base px-5 py-2.5 shadow-lg">
                        📋 {excusedCount}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {groupStudents.map((student) => {
                  const studentAttendance = attendance[student.id];
                  const status = studentAttendance?.status;
                  
                  return (
                    <div
                      key={student.id}
                      className={`p-5 rounded-2xl border-2 transition-all duration-300 hover:scale-[1.01] ${
                        status === 'present'
                          ? 'bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/20 border-emerald-300 dark:border-emerald-700 shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/30'
                          : status === 'absent'
                          ? 'bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/20 border-red-300 dark:border-red-700 shadow-lg shadow-red-200/50 dark:shadow-red-900/30'
                          : status === 'late'
                          ? 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border-amber-300 dark:border-amber-700 shadow-lg shadow-amber-200/50 dark:shadow-amber-900/30'
                          : status === 'excused'
                          ? 'bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/20 border-blue-300 dark:border-blue-700 shadow-lg shadow-blue-200/50 dark:shadow-blue-900/30'
                          : 'bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-900/50 dark:to-slate-900/30 border-gray-300 dark:border-gray-700 hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl shadow-lg ${
                            status === 'present' ? 'bg-gradient-to-br from-emerald-500 to-green-500 text-white' :
                            status === 'absent' ? 'bg-gradient-to-br from-red-500 to-rose-500 text-white' :
                            status === 'late' ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white' :
                            status === 'excused' ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white' :
                            'bg-gradient-to-br from-gray-400 to-slate-400 text-white'
                          }`}>
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-black text-xl mb-1">{student.name}</div>
                            {status && getStatusBadge(status)}
                          </div>
                        </div>
                        <span className="text-sm text-muted-foreground font-semibold bg-white/50 dark:bg-gray-900/50 px-3 py-1.5 rounded-lg" dir="ltr">
                          📱 {student.phone}
                        </span>
                      </div>

                      {/* أزرار الحالة */}
                      <div className="grid grid-cols-4 gap-3 mb-4">
                        <Button
                          size="sm"
                          variant={status === 'present' ? 'default' : 'outline'}
                          className={`font-bold py-5 text-base transition-all ${status === 'present' ? 'bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 shadow-lg' : 'hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-400 dark:hover:bg-emerald-950/30'}`}
                          onClick={() => handleToggleAttendance(student.id, 'present')}
                        >
                          <CheckCircle2 className="h-5 w-5 ml-1" />
                          حاضر
                        </Button>
                        <Button
                          size="sm"
                          variant={status === 'absent' ? 'default' : 'outline'}
                          className={`font-bold py-5 text-base transition-all ${status === 'absent' ? 'bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 shadow-lg' : 'hover:bg-red-50 hover:text-red-600 hover:border-red-400 dark:hover:bg-red-950/30'}`}
                          onClick={() => handleToggleAttendance(student.id, 'absent')}
                        >
                          <XCircle className="h-5 w-5 ml-1" />
                          غائب
                        </Button>
                        <Button
                          size="sm"
                          variant={status === 'late' ? 'default' : 'outline'}
                          className={`font-bold py-5 text-base transition-all ${status === 'late' ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg' : 'hover:bg-amber-50 hover:text-amber-600 hover:border-amber-400 dark:hover:bg-amber-950/30'}`}
                          onClick={() => handleToggleAttendance(student.id, 'late')}
                        >
                          <Clock className="h-5 w-5 ml-1" />
                          متأخر
                        </Button>
                        <Button
                          size="sm"
                          variant={status === 'excused' ? 'default' : 'outline'}
                          className={`font-bold py-5 text-base transition-all ${status === 'excused' ? 'bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg' : 'hover:bg-blue-50 hover:text-blue-600 hover:border-blue-400 dark:hover:bg-blue-950/30'}`}
                          onClick={() => handleToggleAttendance(student.id, 'excused')}
                        >
                          <AlertCircle className="h-5 w-5 ml-1" />
                          بعذر
                        </Button>
                      </div>

                      {/* تقييم الطالب بالنجوم */}
                      {status && status !== 'absent' && (
                        <div className="mb-4 p-4 rounded-lg bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/20 dark:to-yellow-950/20 border-2 border-amber-200 dark:border-amber-800">
                          <Label className="text-sm font-bold mb-3 flex items-center gap-2 text-amber-900 dark:text-amber-100">
                            <TrendingUp className="h-4 w-4" />
                            تقييم أداء الطالب في الحصة
                          </Label>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => handleUpdateRating(student.id, star)}
                                  className="transition-all duration-200 hover:scale-125 focus:outline-none"
                                >
                                  <Star
                                    className={`h-6 w-6 ${
                                      (studentAttendance?.rating || 0) >= star
                                        ? 'fill-amber-400 text-amber-400 drop-shadow-lg'
                                        : 'text-gray-300 dark:text-gray-600'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-900 border-2 border-amber-300 dark:border-amber-700">
                              <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                                {studentAttendance?.rating || 0}
                              </span>
                              <span className="text-sm font-bold text-muted-foreground">/10</span>
                            </div>
                          </div>
                          {studentAttendance?.rating && (
                            <div className="mt-2 text-center">
                              <span className={`text-xs font-bold ${
                                studentAttendance.rating >= 9 ? 'text-green-600 dark:text-green-400' :
                                studentAttendance.rating >= 7 ? 'text-blue-600 dark:text-blue-400' :
                                studentAttendance.rating >= 5 ? 'text-yellow-600 dark:text-yellow-400' :
                                'text-orange-600 dark:text-orange-400'
                              }`}>
                                {studentAttendance.rating >= 9 ? '🌟 ممتاز جداً' :
                                 studentAttendance.rating >= 7 ? '⭐ جيد جداً' :
                                 studentAttendance.rating >= 5 ? '✨ جيد' :
                                 '💫 يحتاج تحسين'}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* إذا كان متأخر - إدخال عدد الدقائق */}
                      {status === 'late' && (
                        <div className="mb-3">
                          <Label className="text-sm font-bold mb-2 block">عدد دقائق التأخير</Label>
                          <Select 
                            value={String(studentAttendance?.lateMinutes || 15)}
                            onValueChange={(value) => handleUpdateLateMinutes(student.id, Number(value))}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="5">5 دقائق</SelectItem>
                              <SelectItem value="10">10 دقائق</SelectItem>
                              <SelectItem value="15">15 دقيقة</SelectItem>
                              <SelectItem value="20">20 دقيقة</SelectItem>
                              <SelectItem value="30">30 دقيقة</SelectItem>
                              <SelectItem value="45">45 دقيقة</SelectItem>
                              <SelectItem value="60">ساعة</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* ملاحظات */}
                      {status && (
                        <div>
                          <Label className="text-sm font-bold mb-2 flex items-center gap-2">
                            <MessageSquare className="h-4 w-4" />
                            ملاحظات (اختياري)
                          </Label>
                          <Textarea
                            placeholder="أضف ملاحظة عن الطالب..."
                            className="resize-none h-20"
                            value={studentAttendance?.note || ''}
                            onChange={(e) => handleUpdateNote(student.id, e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* ملاحظات الحصة */}
                <div className="pt-4 border-t-2 border-border/50">
                  <Label className="text-base font-bold mb-3 flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    ملاحظات عامة عن الحصة
                  </Label>
                  <Textarea
                    placeholder="أضف ملاحظات عامة عن الحصة..."
                    className="resize-none h-24 text-base"
                    value={sessionNotes[session.id] || ''}
                    onChange={(e) => setSessionNotes(prev => ({ ...prev, [session.id]: e.target.value }))}
                  />
                </div>

                {/* إحصائيات وزر الحفظ */}
                <div className="flex items-center justify-between pt-6 border-t-2 border-border/50 bg-gradient-to-r from-muted/30 to-transparent p-6 rounded-xl -mx-6 -mb-6">
                  <div className="space-y-2">
                    <p className="text-lg text-muted-foreground font-bold">
                      إجمالي الطلاب: <span className="text-foreground text-xl">{groupStudents.length}</span> طالب
                    </p>
                    <div className="flex items-center gap-5 text-base flex-wrap">
                      <span className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-5 w-5" />
                        حاضر: {presentCount}
                      </span>
                      <span className="flex items-center gap-2 font-bold text-red-600 dark:text-red-400">
                        <XCircle className="h-5 w-5" />
                        غائب: {absentCount}
                      </span>
                      {lateCount > 0 && (
                        <span className="flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400">
                          <Clock className="h-5 w-5" />
                          متأخر: {lateCount}
                        </span>
                      )}
                      {excusedCount > 0 && (
                        <span className="flex items-center gap-2 font-bold text-blue-600 dark:text-blue-400">
                          <AlertCircle className="h-5 w-5" />
                          بعذر: {excusedCount}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button 
                      variant="outline"
                      className="gap-3 px-6 py-7 text-lg font-black hover:bg-primary/10 hover:text-primary hover:border-primary"
                      onClick={() => loadAttendance(session.id)}
                    >
                      تحميل الحضور
                    </Button>
                    <Button 
                      className="gap-3 px-10 py-7 text-xl font-black shadow-2xl hover:shadow-3xl transition-all hover:scale-105 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                      onClick={() => handleSaveAttendance(session.groupId, session.id)}
                    >
                      <Save className="h-6 w-6" />
                      حفظ الحضور والتقييم
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
