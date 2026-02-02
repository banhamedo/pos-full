import { useEffect, useState } from 'react';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Search, Edit, CreditCard, Users, Trash2, Package, Clock, Play, Pause, Ban } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SubscriptionPackage {
  id: string;
  name: string;
  type: 'quran' | 'educational'; // قرآن فردي أو تربوي جماعي
  duration: 30 | 60; // شهري أو شهرين
  price: number;
  discount: number;
  sessionsCount: number; // عدد الحصص في الباقة
  sessionDuration: number; // مدة الحصة بالدقائق (60، 90، 120)
  studentsCount: number;
  status: 'active' | 'inactive'; // تفعيل / إيقاف
}

interface ActiveSubscription {
  id: string;
  studentName: string;
  packageName: string;
  packageType: 'quran' | 'educational';
  startDate: string;
  endDate: string;
  amount: number;
  status: 'active' | 'frozen' | 'inactive'; // نشط / مجمد / معطل
}

// سيتم تحميل الباقات من الباك اند
const initialPackages: SubscriptionPackage[] = [];

const initialActiveSubscriptions: ActiveSubscription[] = [
  { id: '1', studentName: 'يوسف أحمد', packageName: 'القرآن الفردي - شهري', packageType: 'quran', startDate: '15/01/2026', endDate: '15/02/2026', amount: 500, status: 'active' },
  { id: '2', studentName: 'مريم محمد', packageName: 'التربوي الجماعي - شهرين', packageType: 'educational', startDate: '01/12/2025', endDate: '01/02/2026', amount: 650, status: 'active' },
  { id: '3', studentName: 'أحمد علي', packageName: 'القرآن الفردي - شهرين', packageType: 'quran', startDate: '10/01/2026', endDate: '10/03/2026', amount: 900, status: 'frozen' },
];

