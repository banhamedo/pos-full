import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// تم استبدال البيانات التجريبية بجلب فعلي من الباك اند
import { Clock, CheckCircle2, XCircle, FileText, AlertTriangle, Search, Calendar, Filter, X } from 'lucide-react';

export default function SessionsTrackingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'scheduled' | 'cancelled'>('all');
  const [reportFilter, setReportFilter] = useState<'all' | 'submitted' | 'missing'>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | 'recorded' | 'missing'>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [sessions, setSessions] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [todayStr, setTodayStr] = useState<string>('');

  const API_URL = 'https://refaq.online/backend/supervisor_monitor.php';

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch(API_URL);
        const json = await res.json();
        if (json?.success && json.data) {
          setTeachers(Array.isArray(json.data.teachers) ? json.data.teachers : []);
          setGroups(Array.isArray(json.data.groups) ? json.data.groups : []);
          const rawSessions = Array.isArray(json.data.sessions) ? json.data.sessions : [];
          // تأمين الحقول غير الموجودة في الباك اند حالياً
          setSessions(rawSessions.map((s: any) => ({
            attendanceRecorded: false,
            reportSubmitted: false,
            ...s,
          })));
          setTodayStr(String(json.data.today || ''));
        }
      } catch (e) {
        // تجاهل الخطأ بهدوء هنا؛ يمكن إضافة toast لاحقاً
      }
    };
    loadData();
  }, []);
  
  const getGroup = (groupId: string) => groups.find(g => String(g.id) === String(groupId));
  const getTeacher = (teacherId: string) => teachers.find(t => String(t.id) === String(teacherId));

  // دالة لتصفية الحصص حسب التاريخ
  const filterByDate = (sessionDate: string) => {
    if (dateFilter === 'all') return true;
    
    const today = new Date();
    const session = new Date(sessionDate);
    
    if (dateFilter === 'today') {
      return session.toDateString() === today.toDateString();
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      return session >= weekAgo && session <= today;
    } else if (dateFilter === 'month') {
      return session.getMonth() === today.getMonth() && session.getFullYear() === today.getFullYear();
    }
    return true;
  };

  const filteredSessions = sessions.filter(session => {
    const group = getGroup(session.groupId);
    const teacher = getTeacher(session.teacherId);
    
    // فلتر البحث
    const matchesSearch = 
      group?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    // فلتر الحالة
    const matchesStatus = 
      statusFilter === 'all' || 
      session.status === statusFilter ||
      (statusFilter === 'scheduled' && session.status === 'scheduled');
    
    // فلتر التقرير
    const matchesReport = 
      reportFilter === 'all' ||
      (reportFilter === 'submitted' && session.reportSubmitted) ||
      (reportFilter === 'missing' && session.status === 'completed' && !session.reportSubmitted);
    
    // فلتر الحضور
    const matchesAttendance = 
      attendanceFilter === 'all' ||
      (attendanceFilter === 'recorded' && session.attendanceRecorded) ||
      (attendanceFilter === 'missing' && session.status === 'completed' && !session.attendanceRecorded);
    
    // فلتر المعلم
    const matchesTeacher = teacherFilter === 'all' || session.teacherId === teacherFilter;
    
    // فلتر التاريخ
    const matchesDate = filterByDate(session.date);
    
    return matchesSearch && matchesStatus && matchesReport && matchesAttendance && matchesTeacher && matchesDate;
  });

  // دالة لإعادة تعيين جميع الفلاتر
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setReportFilter('all');
    setAttendanceFilter('all');
    setTeacherFilter('all');
    setDateFilter('all');
  };

  // حساب عدد الفلاتر النشطة
  const activeFiltersCount = [
    statusFilter !== 'all',
    reportFilter !== 'all',
    attendanceFilter !== 'all',
    teacherFilter !== 'all',
    dateFilter !== 'all',
  ].filter(Boolean).length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-success/10 text-success border-success/30 gap-1 font-black">
            <CheckCircle2 className="h-3 w-3" />
            مكتملة
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="destructive" className="gap-1 font-black">
            <XCircle className="h-3 w-3" />
            ملغاة
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="gap-1 font-black">
            <Clock className="h-3 w-3" />
            مجدولة
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">تتبع الحصص</h1>
              <p className="text-muted-foreground font-medium">مراجعة تنفيذ الحصص وتسليم التقارير</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="bg-primary/10 text-primary border-primary/30 font-black text-lg px-4 py-2">
                {filteredSessions.length} حصة
              </Badge>
              {activeFiltersCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                  className="gap-2 font-bold hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                >
                  <X className="h-4 w-4" />
                  إعادة تعيين ({activeFiltersCount})
                </Button>
              )}
            </div>
          </div>
          
          {/* شريط البحث */}
          <div className="relative max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="بحث بالمجموعة أو المعلم..."
              className="pr-12 h-12 w-full bg-background/50 backdrop-blur-sm border-2 focus:border-primary/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* الفلاتر الاحترافية */}
      <Card className="shadow-lg border-2 border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-black flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            الفلاتر المتقدمة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* فلتر التاريخ */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">الفترة الزمنية</label>
              <Select value={dateFilter} onValueChange={(value: any) => setDateFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الفترة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفترات</SelectItem>
                  <SelectItem value="today">اليوم</SelectItem>
                  <SelectItem value="week">هذا الأسبوع</SelectItem>
                  <SelectItem value="month">هذا الشهر</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر الحالة */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة الحصة</label>
              <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="completed">✓ مكتملة</SelectItem>
                  <SelectItem value="scheduled">⏰ مجدولة</SelectItem>
                  <SelectItem value="cancelled">✕ ملغاة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر التقرير */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة التقرير</label>
              <Select value={reportFilter} onValueChange={(value: any) => setReportFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="submitted">✓ مُسلّم</SelectItem>
                  <SelectItem value="missing">⚠️ ناقص</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر الحضور */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة الحضور</label>
              <Select value={attendanceFilter} onValueChange={(value: any) => setAttendanceFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="recorded">✓ مُسجّل</SelectItem>
                  <SelectItem value="missing">⚠️ غير مسجل</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر المعلم */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">المعلم</label>
              <Select value={teacherFilter} onValueChange={setTeacherFilter}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر المعلم" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المعلمين</SelectItem>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* الحصص */}
      <div className="grid grid-cols-1 gap-4">
        {filteredSessions.map((session) => {
          const group = getGroup(session.groupId);
          const teacher = getTeacher(session.teacherId);
          
          return (
            <Card
              key={session.id}
              className="group relative overflow-hidden border-2 border-border/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              {/* شريط علوي */}
              <div className={`absolute top-0 left-0 right-0 h-2 ${
                session.status === 'completed' 
                  ? 'bg-gradient-to-r from-success to-success/70' 
                  : session.status === 'cancelled'
                  ? 'bg-gradient-to-r from-destructive to-destructive/70'
                  : 'bg-gradient-to-r from-primary to-primary/70'
              }`}></div>

              <CardContent className="p-6 pt-8">
                <div className="grid grid-cols-1 md:grid-cols-7 gap-6 items-center">
                  {/* المجموعة */}
                  <div className="md:col-span-2">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                        <Calendar className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-black text-foreground text-lg">{group?.name}</p>
                        <p className="text-sm text-muted-foreground font-medium">{teacher?.name}</p>
                      </div>
                    </div>
                  </div>

                  {/* التاريخ والوقت */}
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">التاريخ</p>
                    <p className="text-sm font-black">{new Date(session.date).toLocaleDateString('ar-EG')}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">الوقت</p>
                    <Badge variant="outline" className="font-black">{session.time}</Badge>
                  </div>

                  {/* الحالة */}
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">الحالة</p>
                    {getStatusBadge(session.status)}
                  </div>

                  {/* الحضور */}
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">الحضور</p>
                    {session.status === 'completed' ? (
                      session.attendanceRecorded ? (
                        <Badge className="bg-success/10 text-success border-success/30 font-black">✓ مسجل</Badge>
                      ) : (
                        <Badge variant="destructive" className="font-black">✕ غير مسجل</Badge>
                      )
                    ) : (
                      <span className="text-muted-foreground font-medium">-</span>
                    )}
                  </div>

                  {/* التقرير */}
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-1">التقرير</p>
                    {session.status === 'completed' ? (
                      session.reportSubmitted ? (
                        <Button variant="ghost" size="sm" className="gap-1 text-success hover:bg-success/10 font-bold">
                          <FileText className="h-4 w-4" />
                          عرض
                        </Button>
                      ) : (
                        <Badge variant="destructive" className="gap-1 font-black">
                          <AlertTriangle className="h-3 w-3" />
                          ناقص
                        </Badge>
                      )
                    ) : (
                      <span className="text-muted-foreground font-medium">-</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
