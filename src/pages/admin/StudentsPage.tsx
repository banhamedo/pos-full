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
import { students as initialStudents } from '@/data/mockData';
import { Plus, Search, Edit, Archive, Snowflake, Phone, Calendar, Wallet, GraduationCap, CheckCircle2, AlertCircle, User, MessageCircle, DollarSign, Send, Filter, X, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// أنواع الأنظمة
type SystemType = 'quran' | 'educational';

// باقات الاشتراك
interface SubscriptionPackage {
  id: string;
  name: string;
  systemType: SystemType;
  sessionsCount: number; // عدد الحصص
  price: number; // السعر الإجمالي
  duration: string; // المدة (شهر، شهرين، إلخ)
}

// باقات الاشتراك من قاعدة البيانات
// يتم تحميلها من backend/subscriptions.php

interface Student {
  id: string;
  name: string;
  phone?: string;
  parentPhone?: string;
  whatsapp?: string;
  systemType: SystemType; // نوع النظام
  teacherId: string; // المعلم
  scheduleTime?: string; // الموعد المختار
  packageId: string; // باقة الاشتراك
  remainingSessions: number; // الحصص المتبقية
  status: 'active' | 'frozen' | 'archived';
}

export default function StudentsPage() {
  const [studentsList, setStudentsList] = useState<Student[]>(initialStudents);
  // قائمة المعلمين من قاعدة البيانات
  interface TeacherItem { id: string; name: string; teacherType: 'quran' | 'educational' | 'both'; }
  const [teachersList, setTeachersList] = useState<TeacherItem[]>([]);
  // قائمة الباقات من قاعدة البيانات
  const [packagesList, setPackagesList] = useState<SubscriptionPackage[]>([]);
  // المواعيد المتاحة للمعلم المختار
  const [teacherSlots, setTeacherSlots] = useState<Array<{id: string; dayOfWeek: string; startTime: string; endTime: string}>>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isFreezeDialogOpen, setIsFreezeDialogOpen] = useState(false);
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    systemType: '' as SystemType | '',
    teacherId: '',
    scheduleTime: '',
    packageId: '',
  });
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [systemTypeFilter, setSystemTypeFilter] = useState<string>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [sessionsFilter, setSessionsFilter] = useState<string>('all');
  const [packageFilter, setPackageFilter] = useState<string>('all');
  
  const { toast } = useToast();

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await fetch('https://refaq.online/backend/students.php');
        const data = await response.json();

        if (!response.ok || !data.success) {
          console.error('Failed to load students', data);
          return;
        }

        const apiStudents = data.data as Student[];
        setStudentsList(apiStudents);
      } catch (error) {
        console.error('Error loading students', error);
      }
    };

  

    const fetchTeachers = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/teachers.php');
        const data = await res.json();
        if (res.ok && data.success) {
          setTeachersList((data.data || []) as TeacherItem[]);
        } else {
          console.error('Failed to load teachers', data);
        }
      } catch (e) {
        console.error('Error loading teachers', e);
      }
    };

    const fetchPackages = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/subscriptions.php');
        const data = await res.json();
        if (res.ok && data.success) {
          const mapped: SubscriptionPackage[] = (data.data || []).map((p: any) => ({
            id: String(p.id),
            name: p.name,
            systemType: p.type === 'educational' ? 'educational' : 'quran',
            sessionsCount: Number(p.sessionsCount || p.sessions_count || 0),
            price: Number(p.price || 0),
            duration: String(p.duration || ''),
          }));
          setPackagesList(mapped);
          // Debug: يمكن إزالة هذا لاحقاً
          if (!mapped.length) {
            console.warn('No subscription packages returned from backend');
          }
        } else {
          console.error('Failed to load packages', data);
          toast({ title: 'تعذر تحميل الباقات', description: 'تحقق من اتصال الخادم أو جدول الباقات', variant: 'destructive' });
        }
      } catch (e) {
        console.error('Error loading packages', e);
        toast({ title: 'تعذر تحميل الباقات', description: 'حدث خطأ أثناء الاتصال بالخادم', variant: 'destructive' });
      }
    };

    fetchStudents();
    fetchTeachers();
    fetchPackages();
  }, []);

  // Count active filters
  const activeFiltersCount = [
    statusFilter !== 'all',
    systemTypeFilter !== 'all',
    teacherFilter !== 'all',
    sessionsFilter !== 'all',
    packageFilter !== 'all',
  ].filter(Boolean).length;

  // Reset all filters
  const resetFilters = () => {
    setStatusFilter('all');
    setSystemTypeFilter('all');
    setTeacherFilter('all');
    setSessionsFilter('all');
    setPackageFilter('all');
    setSearchQuery('');
  };

  const filteredStudents = studentsList.filter(student => {
    // Search filter
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (student.whatsapp && student.whatsapp.includes(searchQuery));
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
    
    // System type filter
    const matchesSystemType = systemTypeFilter === 'all' || student.systemType === systemTypeFilter;
    
    // Teacher filter
    const matchesTeacher = teacherFilter === 'all' || student.teacherId === teacherFilter;
    
    // Sessions filter
    let matchesSessions = true;
    if (sessionsFilter === 'low') {
      matchesSessions = student.remainingSessions <= 2 && student.remainingSessions > 0;
    } else if (sessionsFilter === 'ended') {
      matchesSessions = student.remainingSessions === 0;
    }
    
    // Package filter
    const matchesPackage = packageFilter === 'all' || student.packageId === packageFilter;
    
    return matchesSearch && matchesStatus && matchesSystemType && matchesTeacher && matchesSessions && matchesPackage;
  });

  // الحصول على المعلمين المتاحين حسب نوع النظام
  const getAvailableTeachers = () => {
    if (!formData.systemType) return [];
    return teachersList.filter(t => 
      t.teacherType === formData.systemType || t.teacherType === 'both'
    );
  };

  // الحصول على باقات الاشتراك حسب نوع النظام
  const getAvailablePackages = () => {
    if (!formData.systemType) return [];
    return packagesList.filter(p => p.systemType === formData.systemType);
  };

  // تحويل الوقت من 24 ساعة إلى 12 ساعة
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const period = hour >= 12 ? 'م' : 'ص';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${hour12}:${minutes} ${period}`;
  };

  // جلب المواعيد المتاحة للمعلم
  const fetchTeacherSlots = async (teacherId: string) => {
    if (!teacherId) {
      setTeacherSlots([]);
      return;
    }
    
    try {
      const response = await fetch(`https://refaq.online/backend/teacher_slots.php?teacherId=${teacherId}`);
      const data = await response.json();
      if (data.success) {
        setTeacherSlots(data.data);
      } else {
        setTeacherSlots([]);
      }
    } catch (error) {
      console.error('Error fetching teacher slots:', error);
      setTeacherSlots([]);
    }
  };

  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;
    try {
      const response = await fetch('https://refaq.online/backend/students.php?action=delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(selectedStudent.id) }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        toast({ title: 'فشل حذف الطالب', description: data.message || 'حدث خطأ غير متوقع', variant: 'destructive' });
        return;
      }
      setStudentsList(studentsList.filter(s => s.id !== selectedStudent.id));
      setIsDeleteDialogOpen(false);
      setSelectedStudent(null);
      toast({ title: 'تم حذف الطالب', description: 'تم حذف الطالب نهائيًا' });
    } catch (error) {
      toast({ title: 'فشل حذف الطالب', description: 'تعذر الاتصال بالخادم', variant: 'destructive' });
    }
  };

  // تحديث المواعيد عند تغيير المعلم
  React.useEffect(() => {
    if (formData.teacherId) {
      fetchTeacherSlots(formData.teacherId);
    } else {
      setTeacherSlots([]);
    }
  }, [formData.teacherId]);

  const getTeacher = (teacherId: string) => teachersList.find(t => t.id === teacherId);
  const getPackage = (packageId: string) => packagesList.find(p => p.id === packageId);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-success text-success-foreground font-bold">نشط</Badge>;
      case 'frozen':
        return <Badge className="bg-warning text-warning-foreground font-bold">مجمد</Badge>;
      default:
        return <Badge variant="secondary" className="font-bold">مؤرشف</Badge>;
    }
  };

  const handleAddStudent = async () => {
    const selectedPackage = getPackage(formData.packageId);
    if (!selectedPackage) return;

    const remainingSessions = selectedPackage.sessionsCount;

    try {
      const response = await fetch('https://refaq.online/backend/students.php?action=create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          whatsapp: formData.whatsapp,
          systemType: formData.systemType,
          teacherId: formData.teacherId,
          scheduleTime: formData.scheduleTime,
          packageId: formData.packageId,
          remainingSessions,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في إضافة الطالب',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const created = data.data as Student;
      setStudentsList([...studentsList, created]);
      setIsAddDialogOpen(false);
      setFormData({ name: '', whatsapp: '', systemType: '', teacherId: '', scheduleTime: '', packageId: '' });
      toast({
        title: 'تم إضافة الطالب',
        description: `تم إضافة ${created.name} بنجاح`,
      });
    } catch (error) {
      console.error('Create student error', error);
      toast({
        title: 'خطأ في إضافة الطالب',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleEditStudent = async () => {
    if (!selectedStudent) return;

    const selectedPackage = getPackage(formData.packageId);
    const remainingSessions = selectedPackage ? selectedPackage.sessionsCount : selectedStudent.remainingSessions;

    try {
      const response = await fetch('https://refaq.online/backend/students.php?action=update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: Number(selectedStudent.id),
          name: formData.name,
          whatsapp: formData.whatsapp,
          systemType: formData.systemType,
          teacherId: formData.teacherId,
          scheduleTime: formData.scheduleTime,
          packageId: formData.packageId,
          remainingSessions,
          status: selectedStudent.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في تحديث الطالب',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const updated = data.data as Student;

      setStudentsList(studentsList.map(student => (student.id === updated.id ? updated : student)));
      setIsEditDialogOpen(false);
      setSelectedStudent(null);
      setFormData({ name: '', whatsapp: '', systemType: '', teacherId: '', scheduleTime: '', packageId: '' });
      toast({
        title: 'تم تحديث الطالب',
        description: 'تم تحديث بيانات الطالب بنجاح',
      });
    } catch (error) {
      console.error('Update student error', error);
      toast({
        title: 'خطأ في تحديث الطالب',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleFreezeStudent = async () => {
    if (!selectedStudent) return;
    const newStatus = selectedStudent.status === 'frozen' ? 'active' : 'frozen';

    try {
      const response = await fetch('https://refaq.online/backend/students.php?action=update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: Number(selectedStudent.id),
          name: selectedStudent.name,
          whatsapp: selectedStudent.whatsapp,
          systemType: selectedStudent.systemType,
          teacherId: selectedStudent.teacherId,
          scheduleTime: selectedStudent.scheduleTime,
          packageId: selectedStudent.packageId,
          remainingSessions: selectedStudent.remainingSessions,
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في تغيير حالة الطالب',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const updated = data.data as Student;

      setStudentsList(studentsList.map(student => (student.id === updated.id ? updated : student)));
      setIsFreezeDialogOpen(false);
      setSelectedStudent(null);
      toast({
        title: newStatus === 'frozen' ? 'تم تجميد الطالب' : 'تم تفعيل الطالب',
        description: `تم ${newStatus === 'frozen' ? 'تجميد' : 'تفعيل'} ${updated.name}`,
      });
    } catch (error) {
      console.error('Freeze student error', error);
      toast({
        title: 'خطأ في تغيير حالة الطالب',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleArchiveStudent = async () => {
    if (!selectedStudent) return;

    try {
      const response = await fetch('https://refaq.online/backend/students.php?action=update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: Number(selectedStudent.id),
          name: selectedStudent.name,
          whatsapp: selectedStudent.whatsapp,
          systemType: selectedStudent.systemType,
          teacherId: selectedStudent.teacherId,
          scheduleTime: selectedStudent.scheduleTime,
          packageId: selectedStudent.packageId,
          remainingSessions: selectedStudent.remainingSessions,
          status: 'archived',
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في أرشفة الطالب',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const updated = data.data as Student;

      setStudentsList(studentsList.map(student => (student.id === updated.id ? updated : student)));
      setIsArchiveDialogOpen(false);
      setSelectedStudent(null);
      toast({
        title: 'تم أرشفة الطالب',
        description: 'تم نقل الطالب إلى الأرشيف',
        variant: 'destructive',
      });
    } catch (error) {
      console.error('Archive student error', error);
      toast({
        title: 'خطأ في أرشفة الطالب',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const openEditDialog = (student: Student) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name,
      whatsapp: student.whatsapp || '',
      systemType: student.systemType,
      teacherId: student.teacherId,
      scheduleTime: student.scheduleTime || '',
      packageId: student.packageId,
    });
    setIsEditDialogOpen(true);
  };

  const openFreezeDialog = (student: Student) => {
    setSelectedStudent(student);
    setIsFreezeDialogOpen(true);
  };

  const openArchiveDialog = (student: Student) => {
    setSelectedStudent(student);
    setIsArchiveDialogOpen(true);
  };

  const openDeleteDialog = (student: Student) => {
    setSelectedStudent(student);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">إدارة الطلاب</h1>
            <p className="text-muted-foreground font-medium">إضافة وتعديل وإدارة بيانات الطلاب</p>
            {filteredStudents.length > 0 && (
              <Badge className="mt-2 bg-primary/20 text-primary border-primary/30 font-bold text-base px-3 py-1">
                {filteredStudents.length} طالب
              </Badge>
            )}
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="gap-2 px-6 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all hover:scale-105"
          >
            <Plus className="h-5 w-5" />
            إضافة طالب
          </Button>
        </div>
      </div>

      {/* الفلاتر */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              <CardTitle className="text-xl font-black">الفلاتر</CardTitle>
              {activeFiltersCount > 0 && (
                <Badge className="bg-primary text-primary-foreground font-bold">
                  {activeFiltersCount}
                </Badge>
              )}
            </div>
            {activeFiltersCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="gap-2 text-muted-foreground hover:text-destructive font-bold"
              >
                <X className="h-4 w-4" />
                إعادة تعيين
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* البحث */}
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم أو رقم الواتساب..."
              className="pr-12 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* صف الفلاتر */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* فلتر الحالة */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-muted-foreground">الحالة</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-11 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="font-bold">جميع الحالات</span>
                  </SelectItem>
                  <SelectItem value="active">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-success"></span>
                      <span className="font-medium">نشط</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="frozen">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-warning"></span>
                      <span className="font-medium">مجمد</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="archived">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-secondary"></span>
                      <span className="font-medium">مؤرشف</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر نوع النظام */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-muted-foreground">نوع النظام</Label>
              <Select value={systemTypeFilter} onValueChange={setSystemTypeFilter}>
                <SelectTrigger className="h-11 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="font-bold">جميع الأنظمة</span>
                  </SelectItem>
                  <SelectItem value="quran">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium">قرآن</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="educational">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span className="font-medium">تربوي</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر المعلم */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-muted-foreground">المعلم</Label>
              <Select value={teacherFilter} onValueChange={setTeacherFilter}>
                <SelectTrigger className="h-11 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="font-bold">جميع المعلمين</span>
                  </SelectItem>
                  {teachersList.map(teacher => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      <span className="font-medium">{teacher.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* فلتر الحصص */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-muted-foreground">الحصص المتبقية</Label>
              <Select value={sessionsFilter} onValueChange={setSessionsFilter}>
                <SelectTrigger className="h-11 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="font-bold">الكل</span>
                  </SelectItem>
                  <SelectItem value="low">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-warning" />
                      <span className="font-medium">قليلة (≤ 2)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="ended">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-destructive" />
                      <span className="font-medium">انتهت</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* فلتر الباقة */}
            <div className="space-y-2">
              <Label className="text-sm font-bold text-muted-foreground">الباقة</Label>
              <Select value={packageFilter} onValueChange={setPackageFilter}>
                <SelectTrigger className="h-11 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <span className="font-bold">جميع الباقات</span>
                  </SelectItem>
                  {packagesList.map(pkg => (
                    <SelectItem key={pkg.id} value={pkg.id}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{pkg.name}</span>
                        <Badge className={`text-xs ${pkg.systemType === 'quran' ? 'bg-emerald-500/20 text-emerald-700' : 'bg-blue-500/20 text-blue-700'}`}>
                          {pkg.systemType === 'quran' ? 'قرآن' : 'تربوي'}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* رسالة عدم وجود نتائج */}
      {filteredStudents.length === 0 && (
        <Card className="shadow-xl border-2 border-dashed border-border/50">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-4 rounded-full bg-muted/50 mb-4">
              <Search className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">لا توجد نتائج</h3>
            <p className="text-muted-foreground text-center mb-4">
              لم يتم العثور على طلاب مطابقين للفلاتر المحددة
            </p>
            {activeFiltersCount > 0 && (
              <Button
                variant="outline"
                onClick={resetFilters}
                className="gap-2 font-bold"
              >
                <X className="h-4 w-4" />
                إعادة تعيين الفلاتر
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudents.map((student) => {
          const teacher = getTeacher(student.teacherId);
          const pkg = getPackage(student.packageId);
          return (
            <Card
              key={student.id}
              className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
            >
              {/* شريط علوي ملون */}
              <div className={`absolute top-0 left-0 right-0 h-2 ${student.status === 'active' ? 'bg-gradient-to-r from-success to-success/70' :
                student.status === 'frozen' ? 'bg-gradient-to-r from-warning to-warning/70' :
                  'bg-gradient-to-r from-secondary to-secondary/70'
                }`}></div>

              <CardHeader className="pb-4 pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl shadow-lg ${student.status === 'active' ? 'bg-gradient-to-br from-success/20 to-success/10' :
                      student.status === 'frozen' ? 'bg-gradient-to-br from-warning/20 to-warning/10' :
                        'bg-gradient-to-br from-secondary/20 to-secondary/10'
                      }`}>
                      <GraduationCap className={`h-6 w-6 ${student.status === 'active' ? 'text-success' :
                        student.status === 'frozen' ? 'text-warning' :
                          'text-secondary-foreground'
                        }`} />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-black mb-1">{student.name}</CardTitle>
                      <div className="flex gap-2">
                        {getStatusBadge(student.status)}
                        {student.systemType === 'quran' && (
                          <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30 font-bold text-xs">قرآن</Badge>
                        )}
                        {student.systemType === 'educational' && (
                          <Badge className="bg-blue-500/20 text-blue-600 border-blue-500/30 font-bold text-xs">تربوي</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {/* واتساب */}
                {student.whatsapp && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MessageCircle className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium" dir="ltr">{student.whatsapp}</span>
                  </div>
                )}

                {/* المعلم */}
                {teacher && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <GraduationCap className="h-4 w-4" />
                    <span className="text-sm font-medium">{teacher.name}</span>
                  </div>
                )}

                {/* الموعد */}
                {student.scheduleTime && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm font-medium">{student.scheduleTime}</span>
                  </div>
                )}

                {/* الباقة */}
                {pkg && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10">
                    <span className="text-sm font-bold text-primary">{pkg.name}</span>
                    <Badge className="bg-green-500/20 text-green-700 font-bold">{pkg.price} ج.م</Badge>
                  </div>
                )}

                {/* الحصص المتبقية */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-bold text-foreground">الحصص المتبقية:</span>
                  </div>
                  {student.remainingSessions > 0 ? (
                    <div className="flex items-center gap-1">
                      <span className="text-primary font-black text-lg">
                        {student.remainingSessions}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <AlertCircle className="h-4 w-4 text-destructive" />
                      <span className="text-destructive font-black">انتهت</span>
                    </div>
                  )}
                </div>

                {/* الأزرار */}
                <div className="space-y-2 pt-2">
                  {/* أزرار التحكم */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all"
                      onClick={() => openEditDialog(student)}
                    >
                      <Edit className="h-4 w-4 ml-1" />
                      تعديل
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={`flex-1 font-bold transition-all ${student.status === 'frozen'
                        ? 'hover:bg-success/10 hover:text-success hover:border-success'
                        : 'hover:bg-warning/10 hover:text-warning hover:border-warning'
                        }`}
                      onClick={() => openFreezeDialog(student)}
                      disabled={student.status === 'archived'}
                    >
                      <Snowflake className="h-4 w-4 ml-1" />
                      {student.status === 'frozen' ? 'تفعيل' : 'تجميد'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all"
                      onClick={() => openArchiveDialog(student)}
                      disabled={student.status === 'archived'}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all"
                      onClick={() => openDeleteDialog(student)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialog إضافة طالب */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-full sm:h-auto sm:max-w-[750px] max-h-[90vh] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-y-auto">
          {/* Header with Gradient */}
          <div className="relative p-6 pb-5 border-b border-border/10 bg-gradient-to-br from-primary/10 via-emerald-500/5 to-transparent shrink-0">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
            <DialogHeader className="relative z-10">
              <DialogTitle className="text-3xl font-black flex items-center gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-primary to-emerald-600 shadow-lg">
                  <GraduationCap className="h-7 w-7 text-white" />
                </div>
                <span className="bg-gradient-to-r from-primary to-emerald-600 bg-clip-text text-transparent">
                  إضافة طالب جديد
                </span>
              </DialogTitle>
              <DialogDescription className="text-base font-medium mt-2 text-muted-foreground">
                أدخل بيانات الطالب الجديد بدقة
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 py-5 sm:p-6 sm:py-5">
            <div className="space-y-6">
              {/* البيانات الشخصية */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-blue-50/50 to-blue-100/30 dark:from-blue-950/20 dark:to-blue-900/10 border-2 border-blue-200/50 dark:border-blue-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 rounded-lg bg-blue-500/10">
                    <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="font-black text-lg text-blue-900 dark:text-blue-100">البيانات الشخصية</h3>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-bold text-blue-700 dark:text-blue-300 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    اسم الطالب
                  </Label>
                  <Input
                    id="name"
                    placeholder="أدخل اسم الطالب رباعي"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 border-2 border-blue-200/50 dark:border-blue-800/50 focus:border-blue-500 transition-all bg-white dark:bg-slate-900 shadow-sm"
                  />
                </div>
              </div>

              {/* بيانات التواصل */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-emerald-50/50 to-emerald-100/30 dark:from-emerald-950/20 dark:to-emerald-900/10 border-2 border-emerald-200/50 dark:border-emerald-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10">
                    <Phone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="font-black text-lg text-emerald-900 dark:text-emerald-100">بيانات التواصل</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp" className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      رقم الواتساب
                    </Label>
                    <Input
                      id="whatsapp"
                      placeholder="01xxxxxxxxx"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="h-11 text-left ltr border-2 border-emerald-200/50 dark:border-emerald-800/50 focus:border-emerald-500 bg-white dark:bg-slate-900 shadow-sm"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* بيانات الاشتراك */}
              <div className="space-y-4 p-5 rounded-xl bg-gradient-to-br from-amber-50/50 to-amber-100/30 dark:from-amber-950/20 dark:to-amber-900/10 border-2 border-amber-200/50 dark:border-amber-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 rounded-lg bg-amber-500/10">
                    <Calendar className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <h3 className="font-black text-lg text-amber-900 dark:text-amber-100">بيانات الاشتراك</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* نوع النظام */}
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="systemType" className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      نوع النظام
                    </Label>
                    <Select 
                      value={formData.systemType} 
                      onValueChange={(value: SystemType) => setFormData({ ...formData, systemType: value, teacherId: '', scheduleTime: '', packageId: '' })}
                    >
                      <SelectTrigger className="h-12 border-2 border-amber-200/50 dark:border-amber-800/50 focus:border-amber-500 bg-white dark:bg-slate-900 shadow-sm">
                        <SelectValue placeholder="اختر نوع النظام أولاً" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="quran">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-500 text-lg">●</span>
                            <span className="font-bold">نظام قرآن</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="educational">
                          <div className="flex items-center gap-2">
                            <span className="text-blue-500 text-lg">●</span>
                            <span className="font-bold">نظام تربوي</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* المعلم - يظهر بعد اختيار النظام */}
                  {formData.systemType && (
                    <div className="space-y-2">
                      <Label htmlFor="teacher" className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        المعلم
                      </Label>
                      <Select 
                        value={formData.teacherId} 
                        onValueChange={(value) => setFormData({ ...formData, teacherId: value, scheduleTime: '' })}
                      >
                        <SelectTrigger className="h-12 border-2 border-amber-200/50 dark:border-amber-800/50 focus:border-amber-500 bg-white dark:bg-slate-900 shadow-sm">
                          <SelectValue placeholder="اختر المعلم" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableTeachers().map(teacher => (
                            <SelectItem key={teacher.id} value={teacher.id}>
                              <div className="flex items-center gap-2">
                                <span className="font-bold">{teacher.name}</span>
                                {teacher.teacherType === 'quran' && <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-500/30 text-xs">قرآن</Badge>}
                                {teacher.teacherType === 'educational' && <Badge className="bg-blue-500/20 text-blue-700 border-blue-500/30 text-xs">تربوي</Badge>}
                                {teacher.teacherType === 'both' && <Badge className="bg-purple-500/20 text-purple-700 border-purple-500/30 text-xs">كلاهما</Badge>}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* الموعد - يظهر بعد اختيار المعلم */}
                  {formData.teacherId && (
                    <div className="space-y-2">
                      <Label htmlFor="schedule" className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        الموعد
                      </Label>
                      {teacherSlots.length === 0 ? (
                        <div className="p-4 border-2 border-dashed border-amber-300 rounded-lg text-center">
                          <p className="text-sm text-muted-foreground">
                            لا توجد مواعيد متاحة لهذا المعلم
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            يرجى اختيار معلم آخر أو التواصل مع المعلم لإضافة مواعيده
                          </p>
                        </div>
                      ) : (
                        <Select value={formData.scheduleTime} onValueChange={(value) => setFormData({ ...formData, scheduleTime: value })}>
                          <SelectTrigger className="h-12 border-2 border-amber-200/50 dark:border-amber-800/50 focus:border-amber-500 bg-white dark:bg-slate-900 shadow-sm">
                            <SelectValue placeholder="اختر الموعد" />
                          </SelectTrigger>
                          <SelectContent className="max-h-[300px]">
                            {teacherSlots.map((slot) => (
                              <SelectItem key={slot.id} value={`${slot.dayOfWeek} ${slot.startTime} - ${slot.endTime}`}>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{slot.dayOfWeek}</span>
                                  <span className="text-muted-foreground">من</span>
                                  <span className="font-medium">{formatTime(slot.startTime)}</span>
                                  <span className="text-muted-foreground">إلى</span>
                                  <span className="font-medium">{formatTime(slot.endTime)}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}

                  {/* باقة الاشتراك - يظهر بعد اختيار النظام */}
                  {formData.systemType && (
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="package" className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        باقة الاشتراك
                      </Label>
                      <Select value={formData.packageId} onValueChange={(value) => setFormData({ ...formData, packageId: value })}>
                        <SelectTrigger className="h-12 border-2 border-amber-200/50 dark:border-amber-800/50 focus:border-amber-500 bg-white dark:bg-slate-900 shadow-sm">
                          <SelectValue placeholder="اختر باقة الاشتراك" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailablePackages().map(pkg => (
                            <SelectItem key={pkg.id} value={pkg.id}>
                              <div className="flex items-center justify-between gap-4 w-full">
                                <span className="font-black text-base">{pkg.name}</span>
                                <div className="flex items-center gap-2 text-xs">
                                  <Badge variant="outline" className="font-bold border-blue-500/30 text-blue-700">{pkg.sessionsCount} حصة</Badge>
                                  <Badge className="bg-green-500/20 text-green-700 border-green-500/30 font-black">{pkg.price} ج.م</Badge>
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer with Gradient */}
          <div className="p-6 pt-4 border-t-2 border-border/20 bg-gradient-to-t from-muted/30 to-transparent shrink-0">
            <DialogFooter className="gap-3 sm:gap-3 grid grid-cols-2 sm:flex">
              <Button 
                variant="outline" 
                onClick={() => setIsAddDialogOpen(false)} 
                className="h-12 px-6 font-bold border-2 hover:bg-muted/50 transition-all w-full sm:w-auto"
              >
                إلغاء
              </Button>
              <Button
                onClick={handleAddStudent}
                disabled={!formData.name || !formData.whatsapp || !formData.systemType || !formData.teacherId || !formData.packageId}
                className="h-12 px-8 font-black text-lg shadow-xl hover:shadow-2xl transition-all hover:scale-105 bg-gradient-to-r from-primary via-emerald-600 to-emerald-500 hover:from-primary/90 hover:via-emerald-600/90 hover:to-emerald-500/90 disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
              >
                <Plus className="ml-2 h-5 w-5" />
                إضافة الطالب
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل طالب */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-full sm:h-auto sm:max-w-[700px] max-h-[90vh] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-y-auto">
          {/* Header */}
          <div className="p-6 pb-4 border-b border-border/10 sm:border-0 sm:pb-0 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-2">
                <span className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Edit className="h-6 w-6" />
                </span>
                تعديل بيانات الطالب
              </DialogTitle>
              <DialogDescription className="text-base font-medium hidden sm:block">
                تعديل بيانات الطالب المسجلة
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 py-4 sm:p-0 sm:py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* البيانات الشخصية */}
              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-primary rounded-full"></span>
                  <h3 className="font-bold text-lg">البيانات الشخصية</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="edit-name"
                    placeholder="أدخل اسم الطالب"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
              </div>

              {/* بيانات التواصل */}
              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2 mb-2 pt-2 border-t border-dashed border-border/30">
                  <span className="h-6 w-1 bg-success rounded-full"></span>
                  <h3 className="font-bold text-lg">بيانات التواصل</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-whatsapp" className="text-sm font-bold text-muted-foreground">رقم الواتساب</Label>
                    <Input
                      id="edit-whatsapp"
                      placeholder="أدخل رقم الواتساب"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 text-left ltr"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* بيانات الاشتراك */}
              <div className="space-y-4 md:col-span-2">
                <div className="flex items-center gap-2 mb-2 pt-2 border-t border-dashed border-border/30">
                  <span className="h-6 w-1 bg-warning rounded-full"></span>
                  <h3 className="font-bold text-lg">بيانات الاشتراك</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* نوع النظام */}
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="edit-systemType" className="text-sm font-bold text-muted-foreground">نوع النظام</Label>
                    <Select 
                      value={formData.systemType} 
                      onValueChange={(value: SystemType) => setFormData({ ...formData, systemType: value, teacherId: '', scheduleTime: '', packageId: '' })}
                    >
                      <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                        <SelectValue placeholder="اختر نوع النظام" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="quran">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-500">●</span>
                            نظام قرآن
                          </div>
                        </SelectItem>
                        <SelectItem value="educational">
                          <div className="flex items-center gap-2">
                            <span className="text-blue-500">●</span>
                            نظام تربوي
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* المعلم - يظهر بعد اختيار النظام */}
                  {formData.systemType && (
                    <div className="space-y-2">
                      <Label htmlFor="edit-teacher" className="text-sm font-bold text-muted-foreground">المعلم</Label>
                      <Select 
                        value={formData.teacherId} 
                        onValueChange={(value) => setFormData({ ...formData, teacherId: value, scheduleTime: '' })}
                      >
                        <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                          <SelectValue placeholder="اختر المعلم" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailableTeachers().map(teacher => (
                            <SelectItem key={teacher.id} value={teacher.id}>
                              <div className="flex items-center gap-2">
                                <span>{teacher.name}</span>
                                {teacher.teacherType === 'quran' && <Badge className="bg-emerald-500/20 text-emerald-600 text-xs">قرآن</Badge>}
                                {teacher.teacherType === 'educational' && <Badge className="bg-blue-500/20 text-blue-600 text-xs">تربوي</Badge>}
                                {teacher.teacherType === 'both' && <Badge className="bg-purple-500/20 text-purple-600 text-xs">كلاهما</Badge>}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* الموعد - يظهر بعد اختيار المعلم */}
                  {formData.teacherId && (
                    <div className="space-y-2">
                      <Label htmlFor="edit-schedule" className="text-sm font-bold text-muted-foreground">الموعد</Label>
                      {teacherSlots.length === 0 ? (
                        <div className="p-4 border-2 border-dashed rounded-lg text-center">
                          <p className="text-sm text-muted-foreground">
                            لا توجد مواعيد متاحة لهذا المعلم
                          </p>
                        </div>
                      ) : (
                        <Select value={formData.scheduleTime} onValueChange={(value) => setFormData({ ...formData, scheduleTime: value })}>
                          <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                            <SelectValue placeholder="اختر الموعد" />
                          </SelectTrigger>
                          <SelectContent className="max-h-[300px]">
                            {teacherSlots.map((slot) => (
                              <SelectItem key={slot.id} value={`${slot.dayOfWeek} ${slot.startTime} - ${slot.endTime}`}>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{slot.dayOfWeek}</span>
                                  <span className="text-muted-foreground">من</span>
                                  <span className="font-medium">{formatTime(slot.startTime)}</span>
                                  <span className="text-muted-foreground">إلى</span>
                                  <span className="font-medium">{formatTime(slot.endTime)}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}

                  {/* باقة الاشتراك - يظهر بعد اختيار النظام */}
                  {formData.systemType && (
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="edit-package" className="text-sm font-bold text-muted-foreground">باقة الاشتراك</Label>
                      <Select value={formData.packageId} onValueChange={(value) => setFormData({ ...formData, packageId: value })}>
                        <SelectTrigger className="h-12 sm:h-11 bg-muted/20 border-border/50">
                          <SelectValue placeholder="اختر باقة الاشتراك" />
                        </SelectTrigger>
                        <SelectContent>
                          {getAvailablePackages().map(pkg => (
                            <SelectItem key={pkg.id} value={pkg.id}>
                              <div className="flex items-center justify-between gap-4 w-full">
                                <span className="font-bold">{pkg.name}</span>
                                <div className="flex items-center gap-3 text-xs">
                                  <Badge variant="outline" className="font-bold">{pkg.sessionsCount} حصة</Badge>
                                  <Badge className="bg-green-500/20 text-green-700 font-bold">{pkg.price} ج.م</Badge>
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t border-border/10 bg-muted/5 sm:bg-transparent sm:border-t sm:pt-4 sm:p-0 shrink-0">
            <DialogFooter className="gap-3 sm:gap-2 grid grid-cols-2 sm:flex">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="h-12 sm:h-11 px-6 font-bold w-full sm:w-auto">
                إلغاء
              </Button>
              <Button
                onClick={handleEditStudent}
                disabled={!formData.name || !formData.whatsapp || !formData.systemType || !formData.teacherId || !formData.packageId}
                className="h-12 sm:h-11 px-8 font-black text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105 bg-primary hover:bg-primary/90 w-full sm:w-auto"
              >
                حفظ التغييرات
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog تجميد/تفعيل طالب */}
      <AlertDialog open={isFreezeDialogOpen} onOpenChange={setIsFreezeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">
              {selectedStudent?.status === 'frozen' ? 'تفعيل الطالب' : 'تجميد الطالب'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {selectedStudent?.status === 'frozen'
                ? `سيتم تفعيل الطالب ${selectedStudent?.name} وإعادته للحالة النشطة.`
                : `سيتم تجميد الطالب ${selectedStudent?.name} مؤقتاً.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleFreezeStudent}>
              {selectedStudent?.status === 'frozen' ? 'تفعيل' : 'تجميد'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog أرشفة طالب */}
      <AlertDialog open={isArchiveDialogOpen} onOpenChange={setIsArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">أرشفة الطالب</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم نقل الطالب <span className="font-bold text-foreground">{selectedStudent?.name}</span> إلى الأرشيف.
              يمكنك استعادته لاحقاً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchiveStudent} className="bg-destructive hover:bg-destructive/90">
              أرشفة
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog حذف طالب */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">حذف الطالب</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف الطالب <span className="font-bold text-foreground">{selectedStudent?.name}</span> نهائيًا، ولا يمكن التراجع عن هذه العملية.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteStudent} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
