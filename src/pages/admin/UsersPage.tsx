import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Plus, Search, Edit, Trash2, Mail, Shield, User, Eye, EyeOff, GraduationCap, BookOpen, Users, Settings, FileText, DollarSign, Bell, BarChart3, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// قائمة الصلاحيات المتاحة للمشرفين (صلاحيات إشرافية فقط)
const AVAILABLE_PERMISSIONS = [
  { id: 'view_teachers', label: 'عرض المعلمين', icon: GraduationCap, category: 'المعلمين' },
  { id: 'monitor_teachers', label: 'متابعة أداء المعلمين', icon: GraduationCap, category: 'المعلمين' },
  { id: 'view_students', label: 'عرض الطلاب', icon: Users, category: 'الطلاب' },
  { id: 'monitor_students', label: 'متابعة حضور الطلاب', icon: Users, category: 'الطلاب' },
  { id: 'view_sessions', label: 'عرض الحصص', icon: Calendar, category: 'الحصص' },
  { id: 'track_sessions', label: 'تتبع تنفيذ الحصص', icon: Calendar, category: 'الحصص' },
  { id: 'view_reports', label: 'عرض التقارير', icon: BarChart3, category: 'التقارير' },
  { id: 'review_reports', label: 'مراجعة تقارير المعلمين', icon: BarChart3, category: 'التقارير' },
  { id: 'send_notifications', label: 'إرسال الإشعارات', icon: Bell, category: 'الإشعارات' },
  { id: 'send_alerts', label: 'إرسال التنبيهات', icon: Bell, category: 'الإشعارات' },
  { id: 'view_notes', label: 'عرض الملاحظات', icon: FileText, category: 'الملاحظات' },
  { id: 'add_notes', label: 'إضافة ملاحظات داخلية', icon: FileText, category: 'الملاحظات' },
];

