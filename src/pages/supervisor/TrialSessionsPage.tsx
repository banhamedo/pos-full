import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
// تم استبدال بيانات المعلمين التجريبية بجلب فعلي من الباك اند
import {
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  Phone,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Filter,
  X,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TrialSession {
  id: string;
  studentName: string;
  parentPhone: string;
  teacherId: string;
  date: string;
  time: string;
  status: 'pending' | 'completed' | 'cancelled' | 'converted'; // معلقة / مكتملة / ملغاة / تم التحويل لطالب
  notes: string;
  systemType: 'quran' | 'educational';
}

const initialTrialSessions: TrialSession[] = [];

export default function TrialSessionsPage() {
  const [trialSessions, setTrialSessions] = useState<TrialSession[]>(initialTrialSessions);
  const [teachers, setTeachers] = useState<Array<{id:string; name:string; specialization?:string}>>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled' | 'converted'>('all');
  const [systemTypeFilter, setSystemTypeFilter] = useState<'all' | 'quran' | 'educational'>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<TrialSession | null>(null);
  const [formData, setFormData] = useState({
    studentName: '',
    parentPhone: '',
    teacherId: '',
    date: '',
    time: '',
    notes: '',
    systemType: 'quran' as 'quran' | 'educational',
  });
  const { toast } = useToast();

  const API_TRIAL = 'https://refaq.online/backend/trial_sessions.php';
  const API_TEACHERS = 'https://refaq.online/backend/teachers.php';

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [tRes, sRes] = await Promise.all([
          fetch(API_TEACHERS),
          fetch(API_TRIAL),
        ]);
        const tJson = await tRes.json().catch(() => ({}));
        const sJson = await sRes.json().catch(() => ({}));
        if (tJson?.success && Array.isArray(tJson.data)) setTeachers(tJson.data);
        if (sJson?.success && Array.isArray(sJson.data)) setTrialSessions(sJson.data);
      } catch (e) {
        // ignore
      }
    };
    loadAll();
  }, []);

  const getTeacher = (teacherId: string) => teachers.find(t => t.id === teacherId);

  // حساب عدد الفلاتر النشطة
  const activeFiltersCount = [
    statusFilter !== 'all',
    systemTypeFilter !== 'all',
  ].filter(Boolean).length;

  // إعادة تعيين الفلاتر
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSystemTypeFilter('all');
  };

  // تصفية الحصص
  const filteredSessions = trialSessions.filter(session => {
    const teacher = getTeacher(session.teacherId);
    const matchesSearch =
      session.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.parentPhone.includes(searchQuery) ||
      teacher?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || session.status === statusFilter;
    const matchesSystemType = systemTypeFilter === 'all' || session.systemType === systemTypeFilter;
    
    return matchesSearch && matchesStatus && matchesSystemType;
  });

  // إضافة حصة تجريبية
  const handleAddSession = async () => {
    try {
      const res = await fetch(`${API_TRIAL}?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: formData.studentName,
          parentPhone: formData.parentPhone,
          teacherId: formData.teacherId,
          date: formData.date,
          time: formData.time,
          notes: formData.notes,
          systemType: formData.systemType,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        const list = await fetch(API_TRIAL).then(r=>r.json()).catch(()=>({}));
        if (list?.success && Array.isArray(list.data)) setTrialSessions(list.data);
        setIsAddDialogOpen(false);
        setFormData({ studentName:'', parentPhone:'', teacherId:'', date:'', time:'', notes:'', systemType:'quran' });
        toast({ title: 'تم إضافة الحصة التجريبية', description: `تم حجز حصة تجريبية للطالب ${formData.studentName}` });
      } else {
        toast({ title:'فشل الإضافة', description:'تحقق من البيانات والاتصال بالخادم', variant:'destructive' });
      }
    } catch (e) {
      toast({ title:'فشل الإضافة', description:'حدث خطأ أثناء الإضافة', variant:'destructive' });
    }
  };

  // تعديل حصة تجريبية
  const handleEditSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_TRIAL}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id, ...formData }),
      });
      const json = await res.json();
      if (json?.success) {
        const list = await fetch(API_TRIAL).then(r=>r.json()).catch(()=>({}));
        if (list?.success && Array.isArray(list.data)) setTrialSessions(list.data);
        setIsEditDialogOpen(false);
        setSelectedSession(null);
        toast({ title: 'تم تحديث الحصة', description: 'تم تحديث بيانات الحصة التجريبية بنجاح' });
      } else {
        toast({ title:'فشل التحديث', description:'تعذر تحديث الحصة', variant:'destructive' });
      }
    } catch (e) {
      toast({ title:'فشل التحديث', description:'حدث خطأ أثناء التحديث', variant:'destructive' });
    }
  };

  // حذف حصة تجريبية
  const handleDeleteSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_TRIAL}?action=delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id }),
      });
      const json = await res.json();
      if (json?.success) {
        const list = await fetch(API_TRIAL).then(r=>r.json()).catch(()=>({}));
        if (list?.success && Array.isArray(list.data)) setTrialSessions(list.data);
        setIsDeleteDialogOpen(false);
        setSelectedSession(null);
        toast({ title: 'تم حذف الحصة', description: 'تم حذف الحصة التجريبية بنجاح', variant: 'destructive' });
      } else {
        toast({ title:'فشل الحذف', description:'تعذر حذف الحصة', variant:'destructive' });
      }
    } catch (e) {
      toast({ title:'فشل الحذف', description:'حدث خطأ أثناء الحذف', variant:'destructive' });
    }
  };

  // تغيير حالة الحصة
  const handleChangeStatus = async (newStatus: 'completed' | 'cancelled' | 'converted') => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_TRIAL}?action=change_status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id, status: newStatus }),
      });
      const json = await res.json();
      if (json?.success) {
        const list = await fetch(API_TRIAL).then(r=>r.json()).catch(()=>({}));
        if (list?.success && Array.isArray(list.data)) setTrialSessions(list.data);
        setIsStatusDialogOpen(false);
        setSelectedSession(null);
        const statusText = newStatus === 'completed' ? 'مكتملة' : newStatus === 'cancelled' ? 'ملغاة' : 'تم التحويل لطالب مشترك';
        toast({ title: 'تم تحديث الحالة', description: `تم تغيير حالة الحصة إلى: ${statusText}` });
      } else {
        toast({ title:'فشل التحديث', description:'تعذر تغيير حالة الحصة', variant:'destructive' });
      }
    } catch (e) {
      toast({ title:'فشل التحديث', description:'حدث خطأ أثناء تغيير الحالة', variant:'destructive' });
    }
  };

  const openEditDialog = (session: TrialSession) => {
    setSelectedSession(session);
    setFormData({
      studentName: session.studentName,
      parentPhone: session.parentPhone,
      teacherId: session.teacherId,
      date: session.date,
      time: session.time,
      notes: session.notes,
      systemType: session.systemType,
    });
    setIsEditDialogOpen(true);
  };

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
      case 'converted':
        return (
          <Badge className="bg-primary/10 text-primary border-primary/30 gap-1 font-black">
            <UserCheck className="h-3 w-3" />
            تم التحويل
          </Badge>
        );
      default:
        return (
          <Badge className="bg-warning/10 text-warning border-warning/30 gap-1 font-black">
            <AlertCircle className="h-3 w-3" />
            معلقة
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
              <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">الحصص التجريبية</h1>
              <p className="text-muted-foreground font-medium">إدارة ومتابعة الحصص التجريبية للطلاب الجدد</p>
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
              <Button
                onClick={() => setIsAddDialogOpen(true)}
                className="gap-2 px-6 py-6 text-lg font-black shadow-xl hover:shadow-2xl transition-all hover:scale-105"
              >
                <Plus className="h-5 w-5" />
                إضافة حصة تجريبية
              </Button>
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

      {/* الفلاتر */}
      <Card className="shadow-lg border-2 border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-black flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            الفلاتر
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* فلتر الحالة */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-muted-foreground">حالة الحصة</label>
              <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
                <SelectTrigger className="h-11 font-bold">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="pending">⏳ معلقة</SelectItem>
                  <SelectItem value="completed">✓ مكتملة</SelectItem>
                  <SelectItem value="cancelled">✕ ملغاة</SelectItem>
                  <SelectItem value="converted">👤 تم التحويل</SelectItem>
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
          </div>
        </CardContent>
      </Card>

      {/* قائمة الحصص التجريبية */}
      <div className="grid grid-cols-1 gap-4">
        {filteredSessions.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="p-6 rounded-full bg-muted">
                <Calendar className="h-12 w-12 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">لا توجد حصص تجريبية</h3>
                <p className="text-muted-foreground">لم يتم العثور على حصص تجريبية مطابقة للفلاتر المحددة</p>
              </div>
            </div>
          </Card>
        ) : (
          filteredSessions.map((session, index) => {
            const teacher = getTeacher(session.teacherId);
            
            return (
              <Card
                key={session.id}
                className="group relative overflow-hidden border-2 border-border/50 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                {/* شريط علوي */}
                <div className={`absolute top-0 left-0 right-0 h-2 ${
                  session.status === 'completed' 
                    ? 'bg-gradient-to-r from-success to-success/70' 
                    : session.status === 'cancelled'
                    ? 'bg-gradient-to-r from-destructive to-destructive/70'
                    : session.status === 'converted'
                    ? 'bg-gradient-to-r from-primary to-primary/70'
                    : 'bg-gradient-to-r from-warning to-warning/70'
                }`}></div>

                <CardContent className="p-6 pt-8">
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-6 items-center">
                    {/* معلومات الطالب */}
                    <div className="md:col-span-2">
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                          <User className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-foreground text-lg">{session.studentName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground font-medium">{session.parentPhone}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* المعلم */}
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1">المعلم</p>
                      <p className="text-sm font-black">{teacher?.name}</p>
                    </div>

                    {/* التاريخ والوقت */}
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1">التاريخ</p>
                      <p className="text-sm font-black">{new Date(session.date).toLocaleDateString('ar-EG')}</p>
                      <Badge variant="outline" className="font-bold mt-1">{session.time}</Badge>
                    </div>

                    {/* النوع */}
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground mb-1">النوع</p>
                      <Badge className={`font-black ${
                        session.systemType === 'quran'
                          ? 'bg-primary/10 text-primary border-primary/30'
                          : 'bg-success/10 text-success border-success/30'
                      }`}>
                        {session.systemType === 'quran' ? '📖 قرآن' : '👥 تربوي'}
                      </Badge>
                    </div>

                    {/* الحالة والأزرار */}
                    <div className="flex flex-col gap-3">
                      {getStatusBadge(session.status)}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary"
                          onClick={() => openEditDialog(session)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="font-bold hover:bg-success/10 hover:text-success hover:border-success"
                          onClick={() => {
                            setSelectedSession(session);
                            setIsStatusDialogOpen(true);
                          }}
                        >
                          تغيير الحالة
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                          onClick={() => {
                            setSelectedSession(session);
                            setIsDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  {/* الملاحظات */}
                  {session.notes && (
                    <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border/50">
                      <p className="text-sm text-muted-foreground">
                        <span className="font-bold">ملاحظات:</span> {session.notes}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Dialog إضافة حصة تجريبية */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">إضافة حصة تجريبية</DialogTitle>
            <DialogDescription>
              أدخل بيانات الحصة التجريبية الجديدة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="studentName" className="font-bold">اسم الطالب</Label>
              <Input
                id="studentName"
                placeholder="أدخل اسم الطالب"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="parentPhone" className="font-bold">رقم هاتف ولي الأمر</Label>
              <Input
                id="parentPhone"
                placeholder="01xxxxxxxxx"
                value={formData.parentPhone}
                onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="systemType" className="font-bold">نوع النظام</Label>
              <Select
                value={formData.systemType}
                onValueChange={(value: 'quran' | 'educational') => setFormData({ ...formData, systemType: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر نوع النظام" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quran">📖 قرآن فردي</SelectItem>
                  <SelectItem value="educational">👥 تربوي جماعي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="teacherId" className="font-bold">المعلم</Label>
              <Select
                value={formData.teacherId}
                onValueChange={(value) => setFormData({ ...formData, teacherId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر المعلم" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name} - {teacher.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date" className="font-bold">التاريخ</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time" className="font-bold">الوقت</Label>
                <Input
                  id="time"
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes" className="font-bold">ملاحظات</Label>
              <Input
                id="notes"
                placeholder="ملاحظات إضافية (اختياري)"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              إلغاء
            </Button>
            <Button
              onClick={handleAddSession}
              disabled={!formData.studentName || !formData.parentPhone || !formData.teacherId || !formData.date || !formData.time}
            >
              إضافة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل حصة تجريبية */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">تعديل الحصة التجريبية</DialogTitle>
            <DialogDescription>
              تعديل بيانات الحصة التجريبية
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-studentName" className="font-bold">اسم الطالب</Label>
              <Input
                id="edit-studentName"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-parentPhone" className="font-bold">رقم هاتف ولي الأمر</Label>
              <Input
                id="edit-parentPhone"
                value={formData.parentPhone}
                onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-systemType" className="font-bold">نوع النظام</Label>
              <Select
                value={formData.systemType}
                onValueChange={(value: 'quran' | 'educational') => setFormData({ ...formData, systemType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quran">📖 قرآن فردي</SelectItem>
                  <SelectItem value="educational">👥 تربوي جماعي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-teacherId" className="font-bold">المعلم</Label>
              <Select
                value={formData.teacherId}
                onValueChange={(value) => setFormData({ ...formData, teacherId: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name} - {teacher.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-date" className="font-bold">التاريخ</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-time" className="font-bold">الوقت</Label>
                <Input
                  id="edit-time"
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notes" className="font-bold">ملاحظات</Label>
              <Input
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleEditSession}>
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog حذف حصة */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف الحصة التجريبية للطالب <span className="font-bold text-foreground">{selectedSession?.studentName}</span> نهائياً.
              هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSession} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog تغيير الحالة */}
      <AlertDialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">تغيير حالة الحصة</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              اختر الحالة الجديدة للحصة التجريبية
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 py-4">
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-success/10 hover:border-success hover:text-success transition-all"
              onClick={() => handleChangeStatus('completed')}
            >
              <div className="p-2 rounded-lg bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">مكتملة</p>
                <p className="text-sm text-muted-foreground">تم إجراء الحصة التجريبية</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-primary/10 hover:border-primary hover:text-primary transition-all"
              onClick={() => handleChangeStatus('converted')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <UserCheck className="h-5 w-5 text-primary" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">تم التحويل لطالب مشترك</p>
                <p className="text-sm text-muted-foreground">الطالب قرر الاشتراك</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-destructive/10 hover:border-destructive hover:text-destructive transition-all"
              onClick={() => handleChangeStatus('cancelled')}
            >
              <div className="p-2 rounded-lg bg-destructive/10">
                <XCircle className="h-5 w-5 text-destructive" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">ملغاة</p>
                <p className="text-sm text-muted-foreground">تم إلغاء الحصة التجريبية</p>
              </div>
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
