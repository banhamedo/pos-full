import { useState } from 'react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { students, teachers } from '@/data/mockData';
import { useNavigate } from 'react-router-dom';
import { Search, Phone, AlertTriangle, MessageSquare, Filter, X, Users } from 'lucide-react';

export default function StudentsMonitorPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'frozen' | 'archived'>('all');
  const [systemTypeFilter, setSystemTypeFilter] = useState<'all' | 'quran' | 'educational'>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [sessionsFilter, setSessionsFilter] = useState<'all' | 'low' | 'ended'>('all');

  // حساب عدد الفلاتر النشطة
  const activeFiltersCount = [
    statusFilter !== 'all',
    systemTypeFilter !== 'all',
    teacherFilter !== 'all',
    sessionsFilter !== 'all',
  ].filter(Boolean).length;

  // إعادة تعيين الفلاتر
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSystemTypeFilter('all');
    setTeacherFilter('all');
    setSessionsFilter('all');
  };

  // تصفية الطلاب
  const filteredStudents = students.filter(student => {
    const teacher = teachers.find(t => t.id === student.teacherId);
    
    // فلتر البحث
    const matchesSearch =
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.phone.includes(searchQuery) ||
      teacher?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    // فلتر الحالة
    const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
    
    // فلتر نوع النظام
    const matchesSystemType = systemTypeFilter === 'all' || student.systemType === systemTypeFilter;
    
    // فلتر المعلم
    const matchesTeacher = teacherFilter === 'all' || student.teacherId === teacherFilter;
    
    // فلتر الحصص
    const matchesSessions =
      sessionsFilter === 'all' ||
      (sessionsFilter === 'low' && student.remainingSessions > 0 && student.remainingSessions <= 2) ||
      (sessionsFilter === 'ended' && student.remainingSessions === 0);
    
    return matchesSearch && matchesStatus && matchesSystemType && matchesTeacher && matchesSessions;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success text-success-foreground">نشط</Badge>;
      case 'frozen':
        return <Badge className="bg-warning text-warning-foreground">مجمد</Badge>;
      default:
        return <Badge variant="secondary">مؤرشف</Badge>;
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
              <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">متابعة الطلاب</h1>
              <p className="text-muted-foreground font-medium">تتبع حالة الطلاب والاشتراكات</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="bg-primary/10 text-primary border-primary/30 font-black text-lg px-4 py-2">
                <Users className="h-4 w-4 ml-1" />
                {filteredStudents.length} طالب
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
              placeholder="بحث بالاسم أو رقم الهاتف أو المعلم..."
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* فلتر الحالة */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة الطالب</label>
              <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="active">✓ نشط</SelectItem>
                  <SelectItem value="frozen">❄️ مجمد</SelectItem>
                  <SelectItem value="archived">📦 مؤرشف</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر نوع النظام */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">نوع النظام</label>
              <Select value={systemTypeFilter} onValueChange={(value: any) => setSystemTypeFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر النوع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأنواع</SelectItem>
                  <SelectItem value="quran">📖 قرآن فردي</SelectItem>
                  <SelectItem value="educational">👥 تربوي جماعي</SelectItem>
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

            {/* فلتر الحصص */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة الحصص</label>
              <Select value={sessionsFilter} onValueChange={(value: any) => setSessionsFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="low">⚠️ حصص قليلة (≤2)</SelectItem>
                  <SelectItem value="ended">🚫 انتهت الحصص</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      {/* جدول الطلاب */}
      <Card className="shadow-lg border-2 border-border/50">
        <CardContent className="p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right font-black">الاسم</TableHead>
                <TableHead className="text-right font-black">النوع</TableHead>
                <TableHead className="text-right font-black">المعلم</TableHead>
                <TableHead className="text-right font-black">الموعد</TableHead>
                <TableHead className="text-right font-black">الحصص المتبقية</TableHead>
                <TableHead className="text-right font-black">الحالة</TableHead>
                <TableHead className="text-right font-black">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-6 rounded-full bg-muted">
                        <Users className="h-12 w-12 text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2">لا توجد نتائج</h3>
                        <p className="text-muted-foreground">لم يتم العثور على طلاب مطابقين للفلاتر المحددة</p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredStudents.map((student) => {
                  const teacher = teachers.find(t => t.id === student.teacherId);
                  const isLowSessions = student.remainingSessions <= 2 && student.remainingSessions > 0;
                  
                  return (
                    <TableRow key={student.id} className={isLowSessions ? 'bg-warning/5' : ''}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{student.name}</span>
                          {isLowSessions && <AlertTriangle className="h-4 w-4 text-warning" />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`font-bold ${
                          student.systemType === 'quran'
                            ? 'bg-primary/10 text-primary border-primary/30'
                            : 'bg-success/10 text-success border-success/30'
                        }`}>
                          {student.systemType === 'quran' ? '📖 قرآن' : '👥 تربوي'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{teacher?.name || '-'}</TableCell>
                      <TableCell>
                        <span className={isLowSessions ? 'text-warning font-bold' : 'font-medium'}>
                          {student.scheduleTime || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {student.remainingSessions > 0 ? (
                          <span className={`font-black ${isLowSessions ? 'text-warning' : 'text-success'}`}>
                            {student.remainingSessions} حصة
                          </span>
                        ) : (
                          <span className="text-destructive font-black">انتهت</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(student.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" title="اتصال" className="hover:bg-primary/10 hover:text-primary">
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" title="رسالة" className="hover:bg-success/10 hover:text-success">
                            <MessageSquare className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="ml-2"
                            title="ملاحظات"
                            onClick={() => navigate(`/supervisor/notes?entity_type=student&entity_id=${student.id}`)}
                          >
                            ملاحظات
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