// أنواع المعلمين
type TeacherType = 'quran' | 'educational' | 'both';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'supervisor' | 'teacher';
  status: 'active' | 'inactive';
  salary?: number; // راتب المشرف
  hourlyRate?: number; // راتب الساعة للمعلم
  permissions?: string[]; // صلاحيات المشرف
  assignedTeachers?: string[]; // المعلمين المسؤول عنهم المشرف
  assignedStudents?: string[]; // الطلاب المسؤول عنهم المشرف
  teacherType?: TeacherType; // نوع المعلم (قرآن / تربوي / كلاهما)
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAddTeacherDialogOpen, setIsAddTeacherDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'supervisor' as User['role'],
    salary: 0,
    hourlyRate: 0,
    permissions: [] as string[],
    assignedTeachers: [] as string[],
    assignedStudents: [] as string[],
    teacherType: 'quran' as TeacherType,
  });

  useEffect(() => {
    const fetchSupervisors = async () => {
      try {
        const response = await fetch('https://refaq.online/backend/users.php?role=supervisor');
        const data = await response.json();

        if (!response.ok || !data.success) {
          console.error('Failed to load supervisors', data);
          return;
        }

        const apiUsers = data.data as User[];
        setUsers(apiUsers);
      } catch (error) {
        console.error('Error loading supervisors', error);
      }
    };

    const fetchTeachers = async () => {
      try {
        const response = await fetch('https://refaq.online/backend/users.php?role=teacher');
        const data = await response.json();

        if (!response.ok || !data.success) {
          console.error('Failed to load teachers', data);
          return;
        }

        const apiTeachers = data.data as User[];
        setTeachers(apiTeachers);
      } catch (error) {
        console.error('Error loading teachers', error);
      }
    };

    const fetchStudents = async () => {
      try {
        const response = await fetch('https://refaq.online/backend/students.php');
        const data = await response.json();

        if (!response.ok || !data.success) {
          console.error('Failed to load students', data);
          return;
        }

        const apiStudents = data.data as any[];
        setStudents(apiStudents);
      } catch (error) {
        console.error('Error loading students', error);
      }
    };

    fetchSupervisors();
    fetchTeachers();
    fetchStudents();
  }, []);

  // الحصول على قائمة المعلمين فقط
  const teachersList = teachers;

  // قائمة الطلاب
  const studentsList = students;

  // تصفية الطلاب بناءً على المعلمين المختارين
  const getFilteredStudents = () => {
    if (formData.assignedTeachers.length === 0) {
      return studentsList;
    }
    return studentsList.filter(student => 
      formData.assignedTeachers.includes(student.teacherId)
    );
  };

  const filteredStudentsList = getFilteredStudents();

  // دالة لتحديد/إلغاء صلاحية
  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(p => p !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  // دالة لتحديد/إلغاء طالب مسؤول عنه
  const toggleAssignedStudent = (studentId: string) => {
    setFormData(prev => ({
      ...prev,
      assignedStudents: prev.assignedStudents.includes(studentId)
        ? prev.assignedStudents.filter(s => s !== studentId)
        : [...prev.assignedStudents, studentId]
    }));
  };

  // دالة لتحديد/إلغاء معلم مسؤول عنه
  const toggleAssignedTeacher = (teacherId: string) => {
    setFormData(prev => ({
      ...prev,
      assignedTeachers: prev.assignedTeachers.includes(teacherId)
        ? prev.assignedTeachers.filter(t => t !== teacherId)
        : [...prev.assignedTeachers, teacherId]
    }));
  };

  // دالة للحصول على اسم نوع المعلم
  const getTeacherTypeLabel = (type: TeacherType) => {
    switch (type) {
      case 'quran': return 'معلم قرآن';
      case 'educational': return 'معلم تربوي';
      case 'both': return 'معلم قرآن وتربوي';
    }
  };

  // دالة للحصول على badge نوع المعلم
  const getTeacherTypeBadge = (type?: TeacherType) => {
    if (!type) return null;
    switch (type) {
      case 'quran':
        return <Badge className="bg-emerald-500/20 text-emerald-500 border-emerald-500/30 font-bold">معلم قرآن</Badge>;
      case 'educational':
        return <Badge className="bg-blue-500/20 text-blue-500 border-blue-500/30 font-bold">معلم تربوي</Badge>;
      case 'both':
        return <Badge className="bg-purple-500/20 text-purple-500 border-purple-500/30 font-bold">قرآن وتربوي</Badge>;
    }
  };

  const filteredUsers = users
    .filter(user => user.role === 'supervisor') // عرض المشرفين فقط
    .filter(user =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-primary font-bold">إداري</Badge>;
      case 'supervisor':
        return <Badge className="bg-info text-info-foreground font-bold">مشرف</Badge>;
      default:
        return <Badge variant="secondary" className="font-bold">معلم</Badge>;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'إداري';
      case 'supervisor': return 'مشرف';
      default: return 'معلم';
    }
  };

  const handleAddUser = async () => {
    try {
      const response = await fetch('https://refaq.online/backend/users.php?action=create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          salary: formData.salary,
          permissions: formData.permissions,
          assignedTeachers: formData.assignedTeachers,
          assignedStudents: formData.assignedStudents,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في إضافة المشرف',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const created = data.data as User;
      setUsers([...users, created]);
      setIsAddDialogOpen(false);
      setIsAddTeacherDialogOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'supervisor', salary: 0, hourlyRate: 0, permissions: [], assignedTeachers: [], assignedStudents: [], teacherType: 'quran' });
      toast({
        title: 'تم إضافة المشرف',
        description: `تم إضافة ${created.name} بنجاح`,
      });
    } catch (error) {
      console.error('Create supervisor error', error);
      toast({
        title: 'خطأ في إضافة المشرف',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleAddTeacher = async () => {
    try {
      const response = await fetch('https://refaq.online/backend/teachers.php?action=create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: '', // optional
          teacherType: formData.teacherType,
          hourlyRate: formData.hourlyRate,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في إضافة المعلم',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const created = data.data as User;
      setTeachers([...teachers, created]);
      setIsAddTeacherDialogOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'supervisor', salary: 0, hourlyRate: 0, permissions: [], assignedTeachers: [], assignedStudents: [], teacherType: 'quran' });
      toast({
        title: 'تم إضافة المعلم',
        description: `تم إضافة ${created.name} بنجاح`,
      });
    } catch (error) {
      console.error('Create teacher error', error);
      toast({
        title: 'خطأ في إضافة المعلم',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleEditUser = async () => {
    if (!selectedUser) return;

    try {
      const response = await fetch('https://refaq.online/backend/users.php?action=update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: Number(selectedUser.id),
          name: formData.name,
          email: formData.email,
          salary: formData.salary,
          permissions: formData.permissions,
          assignedTeachers: formData.assignedTeachers,
          assignedStudents: formData.assignedStudents,
          status: selectedUser.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في تحديث البيانات',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const updated = data.data as User;

      setUsers(users.map(user => (user.id === updated.id ? updated : user)));
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'supervisor',
        salary: 0,
        hourlyRate: 0,
        permissions: [],
        assignedTeachers: [],
        assignedStudents: [],
        teacherType: 'quran',
      });
      toast({
        title: 'تم تحديث البيانات',
        description: 'تم تحديث البيانات بنجاح',
      });
    } catch (error) {
      console.error('Update supervisor error', error);
      toast({
        title: 'خطأ في تحديث البيانات',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    try {
      const response = await fetch('https://refaq.online/backend/users.php?action=delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: Number(selectedUser.id) }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في الحذف',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      setUsers(users.filter(user => user.id !== selectedUser.id));
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      toast({
        title: 'تم الحذف',
        description: 'تم الحذف بنجاح',
        variant: 'destructive',
      });
    } catch (error) {
      console.error('Delete supervisor error', error);
      toast({
        title: 'خطأ في الحذف',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';

    try {
      const response = await fetch('https://refaq.online/backend/users.php?action=update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: Number(user.id),
          name: user.name,
          email: user.email,
          salary: user.salary,
          permissions: user.permissions || [],
          assignedTeachers: user.assignedTeachers || [],
          assignedStudents: user.assignedStudents || [],
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          title: 'خطأ في تغيير الحالة',
          description: data.message || 'حدث خطأ غير متوقع',
          variant: 'destructive',
        });
        return;
      }

      const updated = data.data as User;
      setUsers(users.map(u => (u.id === updated.id ? updated : u)));
      toast({
        title: newStatus === 'active' ? 'تم التفعيل' : 'تم التعطيل',
        description: `تم ${newStatus === 'active' ? 'تفعيل' : 'تعطيل'} ${user.name}`,
      });
    } catch (error) {
      console.error('Toggle status error', error);
      toast({
        title: 'خطأ في تغيير الحالة',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    }
  };

  const openEditDialog = (user: User) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      salary: user.salary || 0,
      hourlyRate: user.hourlyRate || 0,
      permissions: user.permissions || [],
      assignedTeachers: user.assignedTeachers || [],
      assignedStudents: user.assignedStudents || [],
      teacherType: user.teacherType || 'quran',
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-cyan-500 via-blue-500 to-indigo-500 p-8 rounded-2xl shadow-2xl overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">إدارة المشرفين</h1>
            <p className="text-cyan-100">إضافة وتعديل وإدارة حسابات المشرفين والصلاحيات</p>
          </div>
          
          <Button
            onClick={() => {
              setFormData({
                name: '',
                email: '',
                password: '',
                role: 'supervisor',
                salary: 0,
                hourlyRate: 0,
                permissions: [],
                assignedTeachers: [],
                assignedStudents: [],
                teacherType: 'quran',
              });
              setIsAddDialogOpen(true);
            }}
            className="gap-2 px-6 py-6 text-base font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 shadow-xl hover:shadow-2xl transition-all"
          >
            <Plus className="h-5 w-5" />
            إضافة مشرف
          </Button>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-400/20 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-400/20 rounded-full -ml-24 -mb-24"></div>
      </div>

      {/* البحث */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="بحث عن مستخدم..."
              className="pr-12 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map((user) => (
          <Card
            key={user.id}
            className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
          >
            {/* شريط علوي ملون */}
            <div className={`absolute top-0 left-0 right-0 h-2 ${user.role === 'admin' ? 'bg-gradient-to-r from-primary to-primary/70' :
              user.role === 'supervisor' ? 'bg-gradient-to-r from-info to-info/70' :
                'bg-gradient-to-r from-secondary to-secondary/70'
              }`}></div>

            <CardHeader className="pb-4 pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl shadow-lg ${user.role === 'admin' ? 'bg-gradient-to-br from-primary/20 to-primary/10' :
                    user.role === 'supervisor' ? 'bg-gradient-to-br from-info/20 to-info/10' :
                      'bg-gradient-to-br from-secondary/20 to-secondary/10'
                    }`}>
                    <User className={`h-6 w-6 ${user.role === 'admin' ? 'text-primary' :
                      user.role === 'supervisor' ? 'text-info' :
                        'text-secondary-foreground'
                      }`} />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-black mb-1">{user.name}</CardTitle>
                    {getRoleBadge(user.role)}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* البريد الإلكتروني */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-4 w-4" />
                <span className="text-sm font-medium">{user.email}</span>
              </div>

              {/* نوع المعلم */}
              {user.role === 'teacher' && user.teacherType && (
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                  {getTeacherTypeBadge(user.teacherType)}
                </div>
              )}

              {/* الطلاب المسؤول عنهم */}
              {user.role === 'supervisor' && user.assignedStudents && user.assignedStudents.length > 0 && (
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center gap-2 mb-2">
                    <GraduationCap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">الطلاب ({user.assignedStudents.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {user.assignedStudents.slice(0, 4).map(studentId => {
                      const student = studentsList.find(s => s.id === studentId);
                      return student ? (
                        <Badge key={studentId} variant="outline" className="text-xs">{student.name}</Badge>
                      ) : null;
                    })}
                    {user.assignedStudents.length > 4 && (
                      <Badge variant="outline" className="text-xs">+{user.assignedStudents.length - 4}</Badge>
                    )}
                  </div>
                </div>
              )}

              {/* الراتب */}
              {user.role === 'supervisor' && user.salary && (
                <div className="flex items-center justify-between p-3 bg-cyan-50 dark:bg-cyan-950/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
                  <span className="text-sm font-semibold text-cyan-700 dark:text-cyan-300">الراتب الشهري:</span>
                  <span className="text-lg font-bold text-cyan-600 dark:text-cyan-400">{user.salary} ج.م</span>
                </div>
              )}
              {user.role === 'teacher' && user.hourlyRate && (
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                  <span className="text-sm font-semibold text-green-700 dark:text-green-300">راتب الساعة:</span>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">{user.hourlyRate} ج.م</span>
                </div>
              )}

              {/* صلاحيات المشرف */}
              {user.role === 'supervisor' && user.permissions && user.permissions.length > 0 && (
                <div className="p-3 bg-info/5 rounded-lg border border-info/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Settings className="h-4 w-4 text-info" />
                    <span className="text-sm font-bold text-info">الصلاحيات ({user.permissions.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {user.permissions.slice(0, 3).map(permId => {
                      const perm = AVAILABLE_PERMISSIONS.find(p => p.id === permId);
                      return perm ? (
                        <Badge key={permId} variant="outline" className="text-xs">{perm.label}</Badge>
                      ) : null;
                    })}
                    {user.permissions.length > 3 && (
                      <Badge variant="outline" className="text-xs">+{user.permissions.length - 3}</Badge>
                    )}
                  </div>
                </div>
              )}

              {/* المعلمين المسؤول عنهم */}
              {user.role === 'supervisor' && user.assignedTeachers && user.assignedTeachers.length > 0 && (
                <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    <span className="text-sm font-bold text-purple-600 dark:text-purple-400">المعلمين ({user.assignedTeachers.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {user.assignedTeachers.slice(0, 3).map(teacherId => {
                      const teacher = teachers.find(t => t.id === teacherId);
                      return teacher ? (
                        <Badge key={teacherId} variant="outline" className="text-xs">{teacher.name}</Badge>
                      ) : null;
                    })}
                    {user.assignedTeachers.length > 3 && (
                      <Badge variant="outline" className="text-xs">+{user.assignedTeachers.length - 3}</Badge>
                    )}
                  </div>
                </div>
              )}

              {/* الحالة */}
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" />
                <Badge
                  variant={user.status === 'active' ? 'default' : 'secondary'}
                  className="font-bold"
                >
                  {user.status === 'active' ? 'نشط' : 'معطل'}
                </Badge>
              </div>

              {/* الأزرار */}
              <div className="flex items-center gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all"
                  onClick={() => openEditDialog(user)}
                >
                  <Edit className="h-4 w-4 ml-1" />
                  تعديل
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={`flex-1 font-bold transition-all ${user.status === 'active'
                    ? 'hover:bg-warning/10 hover:text-warning hover:border-warning'
                    : 'hover:bg-success/10 hover:text-success hover:border-success'
                    }`}
                  onClick={() => handleToggleStatus(user)}
                >
                  {user.status === 'active' ? (
                    <>
                      <EyeOff className="h-4 w-4 ml-1" />
                      تعطيل
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 ml-1" />
                      تفعيل
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all"
                  onClick={() => openDeleteDialog(user)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog إضافة مشرف */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-full h-[100dvh] sm:h-auto sm:max-w-[500px] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="p-6 pb-4 border-b border-border/10 sm:border-0 sm:pb-0 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-2">
                <span className="p-2 rounded-lg bg-info/10 text-info">
                  <Shield className="h-6 w-6" />
                </span>
                إضافة مشرف جديد
              </DialogTitle>
              <DialogDescription className="text-base font-medium hidden sm:block">
                أدخل بيانات المشرف الجديد
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 py-4 sm:p-6 sm:py-4 sm:max-h-[70vh]">
            <div className="space-y-6">
              {/* بيانات المشرف الأساسية */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-info rounded-full"></span>
                  <h3 className="font-bold text-lg">بيانات المشرف</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="name"
                    placeholder="أدخل الاسم"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-info transition-all bg-muted/20"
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
                    className="h-12 sm:h-11 border-border/50 focus:border-info transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-bold text-muted-foreground">كلمة المرور</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type="password"
                      placeholder="أدخل كلمة المرور"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="h-12 sm:h-11 border-border/50 focus:border-info transition-all bg-muted/20"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salary" className="text-sm font-bold text-muted-foreground">الراتب الشهري</Label>
                  <div className="relative">
                    <Input
                      id="salary"
                      type="number"
                      placeholder="أدخل الراتب الشهري"
                      value={formData.salary || ''}
                      onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                      className="h-12 sm:h-11 border-border/50 focus:border-info transition-all bg-muted/20 pl-12 font-bold"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                  </div>
                </div>
              </div>

              {/* اختيار المعلمين المسؤول عنهم */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-purple-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">المعلمين المسؤول عنهم</h3>
                </div>
                <div className="space-y-3 max-h-48 overflow-y-auto p-3 bg-muted/20 rounded-lg border border-border/50">
                  {teachersList.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">لا يوجد معلمين متاحين</p>
                  ) : (
                    teachersList.map((teacher) => (
                      <div key={teacher.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                        <Checkbox
                          id={`teacher-${teacher.id}`}
                          checked={formData.assignedTeachers.includes(teacher.id)}
                          onCheckedChange={() => toggleAssignedTeacher(teacher.id)}
                        />
                        <Label
                          htmlFor={`teacher-${teacher.id}`}
                          className="flex-1 cursor-pointer font-medium"
                        >
                          {teacher.name}
                        </Label>
                        {teacher.teacherType && (
                          <Badge variant="outline" className="text-xs">
                            {getTeacherTypeLabel(teacher.teacherType)}
                          </Badge>
                        )}
                      </div>
                    ))
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  تم اختيار {formData.assignedTeachers.length} من {teachersList.length} معلم
                </p>
              </div>

              {/* اختيار الطلاب المسؤول عنهم */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-indigo-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">الطلاب المسؤول عنهم</h3>
                </div>
                {formData.assignedTeachers.length === 0 ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border-2 border-dashed border-amber-300 dark:border-amber-700 text-center">
                    <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                      يرجى اختيار معلم أو أكثر أولاً لعرض الطلاب الخاصين بهم
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 max-h-48 overflow-y-auto p-3 bg-muted/20 rounded-lg border border-border/50">
                      {filteredStudentsList.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">لا يوجد طلاب للمعلمين المختارين</p>
                      ) : (
                        filteredStudentsList.map((student) => {
                          const teacher = teachers.find(t => t.id === student.teacherId);
                          return (
                            <div key={student.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                              <Checkbox
                                id={`student-${student.id}`}
                                checked={formData.assignedStudents.includes(student.id)}
                                onCheckedChange={() => toggleAssignedStudent(student.id)}
                              />
                              <Label
                                htmlFor={`student-${student.id}`}
                                className="flex-1 cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{student.name}</span>
                                  {formData.assignedTeachers.length > 1 && teacher && (
                                    <Badge variant="outline" className="text-xs bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                                      {teacher.name}
                                    </Badge>
                                  )}
                                </div>
                              </Label>
                              <Badge variant="outline" className="text-xs">
                                {student.systemType === 'quran' ? 'قرآن' : 'تربوي'}
                              </Badge>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      تم اختيار {formData.assignedStudents.length} من {filteredStudentsList.length} طالب
                    </p>
                  </>
                )}
              </div>

              {/* الصلاحيات */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-info rounded-full"></span>
                  <h3 className="font-bold text-lg">الصلاحيات</h3>
                </div>
                <div className="space-y-3">
                  {Object.entries(
                    AVAILABLE_PERMISSIONS.reduce((acc, perm) => {
                      if (!acc[perm.category]) acc[perm.category] = [];
                      acc[perm.category].push(perm);
                      return acc;
                    }, {} as Record<string, typeof AVAILABLE_PERMISSIONS>)
                  ).map(([category, perms]) => (
                    <div key={category} className="space-y-2">
                      <h4 className="text-sm font-bold text-muted-foreground">{category}</h4>
                      <div className="space-y-2 pr-4">
                        {perms.map((perm) => (
                          <div key={perm.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                            <Checkbox
                              id={`perm-${perm.id}`}
                              checked={formData.permissions.includes(perm.id)}
                              onCheckedChange={() => togglePermission(perm.id)}
                            />
                            <Label
                              htmlFor={`perm-${perm.id}`}
                              className="flex-1 cursor-pointer font-medium flex items-center gap-2"
                            >
                              <perm.icon className="h-4 w-4 text-muted-foreground" />
                              {perm.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  تم اختيار {formData.permissions.length} من {AVAILABLE_PERMISSIONS.length} صلاحية
                </p>
              </div>

            </div>
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t border-border/10 bg-muted/5 sm:bg-transparent sm:border-t sm:pt-4 sm:p-0 shrink-0">
            <DialogFooter className="gap-3 sm:gap-2 grid grid-cols-2 sm:flex">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="h-12 sm:h-11 px-6 font-bold w-full sm:w-auto">
                إلغاء
              </Button>
              <Button
                onClick={handleAddUser}
                disabled={!formData.name || !formData.email || !formData.password}
                className="h-12 sm:h-11 px-8 font-black text-lg bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 shadow-lg hover:shadow-xl transition-all hover:scale-105 w-full sm:w-auto"
              >
                <Plus className="mr-2 h-5 w-5" />
                إضافة
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog إضافة معلم */}
      <Dialog open={isAddTeacherDialogOpen} onOpenChange={setIsAddTeacherDialogOpen}>
        <DialogContent className="w-full h-[100dvh] sm:h-auto sm:max-w-[500px] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="p-6 pb-4 border-b border-border/10 sm:border-0 sm:pb-0 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-2">
                <span className="p-2 rounded-lg bg-success/10 text-success">
                  <GraduationCap className="h-6 w-6" />
                </span>
                إضافة معلم جديد
              </DialogTitle>
              <DialogDescription className="text-base font-medium hidden sm:block">
                أدخل بيانات المعلم الجديد
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 py-4 sm:p-6 sm:py-4">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-success rounded-full"></span>
                  <h3 className="font-bold text-lg">بيانات المعلم</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="teacher-name"
                    placeholder="أدخل الاسم"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-success transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-email" className="text-sm font-bold text-muted-foreground">البريد الإلكتروني</Label>
                  <Input
                    id="teacher-email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-success transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-password" className="text-sm font-bold text-muted-foreground">كلمة المرور</Label>
                  <Input
                    id="teacher-password"
                    type="password"
                    placeholder="أدخل كلمة المرور"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-success transition-all bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hourlyRate" className="text-sm font-bold text-muted-foreground">راتب الساعة</Label>
                  <div className="relative">
                    <Input
                      id="hourlyRate"
                      type="number"
                      placeholder="أدخل راتب الساعة"
                      value={formData.hourlyRate || ''}
                      onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                      className="h-12 sm:h-11 border-border/50 focus:border-success transition-all bg-muted/20 pl-12 font-bold"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                  </div>
                </div>
              </div>

              {/* نوع المعلم */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-purple-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">نوع المعلم</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'quran'
                      ? 'bg-emerald-500/10 border-emerald-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'quran' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'quran' ? 'bg-emerald-500/20' : 'bg-muted/30'}`}>
                      <BookOpen className={`h-5 w-5 ${formData.teacherType === 'quran' ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'quran' ? 'text-emerald-500' : ''}`}>معلم قرآن</span>
                    </div>
                    {formData.teacherType === 'quran' && (
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'educational'
                      ? 'bg-blue-500/10 border-blue-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'educational' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'educational' ? 'bg-blue-500/20' : 'bg-muted/30'}`}>
                      <GraduationCap className={`h-5 w-5 ${formData.teacherType === 'educational' ? 'text-blue-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'educational' ? 'text-blue-500' : ''}`}>معلم تربوي</span>
                    </div>
                    {formData.teacherType === 'educational' && (
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'both'
                      ? 'bg-purple-500/10 border-purple-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'both' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'both' ? 'bg-purple-500/20' : 'bg-muted/30'}`}>
                      <Users className={`h-5 w-5 ${formData.teacherType === 'both' ? 'text-purple-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'both' ? 'text-purple-500' : ''}`}>قرآن وتربوي</span>
                    </div>
                    {formData.teacherType === 'both' && (
                      <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                    )}
                  </div>
                </div>
              </div>

              {/* المعلمون والطلاب التابعون للمشرف */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-emerald-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">المعلمون والطلاب التابعون للمشرف</h3>
                </div>

                {/* اختيار المعلمين */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-500" />
                    <span className="text-sm font-bold">المعلمون</span>
                    <Badge variant="outline" className="text-xs">{formData.assignedTeachers.length} مُحدد</Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-muted/20 rounded-xl border border-border/30">
                    {teachersList.map((teacher) => (
                      <button
                        type="button"
                        key={teacher.id}
                        className={`flex items-center justify-between p-2 rounded-lg border text-right text-sm font-medium transition-all ${formData.assignedTeachers.includes(teacher.id)
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 shadow-sm'
                          : 'bg-background border-border/40 hover:bg-muted/40'
                          }`}
                        onClick={() => toggleAssignedTeacher(teacher.id)}
                      >
                        <span>{teacher.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* اختيار الطلاب */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-indigo-500" />
                    <span className="text-sm font-bold">الطلاب</span>
                    <Badge variant="outline" className="text-xs">{formData.assignedStudents.length} مُحدد</Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-muted/20 rounded-xl border border-border/30">
                    {studentsList.map((student) => (
                      <button
                        type="button"
                        key={student.id}
                        className={`flex items-center justify-between p-2 rounded-lg border text-right text-sm font-medium transition-all ${formData.assignedStudents.includes(student.id)
                          ? 'bg-indigo-500/10 border-indigo-500 text-indigo-600 shadow-sm'
                          : 'bg-background border-border/40 hover:bg-muted/40'
                          }`}
                        onClick={() => toggleAssignedStudent(student.id)}
                      >
                        <span>{student.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t border-border/10 bg-muted/5 sm:bg-transparent sm:border-t sm:pt-4 sm:p-0 shrink-0">
            <DialogFooter className="gap-3 sm:gap-2 grid grid-cols-2 sm:flex">
              <Button variant="outline" onClick={() => setIsAddTeacherDialogOpen(false)} className="h-12 sm:h-11 px-6 font-bold w-full sm:w-auto">
                إلغاء
              </Button>
              <Button
                onClick={handleAddTeacher}
                disabled={!formData.name || !formData.email || !formData.password}
                className="h-12 sm:h-11 px-8 font-black text-lg bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-xl transition-all hover:scale-105 w-full sm:w-auto"
              >
                <Plus className="mr-2 h-5 w-5" />
                إضافة
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-full h-[100dvh] sm:h-auto sm:max-w-[500px] p-0 gap-0 bg-background border-none shadow-2xl flex flex-col sm:block sm:rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="p-6 pb-4 border-b border-border/10 sm:border-0 sm:pb-0 shrink-0">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-2">
                <span className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Edit className="h-6 w-6" />
                </span>
                تعديل البيانات
              </DialogTitle>
              <DialogDescription className="text-base font-medium hidden sm:block">
                تعديل بيانات {selectedUser?.role === 'supervisor' ? 'المشرف' : 'المعلم'}
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 py-4 sm:p-6 sm:py-4 sm:max-h-[70vh]">
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-primary rounded-full"></span>
                  <h3 className="font-bold text-lg">بيانات المستخدم</h3>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className="text-sm font-bold text-muted-foreground">الاسم</Label>
                  <Input
                    id="edit-name"
                    placeholder="أدخل الاسم"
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
                  <Label htmlFor="edit-password" className="text-sm font-bold text-muted-foreground">كلمة المرور الجديدة (اختياري)</Label>
                  <Input
                    id="edit-password"
                    type="password"
                    placeholder="اتركه فارغاً للإبقاء على كلمة المرور الحالية"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20"
                  />
                </div>
                {formData.role === 'supervisor' && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-salary" className="text-sm font-bold text-muted-foreground">الراتب الشهري</Label>
                    <div className="relative">
                      <Input
                        id="edit-salary"
                        type="number"
                        placeholder="أدخل الراتب الشهري"
                        value={formData.salary || ''}
                        onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                        className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                    </div>
                  </div>
                )}
                {formData.role === 'teacher' && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-hourlyRate" className="text-sm font-bold text-muted-foreground">راتب الساعة</Label>
                    <div className="relative">
                      <Input
                        id="edit-hourlyRate"
                        type="number"
                        placeholder="أدخل راتب الساعة"
                        value={formData.hourlyRate || ''}
                        onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                        className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                    </div>
                  </div>
                )}
              </div>

              {/* الراتب - للمشرفين */}
              {formData.role === 'supervisor' && (
                <div className="space-y-2">
                  <Label htmlFor="edit-salary" className="text-sm font-bold text-muted-foreground">الراتب الشهري</Label>
                  <div className="relative">
                    <Input
                      id="edit-salary"
                      type="number"
                      placeholder="أدخل الراتب الشهري"
                      value={formData.salary || ''}
                      onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                      className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                  </div>
                </div>
              )}

              {/* راتب الساعة - للمعلمين */}
              {formData.role === 'teacher' && (
                <div className="space-y-2">
                  <Label htmlFor="edit-hourlyRate" className="text-sm font-bold text-muted-foreground">راتب الساعة</Label>
                  <div className="relative">
                    <Input
                      id="edit-hourlyRate"
                      type="number"
                      placeholder="أدخل راتب الساعة"
                      value={formData.hourlyRate || ''}
                      onChange={(e) => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                      className="h-12 sm:h-11 border-border/50 focus:border-primary transition-all bg-muted/20 pl-12 font-bold"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs pointer-events-none">ج.م</div>
                  </div>
                </div>
              )}
            </div>

            {/* اختيار المعلمين المسؤول عنهم - للمشرفين فقط */}
            {formData.role === 'supervisor' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-purple-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">المعلمين المسؤول عنهم</h3>
                </div>
                <div className="space-y-3 max-h-48 overflow-y-auto p-3 bg-muted/20 rounded-lg border border-border/50">
                  {teachersList.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">لا يوجد معلمين متاحين</p>
                  ) : (
                    teachersList.map((teacher) => (
                      <div key={teacher.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                        <Checkbox
                          id={`edit-teacher-${teacher.id}`}
                          checked={formData.assignedTeachers.includes(teacher.id)}
                          onCheckedChange={() => toggleAssignedTeacher(teacher.id)}
                        />
                        <Label
                          htmlFor={`edit-teacher-${teacher.id}`}
                          className="flex-1 cursor-pointer font-medium"
                        >
                          {teacher.name}
                        </Label>
                        {teacher.teacherType && (
                          <Badge variant="outline" className="text-xs">
                            {getTeacherTypeLabel(teacher.teacherType)}
                          </Badge>
                        )}
                      </div>
                    ))
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  تم اختيار {formData.assignedTeachers.length} من {teachersList.length} معلم
                </p>
              </div>
            )}

            {/* اختيار الطلاب المسؤول عنهم - للمشرفين فقط */}
            {formData.role === 'supervisor' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-indigo-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">الطلاب المسؤول عنهم</h3>
                </div>
                {formData.assignedTeachers.length === 0 ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg border-2 border-dashed border-amber-300 dark:border-amber-700 text-center">
                    <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                      يرجى اختيار معلم أو أكثر أولاً لعرض الطلاب الخاصين بهم
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 max-h-48 overflow-y-auto p-3 bg-muted/20 rounded-lg border border-border/50">
                      {filteredStudentsList.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">لا يوجد طلاب للمعلمين المختارين</p>
                      ) : (
                        filteredStudentsList.map((student) => {
                          const teacher = teachers.find(t => t.id === student.teacherId);
                          return (
                            <div key={student.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                              <Checkbox
                                id={`edit-student-${student.id}`}
                                checked={formData.assignedStudents.includes(student.id)}
                                onCheckedChange={() => toggleAssignedStudent(student.id)}
                              />
                              <Label
                                htmlFor={`edit-student-${student.id}`}
                                className="flex-1 cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{student.name}</span>
                                  {formData.assignedTeachers.length > 1 && teacher && (
                                    <Badge variant="outline" className="text-xs bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                                      {teacher.name}
                                    </Badge>
                                  )}
                                </div>
                              </Label>
                              <Badge variant="outline" className="text-xs">
                                {student.systemType === 'quran' ? 'قرآن' : 'تربوي'}
                              </Badge>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      تم اختيار {formData.assignedStudents.length} من {filteredStudentsList.length} طالب
                    </p>
                  </>
                )}
              </div>
            )}

            {/* الصلاحيات - للمشرفين فقط */}
            {formData.role === 'supervisor' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-info rounded-full"></span>
                  <h3 className="font-bold text-lg">الصلاحيات</h3>
                </div>
                <div className="space-y-3">
                  {Object.entries(
                    AVAILABLE_PERMISSIONS.reduce((acc, perm) => {
                      if (!acc[perm.category]) acc[perm.category] = [];
                      acc[perm.category].push(perm);
                      return acc;
                    }, {} as Record<string, typeof AVAILABLE_PERMISSIONS>)
                  ).map(([category, perms]) => (
                    <div key={category} className="space-y-2">
                      <h4 className="text-sm font-bold text-muted-foreground">{category}</h4>
                      <div className="space-y-2 pr-4">
                        {perms.map((perm) => (
                          <div key={perm.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                            <Checkbox
                              id={`edit-perm-${perm.id}`}
                              checked={formData.permissions.includes(perm.id)}
                              onCheckedChange={() => togglePermission(perm.id)}
                            />
                            <Label
                              htmlFor={`edit-perm-${perm.id}`}
                              className="flex-1 cursor-pointer font-medium flex items-center gap-2"
                            >
                              <perm.icon className="h-4 w-4 text-muted-foreground" />
                              {perm.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  تم اختيار {formData.permissions.length} من {AVAILABLE_PERMISSIONS.length} صلاحية
                </p>
              </div>
            )}

            {/* نوع المعلم - للمعلمين فقط */}
            {formData.role === 'teacher' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-6 w-1 bg-purple-500 rounded-full"></span>
                  <h3 className="font-bold text-lg">نوع المعلم</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'quran'
                      ? 'bg-emerald-500/10 border-emerald-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'quran' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'quran' ? 'bg-emerald-500/20' : 'bg-muted/30'}`}>
                      <BookOpen className={`h-5 w-5 ${formData.teacherType === 'quran' ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'quran' ? 'text-emerald-500' : ''}`}>معلم قرآن</span>
                    </div>
                    {formData.teacherType === 'quran' && (
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'educational'
                      ? 'bg-blue-500/10 border-blue-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'educational' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'educational' ? 'bg-blue-500/20' : 'bg-muted/30'}`}>
                      <GraduationCap className={`h-5 w-5 ${formData.teacherType === 'educational' ? 'text-blue-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'educational' ? 'text-blue-500' : ''}`}>معلم تربوي</span>
                    </div>
                    {formData.teacherType === 'educational' && (
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-3 p-4 rounded-xl cursor-pointer transition-all border-2 ${formData.teacherType === 'both'
                      ? 'bg-purple-500/10 border-purple-500 shadow-lg'
                      : 'bg-background hover:bg-muted/50 border-border/50'
                      }`}
                    onClick={() => setFormData({ ...formData, teacherType: 'both' })}
                  >
                    <div className={`p-2 rounded-lg ${formData.teacherType === 'both' ? 'bg-purple-500/20' : 'bg-muted/30'}`}>
                      <Users className={`h-5 w-5 ${formData.teacherType === 'both' ? 'text-purple-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1">
                      <span className={`text-sm font-bold ${formData.teacherType === 'both' ? 'text-purple-500' : ''}`}>قرآن وتربوي</span>
                    </div>
                    {formData.teacherType === 'both' && (
                      <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 pt-4 border-t border-border/10 bg-muted/5 sm:bg-transparent sm:border-t sm:pt-4 sm:p-0 shrink-0">
            <DialogFooter className="gap-3 sm:gap-2 grid grid-cols-2 sm:flex">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="h-12 sm:h-11 px-6 font-bold w-full sm:w-auto">
                إلغاء
              </Button>
              <Button
                onClick={handleEditUser}
                disabled={!formData.name || !formData.email}
                className="h-12 sm:h-11 px-8 font-black text-lg bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all hover:scale-105 w-full sm:w-auto"
              >
                حفظ التغييرات
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog حذف مستخدم */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف المستخدم <span className="font-bold text-foreground">{selectedUser?.name}</span> نهائياً.
              هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
