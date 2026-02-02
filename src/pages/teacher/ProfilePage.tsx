import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { User, Mail, Phone, BookOpen, Clock, Save, Award, TrendingUp, Calendar, Wallet, Star, Edit2, Camera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import AvailableSlots from '@/components/teacher/AvailableSlots';

type TeacherProfile = {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  hourlyRate: number;
  totalHours: number;
  walletBalance: number;
  rating: number;
  studentsCount: number;
  completedSessions: number;
  bio: string;
  availability: string;
  achievements: string[];
};

export default function ProfilePage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const API_URL = 'https://refaq.online/backend/teacher_profile.php';
  
  // بيانات المعلم (يتم تحميلها من الباك-إند)
  const [teacher, setTeacher] = useState<TeacherProfile>({
    name: '',
    email: '',
    phone: '',
    specialization: '',
    hourlyRate: 0,
    totalHours: 0,
    walletBalance: 0,
    rating: 0,
    studentsCount: 0,
    completedSessions: 0,
    bio: '',
    availability: '',
    achievements: [],
  });

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.id) return;
      try {
        const res = await fetch(`${API_URL}?id=${user.id}`);
        const json = await res.json();
        if (json?.success && json?.data) {
          const d = json.data as Partial<TeacherProfile> & { rating?: number | null };
          setTeacher({
            name: d.name || '',
            email: d.email || '',
            phone: d.phone || '',
            specialization: d.specialization || '',
            hourlyRate: Number(d.hourlyRate || 0),
            totalHours: Number(d.totalHours || 0),
            walletBalance: Number(d.walletBalance || 0),
            rating: d.rating != null ? Number(d.rating) : 0,
            studentsCount: Number(d.studentsCount || 0),
            completedSessions: Number(d.completedSessions || 0),
            bio: d.bio || '',
            availability: d.availability || '',
            achievements: Array.isArray(d.achievements) ? d.achievements : [],
          });
        }
      } catch (e) {
        // ignore
      }
    };
    loadProfile();
  }, [user?.id]);

  const handleSave = async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`${API_URL}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Number(user.id),
          name: teacher.name,
          email: teacher.email,
          phone: teacher.phone,
          hourlyRate: teacher.hourlyRate,
          bio: teacher.bio,
          availability: teacher.availability,
          achievements: teacher.achievements,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const d = json.data as TeacherProfile;
        setTeacher(d);
        setIsEditing(false);
        toast({ title: 'تم حفظ التغييرات', description: 'تم تحديث بياناتك الشخصية بنجاح' });
      } else {
        toast({ title: 'فشل الحفظ', description: json?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان والبانر */}
      <div className="relative bg-gradient-to-br from-blue-500/20 via-indigo-500/15 to-purple-500/10 p-10 rounded-3xl border-2 border-blue-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-blue-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-400/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 flex items-start justify-between flex-wrap gap-6">
          <div className="flex items-start gap-6">
            {/* صورة المعلم */}
            <div className="relative group">
              <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-2xl flex items-center justify-center text-white text-5xl font-black border-4 border-white dark:border-gray-800">
                {teacher.name.charAt(0)}
              </div>
              <button className="absolute bottom-2 right-2 p-2 rounded-xl bg-white dark:bg-gray-800 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-black text-foreground">{teacher.name}</h1>
                <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 font-bold text-base px-4 py-1.5">
                  <Star className="h-4 w-4 ml-1 fill-white" />
                  {teacher.rating}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0 font-bold text-lg px-5 py-2">
                  <BookOpen className="h-5 w-5 ml-2" />
                  {teacher.specialization}
                </Badge>
                <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 font-bold px-4 py-2">
                  معلم نشط
                </Badge>
              </div>
              <p className="text-muted-foreground font-medium max-w-2xl">
                {teacher.bio}
              </p>
              
              {/* الإنجازات */}
              <div className="flex items-center gap-2 flex-wrap">
                {teacher.achievements.map((achievement, index) => (
                  <Badge key={index} variant="outline" className="font-bold border-2 border-amber-400/50 text-amber-600 dark:text-amber-400">
                    <Award className="h-3 w-3 ml-1" />
                    {achievement}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <Button 
            onClick={() => setIsEditing(!isEditing)}
            variant={isEditing ? "default" : "outline"}
            className="gap-2 px-6 py-6 text-base font-bold shadow-lg hover:shadow-xl transition-all"
          >
            <Edit2 className="h-5 w-5" />
            {isEditing ? 'إلغاء التعديل' : 'تعديل الملف'}
          </Button>
        </div>
      </div>

      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-2 border-border/50 hover:border-blue-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">إجمالي الساعات</p>
                <p className="text-3xl font-black text-foreground">{teacher.totalHours}</p>
                <p className="text-xs text-muted-foreground mt-1">ساعة تدريس</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Clock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-emerald-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">رصيد المحفظة</p>
                <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{teacher.walletBalance.toLocaleString('ar-EG')}</p>
                <p className="text-xs text-muted-foreground mt-1">جنيه مصري</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10">
                <Wallet className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-purple-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">عدد الطلاب</p>
                <p className="text-3xl font-black text-foreground">{teacher.studentsCount}</p>
                <p className="text-xs text-muted-foreground mt-1">طالب نشط</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/10">
                <User className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-border/50 hover:border-amber-400/50 transition-all hover:shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-bold mb-1">الحصص المكتملة</p>
                <p className="text-3xl font-black text-foreground">{teacher.completedSessions}</p>
                <p className="text-xs text-muted-foreground mt-1">حصة ناجحة</p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10">
                <TrendingUp className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* البيانات الأساسية */}
        <Card className="lg:col-span-2 border-2 border-border/50 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-blue-500/10 to-indigo-500/5 border-b-2 border-border/50">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              البيانات الشخصية
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-base font-bold flex items-center gap-2">
                  <User className="h-4 w-4" />
                  الاسم الكامل
                </Label>
                <Input 
                  defaultValue={teacher.name} 
                  disabled={!isEditing}
                  className="h-12 text-base font-semibold"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-base font-bold flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  البريد الإلكتروني
                </Label>
                <Input 
                  defaultValue={teacher.email} 
                  type="email"
                  disabled={!isEditing}
                  className="h-12 text-base font-semibold"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-base font-bold flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  رقم الهاتف
                </Label>
                <Input 
                  defaultValue={teacher.phone} 
                  dir="ltr" 
                  disabled={!isEditing}
                  className="h-12 text-base font-semibold text-right"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-base font-bold flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  التخصص
                </Label>
                <Input 
                  defaultValue={teacher.specialization} 
                  readOnly 
                  className="h-12 text-base font-semibold bg-muted/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-bold">نبذة شخصية</Label>
              <Textarea 
                defaultValue={teacher.bio} 
                rows={4}
                disabled={!isEditing}
                className="text-base resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-base font-bold flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                أوقات التوفر
              </Label>
              <Textarea 
                defaultValue={teacher.availability} 
                rows={3}
                disabled={!isEditing}
                className="text-base resize-none"
              />
            </div>

            {isEditing && (
              <div className="flex items-center gap-3 pt-4">
                <Button 
                  onClick={handleSave}
                  className="gap-2 px-8 py-6 text-lg font-bold shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                >
                  <Save className="h-5 w-5" />
                  حفظ التغييرات
                </Button>
                <Button 
                  onClick={() => setIsEditing(false)}
                  variant="outline"
                  className="px-8 py-6 text-lg font-bold"
                >
                  إلغاء
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* المعلومات المالية والإضافية */}
        <div className="space-y-6">
          <Card className="border-2 border-border/50 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-b-2 border-border/50">
              <CardTitle className="text-xl font-black flex items-center gap-2">
                <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                المعلومات المالية
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border-2 border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-muted-foreground">سعر الساعة</span>
                  <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {teacher.hourlyRate} <span className="text-lg">ج.م</span>
                </p>
              </div>
              
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-muted-foreground">الدخل المتوقع</span>
                  <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="text-3xl font-black text-blue-600 dark:text-blue-400">
                  {(teacher.hourlyRate * teacher.totalHours).toLocaleString('ar-EG')} <span className="text-lg">ج.م</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-border/50 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-amber-500/10 to-orange-500/5 border-b-2 border-border/50">
              <CardTitle className="text-xl font-black flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                التقييم والإنجازات
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border-2 border-amber-200 dark:border-amber-800">
                <div className="flex items-center justify-center gap-2 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star} 
                      className={`h-6 w-6 ${star <= Math.floor(teacher.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                    />
                  ))}
                </div>
                <p className="text-4xl font-black text-amber-600 dark:text-amber-400 mb-1">
                  {teacher.rating}
                </p>
                <p className="text-sm text-muted-foreground font-bold">من 5.0</p>
              </div>

              <div className="space-y-2">
                {teacher.achievements.map((achievement, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                    <Award className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    <span className="font-bold">{achievement}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* المواعيد المتاحة */}
      {user?.id && (
        <AvailableSlots teacherId={user.id} />
      )}
    </div>
  );
}
