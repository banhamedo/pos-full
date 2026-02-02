import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
// استبدلنا البيانات الوهمية بتحميل فعلي من الباك اند
import { Plus, Search, Edit, UserX, Phone, Mail, Wallet, Clock, GraduationCap, CheckCircle2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Teacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  teacherType: 'quran' | 'educational' | 'both'; // نوع المعلم
  hourlyRate: number;
  hourlyRateQuran?: number | null;
  hourlyRateEducational?: number | null;
  totalHours: number;
  totalSessions: number; // عدد الحصص
  walletBalance: number;
  status: 'active' | 'inactive';
}

export default function TeachersPage() {
  const [teachersList, setTeachersList] = useState<Teacher[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeactivateDialogOpen, setIsDeactivateDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    teacherType: 'quran' as 'quran' | 'educational' | 'both',
    hourlyRate: 0,
    hourlyRateQuran: 0,
    hourlyRateEducational: 0,
  });
  const { toast } = useToast();

  const API_BASE = 'https://refaq.online/backend/teachers.php';

  const loadTeachers = async () => {
    try {
      const res = await fetch(`${API_BASE}`, { method: 'GET' });
      const data = await res.json();
      if (data?.success) {
        setTeachersList(data.data || []);
      } else {
        toast({ title: 'فشل في تحميل المعلمين', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const filteredTeachers = teachersList.filter(teacher =>
    teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    teacher.phone.includes(searchQuery) ||
    teacher.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success text-success-foreground font-bold">نشط</Badge>;
      default:
        return <Badge variant="secondary" className="font-bold">غير نشط</Badge>;
    }
  };

  const handleAddTeacher = async () => {
    try {
      const res = await fetch(`${API_BASE}?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          teacherType: formData.teacherType,
          hourlyRate: formData.hourlyRate,
          hourlyRateQuran: formData.teacherType === 'both' ? formData.hourlyRateQuran : null,
          hourlyRateEducational: formData.teacherType === 'both' ? formData.hourlyRateEducational : null,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTeachersList((prev) => [...prev, data.data]);
        setIsAddDialogOpen(false);
        setFormData({ name: '', email: '', password: '', phone: '', teacherType: 'quran', hourlyRate: 0, hourlyRateQuran: 0, hourlyRateEducational: 0 });
        toast({ title: 'تم إضافة المعلم', description: `تم إضافة ${data.data?.name || ''} بنجاح` });
      } else {
        toast({ title: 'تعذر إضافة المعلم', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const handleEditTeacher = async () => {
    if (!selectedTeacher) return;
    try {
      const res = await fetch(`${API_BASE}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTeacher.id,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          teacherType: formData.teacherType,
          hourlyRate: formData.hourlyRate,
          hourlyRateQuran: formData.teacherType === 'both' ? formData.hourlyRateQuran : null,
          hourlyRateEducational: formData.teacherType === 'both' ? formData.hourlyRateEducational : null,
          status: selectedTeacher.status,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTeachersList((prev) => prev.map((t) => (t.id === selectedTeacher.id ? data.data : t)));
        setIsEditDialogOpen(false);
        setSelectedTeacher(null);
        setFormData({ name: '', email: '', password: '', phone: '', teacherType: 'quran', hourlyRate: 0, hourlyRateQuran: 0, hourlyRateEducational: 0 });
        toast({ title: 'تم تحديث المعلم', description: 'تم تحديث بيانات المعلم بنجاح' });
      } else {
        toast({ title: 'تعذر تحديث المعلم', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const handleDeactivateTeacher = async () => {
    if (!selectedTeacher) return;
    const newStatus = selectedTeacher.status === 'inactive' ? 'active' : 'inactive';
    try {
      const res = await fetch(`${API_BASE}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTeacher.id,
          name: selectedTeacher.name,
          email: selectedTeacher.email,
          phone: selectedTeacher.phone,
          teacherType: selectedTeacher.teacherType,
          hourlyRate: selectedTeacher.hourlyRate,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTeachersList((prev) => prev.map((t) => (t.id === selectedTeacher.id ? data.data : t)));
        setIsDeactivateDialogOpen(false);
        setSelectedTeacher(null);
        toast({
          title: newStatus === 'inactive' ? 'تم إيقاف المعلم' : 'تم تفعيل المعلم',
          description: `تم ${newStatus === 'inactive' ? 'إيقاف' : 'تفعيل'} ${data.data?.name || ''}`,
        });
      } else {
        toast({ title: 'تعذر تحديث الحالة', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const openEditDialog = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setFormData({
      name: teacher.name,
      email: teacher.email,
      password: '',
      phone: teacher.phone,
      teacherType: teacher.teacherType,
      hourlyRate: teacher.hourlyRate,
      hourlyRateQuran: teacher.hourlyRateQuran ?? teacher.hourlyRate,
      hourlyRateEducational: teacher.hourlyRateEducational ?? teacher.hourlyRate,
    });
    setIsEditDialogOpen(true);
  };

  const openDeactivateDialog = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setIsDeactivateDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">إدارة المعلمين</h1>
            <p className="text-muted-foreground font-medium">إضافة وتعديل وإدارة بيانات المعلمين</p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="gap-2 px-6 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all hover:scale-105"
          >
            <Plus className="h-5 w-5" />
            إضافة معلم
          </Button>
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

      {/* البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTeachers.map((teacher) => {
          return (
            <Card
              key={teacher.id}
              className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
            >
              {/* شريط علوي ملون */}
              <div className={`absolute top-0 left-0 right-0 h-2 ${teacher.status === 'active' ? 'bg-gradient-to-r from-success to-success/70' :
                  'bg-gradient-to-r from-secondary to-secondary/70'
                }`}></div>

              <CardHeader className="pb-4 pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl shadow-lg ${teacher.status === 'active' ? 'bg-gradient-to-br from-success/20 to-success/10' :
                        'bg-gradient-to-br from-secondary/20 to-secondary/10'
                      }`}>
                      <GraduationCap className={`h-6 w-6 ${teacher.status === 'active' ? 'text-success' :
                          'text-secondary-foreground'
                        }`} />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-black mb-1">{teacher.name}</CardTitle>
                      <div className="flex gap-2">
                        {getStatusBadge(teacher.status)}
                        {teacher.teacherType === 'quran' && (
                          <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30 font-bold">قرآن</Badge>
                        )}
                        {teacher.teacherType === 'educational' && (
                          <Badge className="bg-blue-500/20 text-blue-600 border-blue-500/30 font-bold">تربوي</Badge>
                        )}
                        {teacher.teacherType === 'both' && (
                          <Badge className="bg-purple-500/20 text-purple-600 border-purple-500/30 font-bold">قرآن وتربوي</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {/* البريد الإلكتروني */}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span className="text-sm font-medium">{teacher.email}</span>
                </div>

                {/* الهاتف */}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span className="text-sm font-medium" dir="ltr">{teacher.phone}</span>
                </div>

                {/* إحصائيات */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {/* عدد الحصص */}
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold mb-1">عدد الحصص</div>
                    <div className="text-xl font-black text-blue-700 dark:text-blue-300">{teacher.totalSessions || 0}</div>
                  </div>

                  {/* عدد الساعات */}
                  <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
                    <div className="text-xs text-purple-600 dark:text-purple-400 font-semibold mb-1">عدد الساعات</div>
                    <div className="text-xl font-black text-purple-700 dark:text-purple-300">{teacher.totalHours}</div>
                  </div>
                </div>

                {/* الأجر بالساعة */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                    <span className="text-sm font-bold text-orange-700 dark:text-orange-300">الأجر/ساعة:</span>
                  </div>
                  <span className="text-orange-700 dark:text-orange-300 font-black">
                    {teacher.hourlyRate.toLocaleString('ar-EG')} ج.م
                  </span>
                </div>

                {/* الراتب المحسوب */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-2 border-green-300 dark:border-green-700">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-green-600 dark:text-green-400" />
                    <span className="text-sm font-bold text-green-700 dark:text-green-300">الراتب المحسوب:</span>
                  </div>
                  <span className="text-lg text-green-700 dark:text-green-300 font-black">
                    {(teacher.hourlyRate * teacher.totalHours).toLocaleString('ar-EG')} ج.م
                  </span>
                </div>

                {/* الأزرار */}
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all"
                    onClick={() => openEditDialog(teacher)}
                  >
                    <Edit className="h-4 w-4 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className={`flex-1 font-bold transition-all ${teacher.status === 'inactive'
                        ? 'hover:bg-success/10 hover:text-success hover:border-success'
                        : 'hover:bg-destructive/10 hover:text-destructive hover:border-destructive'
                      }`}
                    onClick={() => openDeactivateDialog(teacher)}
                  >
                    <UserX className="h-4 w-4 ml-1" />
                    {teacher.status === 'inactive' ? 'تفعيل' : 'إيقاف'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialog إضافة معلم */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-full sm:h-auto sm:max-w-[620px] md:max-w-[720px] lg:max-w-[820px] max-h-[90vh] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-y-auto">
          {/* Header */}
          <div className="p-6 pb-4 border-b-2 border-primary/20 bg-gradient-to-r from-primary/5 to-transparent shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-3">
                <span className="p-3 rounded-xl bg-gradient-to-br from-primary to-primary/70 text-white shadow-lg">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div>
                  <div>إضافة معلم جديد</div>
                  <DialogDescription className="text-sm font-medium mt-1">
                    أدخل بيانات المعلم الجديد
                  </DialogDescription>
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-6">
            <div className="space-y-6">
              {/* البيانات الشخصية */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20 border-2 border-blue-200/50 dark:border-blue-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-8 w-1.5 bg-blue-500 rounded-full"></span>
                  <h3 className="font-black text-lg text-blue-700 dark:text-blue-400">البيانات الشخصية</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="name"
                    placeholder="أدخل اسم المعلم"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-bold text-muted-foreground">البريد الإلكتروني</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-bold text-muted-foreground">كلمة المرور</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="أدخل كلمة المرور"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-bold text-muted-foreground">رقم الهاتف</Label>
                  <Input
                    id="phone"
                    placeholder="أدخل رقم الهاتف"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 text-left ltr"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* البيانات المهنية */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-orange-50/50 to-transparent dark:from-orange-950/20 border-2 border-orange-200/50 dark:border-orange-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-8 w-1.5 bg-orange-500 rounded-full"></span>
                  <h3 className="font-black text-lg text-orange-700 dark:text-orange-400">البيانات المهنية</h3>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacherType" className="text-sm font-bold text-muted-foreground">نوع المعلم</Label>
                  <Select value={formData.teacherType} onValueChange={(value: 'quran' | 'educational' | 'both') => setFormData({ ...formData, teacherType: value })}>
                    <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                      <SelectValue placeholder="اختر نوع المعلم" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="quran">
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-500">●</span>
                          معلم قرآن
                        </div>
                      </SelectItem>
                      <SelectItem value="educational">
                        <div className="flex items-center gap-2">
                          <span className="text-blue-500">●</span>
                          معلم تربوي
                        </div>
                      </SelectItem>
                      <SelectItem value="both">
                        <div className="flex items-center gap-2">
                          <span className="text-purple-500">●</span>
                          قرآن وتربوي
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.teacherType === 'both' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="hourlyRateQuran" className="text-sm font-bold text-muted-foreground">الأجر/ساعة (قرآن)</Label>
                      <div className="relative">
                        <Input
                          id="hourlyRateQuran"
                          type="number"
                          placeholder="0"
                          value={formData.hourlyRateQuran}
                          onChange={(e) => setFormData({ ...formData, hourlyRateQuran: Number(e.target.value), hourlyRate: Number(e.target.value) })}
                          className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="hourlyRateEducational" className="text-sm font-bold text-muted-foreground">الأجر/ساعة (تربوي)</Label>
                      <div className="relative">
                        <Input
                          id="hourlyRateEducational"
                          type="number"
                          placeholder="0"
                          value={formData.hourlyRateEducational}
                          onChange={(e) => setFormData({ ...formData, hourlyRateEducational: Number(e.target.value) })}
                          className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="hourlyRate" className="text-sm font-bold text-muted-foreground">الأجر بالساعة</Label>
                    <div className="relative">
                      <Input
                        id="hourlyRate"
                        type="number"
                        placeholder="0"
                        value={formData.hourlyRate}
                        onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                        className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t-2 border-border/20 bg-muted/30 shrink-0">
            <DialogFooter className="gap-3 grid grid-cols-2 sm:flex">
              <Button 
                variant="outline" 
                onClick={() => setIsAddDialogOpen(false)} 
                className="h-12 px-6 font-bold border-2 hover:bg-muted order-2 sm:order-1"
              >
                إلغاء
              </Button>
              <Button
                onClick={handleAddTeacher}
                disabled={!formData.name || !formData.email || !formData.password || !formData.phone}
                className="h-12 px-8 font-black text-base shadow-lg hover:shadow-xl transition-all hover:scale-105 bg-gradient-to-r from-primary via-primary to-emerald-600 hover:from-primary/90 hover:via-primary/90 hover:to-emerald-600/90 order-1 sm:order-2"
              >
                <Plus className="ml-2 h-5 w-5" />
                إضافة المعلم
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل معلم */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-full sm:h-auto sm:max-w-[620px] md:max-w-[720px] lg:max-w-[820px] max-h-[90vh] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-y-auto">
          {/* Header */}
          <div className="p-6 pb-4 border-b-2 border-orange-500/20 bg-gradient-to-r from-orange-500/5 to-transparent shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-3">
                <span className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg">
                  <Edit className="h-6 w-6" />
                </span>
                <div>
                  <div>تعديل بيانات المعلم</div>
                  <DialogDescription className="text-sm font-medium mt-1">
                    تعديل بيانات المعلم المسجلة
                  </DialogDescription>
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-6">
            <div className="space-y-6">
              {/* البيانات الشخصية */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20 border-2 border-blue-200/50 dark:border-blue-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-8 w-1.5 bg-blue-500 rounded-full"></span>
                  <h3 className="font-black text-lg text-blue-700 dark:text-blue-400">البيانات الشخصية</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="edit-name"
                    placeholder="أدخل اسم المعلم"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email" className="text-sm font-bold text-muted-foreground">البريد الإلكتروني</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-password" className="text-sm font-bold text-muted-foreground">كلمة المرور (اتركها فارغة إذا لم ترد التغيير)</Label>
                  <Input
                    id="edit-password"
                    type="password"
                    placeholder="أدخل كلمة مرور جديدة"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-phone" className="text-sm font-bold text-muted-foreground">رقم الهاتف</Label>
                  <Input
                    id="edit-phone"
                    placeholder="أدخل رقم الهاتف"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 text-left ltr"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* البيانات المهنية */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-orange-50/50 to-transparent dark:from-orange-950/20 border-2 border-orange-200/50 dark:border-orange-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-8 w-1.5 bg-orange-500 rounded-full"></span>
                  <h3 className="font-black text-lg text-orange-700 dark:text-orange-400">البيانات المهنية</h3>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-teacherType" className="text-sm font-bold text-muted-foreground">نوع المعلم</Label>
                  <Select value={formData.teacherType} onValueChange={(value: 'quran' | 'educational' | 'both') => setFormData({ ...formData, teacherType: value })}>
                    <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="quran">
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-500">●</span>
                          معلم قرآن
                        </div>
                      </SelectItem>
                      <SelectItem value="educational">
                        <div className="flex items-center gap-2">
                          <span className="text-blue-500">●</span>
                          معلم تربوي
                        </div>
                      </SelectItem>
                      <SelectItem value="both">
                        <div className="flex items-center gap-2">
                          <span className="text-purple-500">●</span>
                          قرآن وتربوي
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.teacherType === 'both' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-hourlyRateQuran" className="text-sm font-bold text-muted-foreground">الأجر/ساعة (قرآن)</Label>
                      <div className="relative">
                        <Input
                          id="edit-hourlyRateQuran"
                          type="number"
                          value={formData.hourlyRateQuran}
                          onChange={(e) => setFormData({ ...formData, hourlyRateQuran: Number(e.target.value), hourlyRate: Number(e.target.value) })}
                          className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-hourlyRateEducational" className="text-sm font-bold text-muted-foreground">الأجر/ساعة (تربوي)</Label>
                      <div className="relative">
                        <Input
                          id="edit-hourlyRateEducational"
                          type="number"
                          value={formData.hourlyRateEducational}
                          onChange={(e) => setFormData({ ...formData, hourlyRateEducational: Number(e.target.value) })}
                          className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="edit-hourlyRate" className="text-sm font-bold text-muted-foreground">الأجر بالساعة</Label>
                    <div className="relative">
                      <Input
                        id="edit-hourlyRate"
                        type="number"
                        value={formData.hourlyRate}
                        onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                        className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t-2 border-border/20 bg-muted/30 shrink-0">
            <DialogFooter className="gap-3 grid grid-cols-2 sm:flex">
              <Button 
                variant="outline" 
                onClick={() => setIsEditDialogOpen(false)} 
                className="h-12 px-6 font-bold border-2 hover:bg-muted order-2 sm:order-1"
              >
                إلغاء
              </Button>
              <Button
                onClick={handleEditTeacher}
                disabled={!formData.name || !formData.email || !formData.phone}
                className="h-12 px-8 font-black text-base shadow-lg hover:shadow-xl transition-all hover:scale-105 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 order-1 sm:order-2"
              >
                <Edit className="ml-2 h-5 w-5" />
                حفظ التغييرات
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog إيقاف/تفعيل معلم */}
      <AlertDialog open={isDeactivateDialogOpen} onOpenChange={setIsDeactivateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">
              {selectedTeacher?.status === 'inactive' ? 'تفعيل المعلم' : 'إيقاف المعلم'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {selectedTeacher?.status === 'inactive'
                ? `سيتم تفعيل المعلم ${selectedTeacher?.name} وإعادته للحالة النشطة.`
                : `سيتم إيقاف المعلم ${selectedTeacher?.name} مؤقتاً.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivateTeacher}>
              {selectedTeacher?.status === 'inactive' ? 'تفعيل' : 'إيقاف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
