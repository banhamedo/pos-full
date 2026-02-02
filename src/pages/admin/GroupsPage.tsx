import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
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
// استبدلنا البيانات التجريبية بتحميل فعلي من الباك اند
import { Plus, Search, Edit, Users, Calendar, Clock, Trash2, GraduationCap, User, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import CourseDialog from '@/components/courses/CourseDialog';

interface Group {
  id: string;
  name: string;
  level: string;
  courseId: string | null;
  currentLesson: number;
  teacherId: string;
  schedule: string;
  studentCount: number;
  maxStudents: number;
}

interface Course {
  id: string;
  name: string;
  totalLessons: number;
}

export default function GroupsPage() {
  const [groupsList, setGroupsList] = useState<Group[]>([]);
  // قائمة المعلمين من قاعدة البيانات
  interface TeacherItem { id: string; name: string; }
  const [teachersList, setTeachersList] = useState<TeacherItem[]>([]);
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCourseDialogOpen, setIsCourseDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    courseId: 'none',
    teacherId: '',
    days: [] as string[], // الأيام (متعددة)
    time: '', // الساعة
    maxStudents: 15,
  });
  const { toast } = useToast();

  // الأيام المتاحة
  const availableDays = [
    'السبت',
    'الأحد',
    'الاثنين',
    'الثلاثاء',
    'الأربعاء',
    'الخميس',
    'الجمعة',
  ];

  // دالة لإضافة أو إزالة يوم
  const toggleDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter(d => d !== day)
        : [...prev.days, day]
    }));
  };

  // الأوقات المتاحة
  const availableTimes = [
    '8:00 ص',
    '9:00 ص',
    '10:00 ص',
    '11:00 ص',
    '12:00 م',
    '1:00 م',
    '2:00 م',
    '3:00 م',
    '4:00 م',
    '5:00 م',
    '6:00 م',
    '7:00 م',
    '8:00 م',
    '9:00 م',
  ];

  const filteredGroups = groupsList.filter(group =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.level.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTeacher = (teacherId: string) => teachersList.find(t => t.id === teacherId);

  // تحميل البيانات من الباك اند
  useEffect(() => {
    const loadGroups = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/groups.php');
        const data = await res.json();
        if (res.ok && data.success) {
          setGroupsList(data.data || []);
        } else {
          console.error('Failed to load groups', data);
        }
      } catch (e) {
        console.error('Error loading groups', e);
      }
    };

    const loadTeachers = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/teachers.php');
        const data = await res.json();
        if (res.ok && data.success) {
          setTeachersList(data.data || []);
        } else {
          console.error('Failed to load teachers', data);
        }
      } catch (e) {
        console.error('Error loading teachers', e);
      }
    };

    const loadCourses = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/courses.php');
        const data = await res.json();
        if (res.ok && data.success) {
          setCoursesList(data.data || []);
        } else {
          console.error('Failed to load courses', data);
        }
      } catch (e) {
        console.error('Error loading courses', e);
      }
    };

    loadGroups();
    loadTeachers();
    loadCourses();
  }, []);

  const handleAddGroup = async () => {
    const daysText = formData.days.join(' و');
    const schedule = `${daysText} ${formData.time}`;
    
    // الحصول على اسم الكورس المختار
    const selectedCourse = coursesList.find(c => c.id === formData.courseId);
    const level = selectedCourse ? selectedCourse.name : 'بدون كورس';
    
    try {
      const res = await fetch('https://refaq.online/backend/groups.php?action=create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          level: level,
          courseId: formData.courseId !== 'none' ? Number(formData.courseId) : null,
          teacherId: Number(formData.teacherId),
          days: formData.days,
          time: formData.time,
          maxStudents: formData.maxStudents,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGroupsList((prev) => [data.data, ...prev]);
        setIsAddDialogOpen(false);
        setFormData({ name: '', courseId: 'none', teacherId: '', days: [], time: '', maxStudents: 15 });
        toast({ title: 'تم إنشاء المجموعة', description: `تم إنشاء ${data.data?.name || ''} بنجاح` });
      } else {
        toast({ title: 'تعذر إنشاء المجموعة', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const handleEditGroup = async () => {
    if (!selectedGroup) return;
    const daysText = formData.days.join(' و');
    const schedule = `${daysText} ${formData.time}`;
    
    // الحصول على اسم الكورس المختار
    const selectedCourse = coursesList.find(c => c.id === formData.courseId);
    const level = selectedCourse ? selectedCourse.name : 'بدون كورس';
    
    try {
      const res = await fetch('https://refaq.online/backend/groups.php?action=update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Number(selectedGroup.id),
          name: formData.name,
          level: level,
          courseId: formData.courseId !== 'none' ? Number(formData.courseId) : null,
          teacherId: Number(formData.teacherId),
          days: formData.days,
          time: formData.time,
          maxStudents: formData.maxStudents,
          studentCount: selectedGroup.studentCount,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGroupsList((prev) => prev.map(g => g.id === selectedGroup.id ? data.data : g));
        setIsEditDialogOpen(false);
        setSelectedGroup(null);
        setFormData({ name: '', courseId: 'none', teacherId: '', days: [], time: '', maxStudents: 15 });
        toast({ title: 'تم تحديث المجموعة', description: 'تم تحديث بيانات المجموعة بنجاح' });
      } else {
        toast({ title: 'تعذر تحديث المجموعة', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    try {
      const res = await fetch('https://refaq.online/backend/groups.php?action=delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(selectedGroup.id) }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGroupsList((prev) => prev.filter(group => group.id !== selectedGroup.id));
        setIsDeleteDialogOpen(false);
        setSelectedGroup(null);
        toast({ title: 'تم حذف المجموعة', description: 'تم حذف المجموعة بنجاح', variant: 'destructive' });
      } else {
        toast({ title: 'تعذر حذف المجموعة', description: data?.message || 'خطأ غير معروف' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الشبكة', description: 'تعذر الاتصال بالخادم' });
    }
  };

  const openEditDialog = (group: Group) => {
    setSelectedGroup(group);
    // فصل الأيام والساعة من الجدول
    const scheduleParts = group.schedule.split(' ');
    // البحث عن الساعة (تحتوي على ":" أو "ص" أو "م")
    const timeIndex = scheduleParts.findIndex(part => part.includes(':') || part.includes('ص') || part.includes('م'));
    const time = timeIndex !== -1 ? scheduleParts.slice(timeIndex).join(' ') : '';
    // الأيام هي كل شيء قبل الساعة (وإزالة كلمة "و")
    const daysText = timeIndex !== -1 ? scheduleParts.slice(0, timeIndex).join(' ') : scheduleParts.join(' ');
    const days = daysText.split(' و').map(d => d.trim()).filter(d => d && d !== 'و');
    
    setFormData({
      name: group.name,
      courseId: group.courseId || 'none',
      teacherId: group.teacherId,
      days: days,
      time: time,
      maxStudents: group.maxStudents,
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (group: Group) => {
    setSelectedGroup(group);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">إدارة المجموعات</h1>
            <p className="text-muted-foreground font-medium">إنشاء وتعديل المجموعات الدراسية</p>
          </div>
          <Button 
            onClick={() => setIsAddDialogOpen(true)}
            className="gap-2 px-6 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all hover:scale-105"
          >
            <Plus className="h-5 w-5" />
            إنشاء مجموعة
          </Button>
        </div>
      </div>

      {/* البحث */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="بحث عن مجموعة..."
              className="pr-12 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGroups.map((group) => {
          const teacher = getTeacher(group.teacherId);
          const fillPercentage = (group.studentCount / group.maxStudents) * 100;
          
          return (
            <Card
              key={group.id}
              className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
            >
              {/* شريط علوي ملون */}
              <div className={`absolute top-0 left-0 right-0 h-2 ${
                fillPercentage >= 90 ? 'bg-gradient-to-r from-destructive to-destructive/70' :
                fillPercentage >= 70 ? 'bg-gradient-to-r from-warning to-warning/70' :
                'bg-gradient-to-r from-success to-success/70'
              }`}></div>

              <CardHeader className="pb-4 pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <div className={`p-3 rounded-xl shadow-lg ${
                      fillPercentage >= 90 ? 'bg-gradient-to-br from-destructive/20 to-destructive/10' :
                      fillPercentage >= 70 ? 'bg-gradient-to-br from-warning/20 to-warning/10' :
                      'bg-gradient-to-br from-success/20 to-success/10'
                    }`}>
                      <Users className={`h-6 w-6 ${
                        fillPercentage >= 90 ? 'text-destructive' :
                        fillPercentage >= 70 ? 'text-warning' :
                        'text-success'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-black mb-1">{group.name}</CardTitle>
                      <p className="text-sm text-muted-foreground font-medium">{group.level}</p>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* المعلم */}
                <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/30">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-bold text-foreground">المعلم:</span>
                  <span className="text-sm font-medium text-muted-foreground">{teacher?.name}</span>
                </div>
                
                {/* الجدول */}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span className="text-sm font-medium">{group.schedule}</span>
                </div>

                {/* عدد الطلاب */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-foreground">الطلاب</span>
                    <span className="text-lg font-black">{group.studentCount} / {group.maxStudents}</span>
                  </div>
                  <Progress value={fillPercentage} className="h-3" />
                </div>

                {/* حالة المجموعة */}
                <Badge 
                  variant={fillPercentage >= 90 ? 'destructive' : fillPercentage >= 70 ? 'default' : 'secondary'}
                  className="w-full justify-center py-2 text-sm font-black"
                >
                  {fillPercentage >= 90 ? 'شبه ممتلئة' : fillPercentage >= 70 ? 'متوسطة' : 'متاحة'}
                </Badge>

                {/* الأزرار */}
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all"
                    onClick={() => openEditDialog(group)}
                  >
                    <Edit className="h-4 w-4 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all"
                    onClick={() => openDeleteDialog(group)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialog إنشاء مجموعة */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              إنشاء مجموعة جديدة
            </DialogTitle>
            <DialogDescription>
              أدخل بيانات المجموعة الجديدة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="font-bold text-sm">اسم المجموعة</Label>
              <Input
                id="name"
                placeholder="مثال: رياضيات - المستوى الأول"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="course" className="font-bold text-sm">المسار / الكورس *</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCourseDialogOpen(true)}
                  className="h-8 gap-1 text-xs"
                >
                  <Plus className="h-3 w-3" />
                  إضافة كورس جديد
                </Button>
              </div>
              <Select value={formData.courseId} onValueChange={(value) => setFormData({ ...formData, courseId: value })}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="اختر المسار أو الكورس" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <SelectItem value="none">بدون كورس</SelectItem>
                  {coursesList.map(course => (
                    <SelectItem key={course.id} value={course.id}>
                      <span className="font-medium">{course.name} ({course.totalLessons} حصة)</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="teacher" className="font-bold text-sm">المعلم</Label>
              <Select value={formData.teacherId} onValueChange={(value) => setFormData({ ...formData, teacherId: value })}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="اختر المعلم" />
                </SelectTrigger>
                <SelectContent>
                  {teachersList.map(teacher => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      <span className="font-medium">{teacher.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* الأيام والساعة */}
            <div className="space-y-4">
              {/* الأيام */}
              <div className="space-y-3">
                <Label className="font-bold text-sm">الأيام (يمكن اختيار أكثر من يوم)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {availableDays.map((day) => (
                    <Button
                      key={day}
                      type="button"
                      variant={formData.days.includes(day) ? "default" : "outline"}
                      className={`h-10 font-bold transition-all ${
                        formData.days.includes(day) 
                          ? 'bg-primary text-primary-foreground shadow-md' 
                          : 'hover:bg-primary/10'
                      }`}
                      onClick={() => toggleDay(day)}
                    >
                      {day}
                    </Button>
                  ))}
                </div>
                {formData.days.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <span className="text-sm font-bold text-muted-foreground">الأيام المختارة:</span>
                    {formData.days.map((day) => (
                      <Badge key={day} variant="secondary" className="font-bold">
                        {day}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* الساعة */}
              <div className="space-y-2">
                <Label htmlFor="time" className="font-bold text-sm">الساعة</Label>
                <Select value={formData.time} onValueChange={(value) => setFormData({ ...formData, time: value })}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="اختر الساعة" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTimes.map((time) => (
                      <SelectItem key={time} value={time}>
                        <span className="font-medium">{time}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxStudents" className="font-bold text-sm">الحد الأقصى للطلاب</Label>
              <Input
                id="maxStudents"
                type="number"
                placeholder="15"
                value={formData.maxStudents}
                onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
                className="h-11"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="h-11 px-6 font-bold">
              إلغاء
            </Button>
            <Button 
              onClick={handleAddGroup} 
              disabled={!formData.name || !formData.teacherId || formData.days.length === 0 || !formData.time}
              className="h-11 px-6 font-bold"
            >
              إنشاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل مجموعة */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Edit className="h-6 w-6 text-primary" />
              </div>
              تعديل المجموعة
            </DialogTitle>
            <DialogDescription>
              تعديل بيانات المجموعة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="font-bold text-sm">اسم المجموعة</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-course" className="font-bold text-sm">المسار / الكورس *</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCourseDialogOpen(true)}
                  className="h-8 gap-1 text-xs"
                >
                  <Plus className="h-3 w-3" />
                  إضافة كورس جديد
                </Button>
              </div>
              <Select value={formData.courseId} onValueChange={(value) => setFormData({ ...formData, courseId: value })}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="اختر المسار أو الكورس" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <SelectItem value="none">بدون كورس</SelectItem>
                  {coursesList.map(course => (
                    <SelectItem key={course.id} value={course.id}>
                      <span className="font-medium">{course.name} ({course.totalLessons} حصة)</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-teacher" className="font-bold text-sm">المعلم</Label>
              <Select value={formData.teacherId} onValueChange={(value) => setFormData({ ...formData, teacherId: value })}>
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {teachersList.map(teacher => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      <span className="font-medium">{teacher.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* الأيام والساعة */}
            <div className="space-y-4">
              {/* الأيام */}
              <div className="space-y-3">
                <Label className="font-bold text-sm">الأيام (يمكن اختيار أكثر من يوم)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {availableDays.map((day) => (
                    <Button
                      key={day}
                      type="button"
                      variant={formData.days.includes(day) ? "default" : "outline"}
                      className={`h-10 font-bold transition-all ${
                        formData.days.includes(day) 
                          ? 'bg-primary text-primary-foreground shadow-md' 
                          : 'hover:bg-primary/10'
                      }`}
                      onClick={() => toggleDay(day)}
                    >
                      {day}
                    </Button>
                  ))}
                </div>
                {formData.days.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <span className="text-sm font-bold text-muted-foreground">الأيام المختارة:</span>
                    {formData.days.map((day) => (
                      <Badge key={day} variant="secondary" className="font-bold">
                        {day}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* الساعة */}
              <div className="space-y-2">
                <Label htmlFor="edit-time" className="font-bold text-sm">الساعة</Label>
                <Select value={formData.time} onValueChange={(value) => setFormData({ ...formData, time: value })}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="اختر الساعة" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTimes.map((time) => (
                      <SelectItem key={time} value={time}>
                        <span className="font-medium">{time}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-maxStudents" className="font-bold text-sm">الحد الأقصى للطلاب</Label>
              <Input
                id="edit-maxStudents"
                type="number"
                value={formData.maxStudents}
                onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
                className="h-11"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="h-11 px-6 font-bold">
              إلغاء
            </Button>
            <Button 
              onClick={handleEditGroup} 
              disabled={!formData.name || !formData.teacherId || formData.days.length === 0 || !formData.time}
              className="h-11 px-6 font-bold"
            >
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog حذف مجموعة */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف المجموعة <span className="font-bold text-foreground">{selectedGroup?.name}</span> نهائياً.
              هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGroup} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog إضافة كورس */}
      <CourseDialog
        open={isCourseDialogOpen}
        onClose={() => {
          setIsCourseDialogOpen(false);
          // إعادة تحميل قائمة الكورسات بعد الإضافة
          const loadCourses = async () => {
            try {
              const res = await fetch('https://refaq.online/backend/courses.php');
              const data = await res.json();
              if (res.ok && data.success) {
                setCoursesList(data.data || []);
              }
            } catch (e) {
              console.error('Error loading courses', e);
            }
          };
          loadCourses();
        }}
        course={null}
      />
    </div>
  );
}