export default function SubscriptionsPage() {
  const [packages, setPackages] = useState<SubscriptionPackage[]>(initialPackages);
  const [activeSubscriptions, setActiveSubscriptions] = useState<ActiveSubscription[]>(initialActiveSubscriptions);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | 'quran' | 'educational'>('all');
  const [isAddPackageDialogOpen, setIsAddPackageDialogOpen] = useState(false);
  const [isEditPackageDialogOpen, setIsEditPackageDialogOpen] = useState(false);
  const [isDeletePackageDialogOpen, setIsDeletePackageDialogOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<SubscriptionPackage | null>(null);
  const [isTogglePackageStatusOpen, setIsTogglePackageStatusOpen] = useState(false);
  const [isToggleSubscriptionStatusOpen, setIsToggleSubscriptionStatusOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<ActiveSubscription | null>(null);
  const [packageFormData, setPackageFormData] = useState({
    name: '',
    type: 'quran' as 'quran' | 'educational',
    duration: 30 as 30 | 60,
    price: 0,
    discount: 0,
    sessionsCount: 0,
    sessionDuration: 60, // مدة الحصة بالدقائق (افتراضي: ساعة)
  });
  const { toast } = useToast();
  const API_URL = 'https://refaq.online/backend/subscriptions.php';
  const SUBS_API = 'https://refaq.online/backend/student_subscriptions.php';
  const [loading, setLoading] = useState(false);

  const filteredSubscriptions = activeSubscriptions.filter(sub =>
    sub.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sub.packageName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPackages = packages.filter(pkg =>
    selectedTypeFilter === 'all' ? true : pkg.type === selectedTypeFilter
  );

  useEffect(() => {
    const fetchPackages = async () => {
      setLoading(true);
      try {
        const res = await fetch(API_URL);
        const data = await res.json();
        if (data?.success) {
          setPackages(Array.isArray(data.data) ? data.data : []);
        } else {
          toast({ title: 'تعذر تحميل الباقات', description: data?.message || 'حدث خطأ غير متوقع', variant: 'destructive' });
        }
      } catch (e) {
        toast({ title: 'خطأ في الاتصال', description: 'تأكد من تشغيل Apache ووجود ملف subscriptions.php', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    const fetchActiveSubs = async () => {
      try {
        const res = await fetch(SUBS_API);
        const data = await res.json();
        if (res.ok && data?.success) {
          setActiveSubscriptions(Array.isArray(data.data) ? data.data : []);
        }
      } catch (e) {
        console.warn('failed to load student subscriptions', e);
      }
    };
    fetchPackages();
    fetchActiveSubs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddPackage = async () => {
    try {
      const res = await fetch(`${API_URL}?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: packageFormData.name,
          type: packageFormData.type,
          duration: packageFormData.duration,
          price: packageFormData.price,
          discount: packageFormData.discount,
          sessionsCount: packageFormData.sessionsCount,
          sessionDuration: packageFormData.sessionDuration,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setPackages([data.data, ...packages]);
        setIsAddPackageDialogOpen(false);
        setPackageFormData({ name: '', type: 'quran', duration: 30, price: 0, discount: 0, sessionsCount: 0, sessionDuration: 60 });
        toast({ title: 'تم إضافة الباقة', description: `تم إضافة ${data.data?.name} بنجاح` });
      } else {
        toast({ title: 'لم يتم إضافة الباقة', description: data?.message || 'خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleEditPackage = async () => {
    if (!selectedPackage) return;
    try {
      const res = await fetch(`${API_URL}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Number(selectedPackage.id),
          name: packageFormData.name,
          type: packageFormData.type,
          duration: packageFormData.duration,
          price: packageFormData.price,
          discount: packageFormData.discount,
          sessionsCount: packageFormData.sessionsCount,
          sessionDuration: packageFormData.sessionDuration,
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setPackages(packages.map(pkg => (pkg.id === selectedPackage.id ? data.data : pkg)));
        setIsEditPackageDialogOpen(false);
        setSelectedPackage(null);
        setPackageFormData({ name: '', type: 'quran', duration: 30, price: 0, discount: 0, sessionsCount: 0, sessionDuration: 60 });
        toast({ title: 'تم تحديث الباقة', description: 'تم تحديث بيانات الباقة بنجاح' });
      } else {
        toast({ title: 'فشل التحديث', description: data?.message || 'خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleTogglePackageStatus = async () => {
    if (!selectedPackage) return;
    const targetStatus: 'active' | 'inactive' = selectedPackage.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`${API_URL}?action=toggle_status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(selectedPackage.id), status: targetStatus }),
      });
      const data = await res.json();
      if (data?.success) {
        setPackages(packages.map(pkg => (pkg.id === selectedPackage.id ? data.data : pkg)));
        toast({
          title: targetStatus === 'active' ? 'تم تفعيل الباقة' : 'تم إيقاف الباقة',
          description: `تم ${targetStatus === 'active' ? 'تفعيل' : 'إيقاف'} الباقة بنجاح`,
        });
      } else {
        toast({ title: 'فشل تغيير الحالة', description: data?.message || 'خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    } finally {
      setIsTogglePackageStatusOpen(false);
      setSelectedPackage(null);
    }
  };

  const handleToggleSubscriptionStatus = async (newStatus: 'active' | 'frozen' | 'inactive') => {
    if (!selectedSubscription) return;
    try {
      const res = await fetch(`${SUBS_API}?action=toggle_status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(selectedSubscription.id), status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        const updated = data.data as ActiveSubscription;
        setActiveSubscriptions(activeSubscriptions.map(sub => sub.id === updated.id ? updated : sub));
        const statusText = newStatus === 'active' ? 'تفعيل' : newStatus === 'frozen' ? 'تجميد' : 'إيقاف';
        toast({ title: `تم ${statusText} الاشتراك`, description: `تم ${statusText} اشتراك ${selectedSubscription.studentName}` });
      } else {
        toast({ title: 'فشل تغيير حالة الاشتراك', description: data?.message || 'خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    } finally {
      setIsToggleSubscriptionStatusOpen(false);
      setSelectedSubscription(null);
    }
  };

  const handleDeletePackage = async () => {
    if (!selectedPackage) return;
    try {
      const res = await fetch(`${API_URL}?action=delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(selectedPackage.id) }),
      });
      const data = await res.json();
      if (data?.success) {
        setPackages(packages.filter(pkg => pkg.id !== selectedPackage.id));
        toast({ title: 'تم حذف الباقة', description: 'تم حذف الباقة بنجاح', variant: 'destructive' });
      } else {
        toast({ title: 'فشل الحذف', description: data?.message || 'خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    } finally {
      setIsDeletePackageDialogOpen(false);
      setSelectedPackage(null);
    }
  };

  const openEditPackageDialog = (pkg: SubscriptionPackage) => {
    setSelectedPackage(pkg);
    setPackageFormData({
      name: pkg.name,
      type: pkg.type,
      duration: pkg.duration,
      price: pkg.price,
      discount: pkg.discount,
      sessionsCount: pkg.sessionsCount,
      sessionDuration: pkg.sessionDuration || 60,
    });
    setIsEditPackageDialogOpen(true);
  };

  const openTogglePackageStatusDialog = (pkg: SubscriptionPackage) => {
    setSelectedPackage(pkg);
    setIsTogglePackageStatusOpen(true);
  };

  const openToggleSubscriptionStatusDialog = (sub: ActiveSubscription) => {
    setSelectedSubscription(sub);
    setIsToggleSubscriptionStatusOpen(true);
  };

  const openDeletePackageDialog = (pkg: SubscriptionPackage) => {
    setSelectedPackage(pkg);
    setIsDeletePackageDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative animated-gradient p-10 rounded-3xl border-2 border-primary/20 shadow-glow overflow-hidden">
        <div className="absolute inset-0 light-effect opacity-30"></div>
        <div className="absolute top-0 left-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-60 h-60 bg-white/10 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div className="space-y-3">
            <h1 className="text-5xl font-black text-white mb-3 tracking-tight animate-slide-up drop-shadow-lg">
              إدارة الاشتراكات
            </h1>
            <p className="text-white/90 font-bold text-lg animate-fade-in drop-shadow">
              إدارة باقات الاشتراك والخصومات بكل سهولة
            </p>
          </div>
          <Button 
            onClick={() => setIsAddPackageDialogOpen(true)}
            className="gap-3 px-8 py-7 text-xl font-black shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110 animate-scale-in bg-white text-primary hover:bg-white/90"
          >
            <Plus className="h-6 w-6" />
            إضافة باقة
          </Button>
        </div>
      </div>

      {/* فلاتر نوع الباقة */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant={selectedTypeFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          className="font-bold"
          onClick={() => setSelectedTypeFilter('all')}
        >
          جميع الباقات
        </Button>
        <Button
          variant={selectedTypeFilter === 'quran' ? 'default' : 'outline'}
          size="sm"
          className="font-bold"
          onClick={() => setSelectedTypeFilter('quran')}
        >
          📖 باقات القرآن الفردي
        </Button>
        <Button
          variant={selectedTypeFilter === 'educational' ? 'default' : 'outline'}
          size="sm"
          className="font-bold"
          onClick={() => setSelectedTypeFilter('educational')}
        >
          👥 باقات التربوي الجماعي
        </Button>
      </div>

      {/* باقات الاشتراك */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredPackages.map((pkg, index) => (
          <Card
            key={pkg.id}
            className={`group relative overflow-hidden border-2 transition-all duration-500 hover-lift ${
              pkg.status === 'inactive' 
                ? 'opacity-50 border-border/30' 
                : 'border-border/50 hover:border-primary/50 shadow-glow'
            }`}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            {/* شريط علوي متحرك */}
            <div className={`absolute top-0 left-0 right-0 h-1.5 ${
              pkg.type === 'quran' 
                ? 'bg-gradient-to-r from-primary via-primary/70 to-primary' 
                : 'bg-gradient-to-r from-success via-success/70 to-success'
            } animate-pulse-slow`}></div>

            {/* تأثير الضوء - منع اعتراض النقرات */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
              <div className={`absolute top-0 right-0 w-32 h-32 ${
                pkg.type === 'quran' ? 'bg-primary/10' : 'bg-success/10'
              } rounded-full blur-3xl`}></div>
            </div>

            {/* Badge النوع */}
            <div className="absolute top-5 left-5 z-10 animate-scale-in">
              <Badge className={`font-black text-base px-4 py-2 shadow-xl backdrop-blur-sm ${
                pkg.type === 'quran'
                  ? 'bg-primary/20 text-primary border-2 border-primary/40'
                  : 'bg-success/20 text-success border-2 border-success/40'
              }`}>
                {pkg.type === 'quran' ? '📖 قرآن فردي' : '👥 تربوي جماعي'}
              </Badge>
            </div>

            {/* Badge الحالة */}
            {pkg.status === 'inactive' && (
              <div className="absolute top-5 right-5 z-10 animate-scale-in">
                <Badge variant="destructive" className="font-black text-base px-4 py-2 shadow-xl backdrop-blur-sm border-2 border-destructive/40">
                  ⏸️ معطلة
                </Badge>
              </div>
            )}

            {/* Badge الخصم */}
            {pkg.discount > 0 && (
              <div className="absolute top-16 left-5 z-10 animate-scale-in" style={{ animationDelay: '0.1s' }}>
                <Badge className="bg-warning/20 text-warning border-2 border-warning/40 font-black text-base px-4 py-2 shadow-xl backdrop-blur-sm animate-pulse-slow">
                  🎉 خصم {pkg.discount}%
                </Badge>
              </div>
            )}

            <CardHeader className="pb-4 pt-20">
              <div className="flex items-center gap-4">
                <div className={`p-4 rounded-2xl shadow-2xl group-hover:scale-110 transition-transform duration-300 ${
                  pkg.type === 'quran'
                    ? 'bg-gradient-to-br from-primary/30 to-primary/10 shadow-glow'
                    : 'bg-gradient-to-br from-success/30 to-success/10 shadow-glow-success'
                }`}>
                  <Package className={`h-8 w-8 ${pkg.type === 'quran' ? 'text-primary' : 'text-success'}`} />
                </div>
                <CardTitle className="text-xl font-black leading-tight">{pkg.name}</CardTitle>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* السعر */}
              <div className={`text-center p-6 rounded-2xl relative overflow-hidden group-hover:scale-105 transition-transform duration-300 ${
                pkg.type === 'quran' 
                  ? 'bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary/20'
                  : 'bg-gradient-to-br from-success/20 to-success/5 border-2 border-success/20'
              }`}>
                <div className="absolute inset-0 bg-gradient-to-t from-transparent to-white/5 pointer-events-none"></div>
                <p className={`text-5xl font-black mb-2 relative z-10 ${pkg.type === 'quran' ? 'text-primary' : 'text-success'}`}>
                  {pkg.price.toLocaleString('ar-EG')}
                </p>
                <p className="text-muted-foreground font-bold text-lg relative z-10">جنيه مصري</p>
              </div>
              
              {/* المدة */}
              <div className="flex items-center justify-between p-4 rounded-xl glass-effect border border-border/50 group-hover:border-primary/30 transition-colors">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <span className="text-base font-bold text-foreground">المدة:</span>
                </div>
                <Badge variant="outline" className="font-black text-base px-4 py-1.5">
                  {pkg.duration === 30 ? '📅 شهر واحد' : '📅 شهرين'}
                </Badge>
              </div>
              
              {/* عدد الحصص */}
              <div className="flex items-center justify-between p-4 rounded-xl glass-effect border border-border/50 group-hover:border-success/30 transition-colors">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-success" />
                  <span className="text-base font-bold text-foreground">عدد الحصص:</span>
                </div>
                <span className="text-base font-black">{pkg.sessionsCount} حصة</span>
              </div>

              {/* مدة الحصة */}
              <div className="flex items-center justify-between p-4 rounded-xl glass-effect border border-border/50 group-hover:border-primary/30 transition-colors">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <span className="text-base font-bold text-foreground">مدة الحصة:</span>
                </div>
                <span className="text-base font-black">
                  {pkg.sessionDuration === 60 ? 'ساعة' : pkg.sessionDuration === 90 ? 'ساعة ونصف' : 'ساعتان'}
                </span>
              </div>

              {/* المشتركين */}
              <div className="flex items-center justify-between p-4 rounded-xl glass-effect border border-border/50 group-hover:border-success/30 transition-colors">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-success" />
                  <span className="text-base font-bold text-foreground">المشتركين:</span>
                </div>
                <span className="text-base font-black">{pkg.studentsCount} طالب</span>
              </div>

              {/* الأزرار */}
              <div className="space-y-3 pt-3">
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all duration-300 hover:scale-105"
                    onClick={() => openEditPackageDialog(pkg)}
                  >
                    <Edit className="h-4 w-4 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive transition-all duration-300 hover:scale-105"
                    onClick={() => openDeletePackageDialog(pkg)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Button
                  variant={pkg.status === 'active' ? 'outline' : 'default'}
                  size="sm"
                  className={`w-full font-bold transition-all duration-300 hover:scale-105 ${
                    pkg.status === 'active'
                      ? 'hover:bg-warning/10 hover:text-warning hover:border-warning'
                      : 'bg-gradient-to-r from-success to-success/80 hover:from-success/90 hover:to-success/70 shadow-glow-success'
                  }`}
                  onClick={() => openTogglePackageStatusDialog(pkg)}
                >
                  {pkg.status === 'active' ? '⏸️ إيقاف الباقة' : '▶️ تفعيل الباقة'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* الاشتراكات النشطة */}
      <Card className="shadow-glow border-2 border-border/50 hover:border-primary/30 transition-all duration-500 animate-fade-in">
        <CardHeader className="glass-effect border-b-2 border-border/50">
          <div className="flex items-center justify-between">
            <CardTitle className="text-3xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                <CreditCard className="h-7 w-7 text-primary" />
              </div>
              الاشتراكات النشطة
              <Badge className="bg-primary/10 text-primary border-primary/30 font-black text-lg px-4 py-1">
                {filteredSubscriptions.length}
              </Badge>
            </CardTitle>
            <div className="relative max-w-md">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
              <Input
                placeholder="بحث..."
                className="pr-14 h-14 text-lg font-bold border-2 focus:border-primary/50 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {filteredSubscriptions.map((sub, index) => (
              <div
                key={sub.id}
                className="group flex items-center justify-between p-6 rounded-2xl glass-effect border-2 border-border/50 hover:border-primary/30 transition-all duration-300 hover-lift animate-scale-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className="flex items-center gap-5 flex-1">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg group-hover:scale-110 transition-transform duration-300">
                    <Users className="h-7 w-7 text-primary" />
                  </div>
                  <div>
                    <p className="font-black text-foreground text-xl mb-1">{sub.studentName}</p>
                    <p className="text-base text-muted-foreground font-bold">{sub.packageName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">تاريخ البدء</p>
                    <p className="text-base font-black">{sub.startDate}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">تاريخ الانتهاء</p>
                    <p className="text-base font-black">{sub.endDate}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground font-bold mb-1">المبلغ</p>
                    <p className="text-lg font-black text-primary">{sub.amount.toLocaleString('ar-EG')} ج.م</p>
                  </div>
                  <Badge className={`font-black text-base px-5 py-2 ${
                    sub.status === 'active' 
                      ? 'bg-success/20 text-success border-2 border-success/40' 
                      : sub.status === 'frozen'
                      ? 'bg-warning/20 text-warning border-2 border-warning/40'
                      : 'bg-destructive/20 text-destructive border-2 border-destructive/40'
                  }`}>
                    {sub.status === 'active' ? '✓ نشط' : sub.status === 'frozen' ? '❄️ مجمد' : '✕ معطل'}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    className="font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all duration-300 hover:scale-110 px-6 py-5"
                    onClick={() => openToggleSubscriptionStatusDialog(sub)}
                  >
                    تغيير الحالة
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Dialog إضافة باقة */}
      <Dialog open={isAddPackageDialogOpen} onOpenChange={setIsAddPackageDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">إضافة باقة جديدة</DialogTitle>
            <DialogDescription>
              أدخل بيانات الباقة الجديدة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="space-y-2">
              <Label htmlFor="name" className="font-bold">اسم الباقة</Label>
              <Input
                id="name"
                placeholder="مثال: الباقة الشهرية"
                value={packageFormData.name}
                onChange={(e) => setPackageFormData({ ...packageFormData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type" className="font-bold">نوع الباقة</Label>
              <Select
                value={packageFormData.type}
                onValueChange={(value: 'quran' | 'educational') => setPackageFormData({ ...packageFormData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر نوع الباقة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quran">📖 قرآن فردي</SelectItem>
                  <SelectItem value="educational">👥 تربوي جماعي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration" className="font-bold">المدة</Label>
              <Select
                value={String(packageFormData.duration)}
                onValueChange={(value) => setPackageFormData({ ...packageFormData, duration: Number(value) as 30 | 60 })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر المدة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">شهر واحد (30 يوم)</SelectItem>
                  <SelectItem value="60">شهرين (60 يوم)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sessionsCount" className="font-bold">عدد الحصص في الباقة</Label>
              <Input
                id="sessionsCount"
                type="number"
                placeholder="8"
                value={packageFormData.sessionsCount}
                onChange={(e) => setPackageFormData({ ...packageFormData, sessionsCount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sessionDuration" className="font-bold">مدة الحصة</Label>
              <Select
                value={String(packageFormData.sessionDuration)}
                onValueChange={(value) => setPackageFormData({ ...packageFormData, sessionDuration: Number(value) })}
              >
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="اختر مدة الحصة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="60">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعة واحدة</span>
                      <span className="text-muted-foreground text-sm">(60 دقيقة)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="90">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعة ونصف</span>
                      <span className="text-muted-foreground text-sm">(90 دقيقة)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="120">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعتان</span>
                      <span className="text-muted-foreground text-sm">(120 دقيقة)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="price" className="font-bold">السعر (جنيه)</Label>
              <Input
                id="price"
                type="number"
                placeholder="500"
                value={packageFormData.price}
                onChange={(e) => setPackageFormData({ ...packageFormData, price: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="discount" className="font-bold">الخصم (%)</Label>
              <Input
                id="discount"
                type="number"
                placeholder="0"
                value={packageFormData.discount}
                onChange={(e) => setPackageFormData({ ...packageFormData, discount: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddPackageDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleAddPackage} disabled={!packageFormData.name || !packageFormData.price}>
              إضافة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog تعديل باقة */}
      <Dialog open={isEditPackageDialogOpen} onOpenChange={setIsEditPackageDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">تعديل الباقة</DialogTitle>
            <DialogDescription>
              تعديل بيانات الباقة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="font-bold">اسم الباقة</Label>
              <Input
                id="edit-name"
                value={packageFormData.name}
                onChange={(e) => setPackageFormData({ ...packageFormData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-type" className="font-bold">نوع الباقة</Label>
              <Select
                value={packageFormData.type}
                onValueChange={(value: 'quran' | 'educational') => setPackageFormData({ ...packageFormData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر نوع الباقة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quran">📖 قرآن فردي</SelectItem>
                  <SelectItem value="educational">👥 تربوي جماعي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-duration" className="font-bold">المدة</Label>
              <Select
                value={String(packageFormData.duration)}
                onValueChange={(value) => setPackageFormData({ ...packageFormData, duration: Number(value) as 30 | 60 })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر المدة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">شهر واحد (30 يوم)</SelectItem>
                  <SelectItem value="60">شهرين (60 يوم)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sessionsCount" className="font-bold">عدد الحصص في الباقة</Label>
              <Input
                id="edit-sessionsCount"
                type="number"
                value={packageFormData.sessionsCount}
                onChange={(e) => setPackageFormData({ ...packageFormData, sessionsCount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sessionDuration" className="font-bold">مدة الحصة</Label>
              <Select
                value={String(packageFormData.sessionDuration)}
                onValueChange={(value) => setPackageFormData({ ...packageFormData, sessionDuration: Number(value) })}
              >
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="اختر مدة الحصة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="60">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعة واحدة</span>
                      <span className="text-muted-foreground text-sm">(60 دقيقة)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="90">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعة ونصف</span>
                      <span className="text-muted-foreground text-sm">(90 دقيقة)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="120">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span className="font-bold">ساعتان</span>
                      <span className="text-muted-foreground text-sm">(120 دقيقة)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-price" className="font-bold">السعر (جنيه)</Label>
              <Input
                id="edit-price"
                type="number"
                value={packageFormData.price}
                onChange={(e) => setPackageFormData({ ...packageFormData, price: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-discount" className="font-bold">الخصم (%)</Label>
              <Input
                id="edit-discount"
                type="number"
                value={packageFormData.discount}
                onChange={(e) => setPackageFormData({ ...packageFormData, discount: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditPackageDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleEditPackage} disabled={!packageFormData.name || !packageFormData.price}>
              حفظ التغييرات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog حذف باقة */}
      <AlertDialog open={isDeletePackageDialogOpen} onOpenChange={setIsDeletePackageDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              سيتم حذف الباقة <span className="font-bold text-foreground">{selectedPackage?.name}</span> نهائياً.
              هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePackage} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog تغيير حالة الباقة */}
      <AlertDialog open={isTogglePackageStatusOpen} onOpenChange={setIsTogglePackageStatusOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">
              {selectedPackage?.status === 'active' ? 'إيقاف الباقة' : 'تفعيل الباقة'}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {selectedPackage?.status === 'active' 
                ? `سيتم إيقاف الباقة "${selectedPackage?.name}" ولن تكون متاحة للاشتراك الجديد.`
                : `سيتم تفعيل الباقة "${selectedPackage?.name}" وستكون متاحة للاشتراك.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleTogglePackageStatus}
              className={selectedPackage?.status === 'active' ? 'bg-warning hover:bg-warning/90' : 'bg-success hover:bg-success/90'}
            >
              {selectedPackage?.status === 'active' ? 'إيقاف' : 'تفعيل'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog تغيير حالة الاشتراك */}
      <AlertDialog open={isToggleSubscriptionStatusOpen} onOpenChange={setIsToggleSubscriptionStatusOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black">تغيير حالة الاشتراك</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              اختر الحالة الجديدة لاشتراك <span className="font-bold text-foreground">{selectedSubscription?.studentName}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 py-4">
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-success/10 hover:border-success hover:text-success transition-all"
              onClick={() => handleToggleSubscriptionStatus('active')}
            >
              <div className="p-2 rounded-lg bg-success/10">
                <Play className="h-5 w-5 text-success" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">تفعيل الاشتراك</p>
                <p className="text-sm text-muted-foreground">الاشتراك سيكون نشطاً ومتاحاً</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-warning/10 hover:border-warning hover:text-warning transition-all"
              onClick={() => handleToggleSubscriptionStatus('frozen')}
            >
              <div className="p-2 rounded-lg bg-warning/10">
                <Pause className="h-5 w-5 text-warning" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">تجميد الاشتراك</p>
                <p className="text-sm text-muted-foreground">الاشتراك سيكون مجمداً مؤقتاً</p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4 hover:bg-destructive/10 hover:border-destructive hover:text-destructive transition-all"
              onClick={() => handleToggleSubscriptionStatus('inactive')}
            >
              <div className="p-2 rounded-lg bg-destructive/10">
                <Ban className="h-5 w-5 text-destructive" />
              </div>
              <div className="text-right">
                <p className="font-black text-base">إيقاف الاشتراك</p>
                <p className="text-sm text-muted-foreground">الاشتراك سيكون معطلاً</p>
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
