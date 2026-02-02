import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Building2, Bell, Mail, Database, Shield, Palette, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    // إعدادات المؤسسة
    institutionName: '',
    institutionEmail: '',
    institutionPhone: '',
    institutionAddress: '',
    currency: 'EGP',
    timezone: 'Africa/Cairo',
    
    // إعدادات الإشعارات
    emailNotifications: false,
    smsNotifications: false,
    pushNotifications: false,
    notifyOnNewStudent: false,
    notifyOnPayment: false,
    notifyOnAbsence: false,
    
    // إعدادات النظام
    maintenanceMode: false,
    allowRegistration: true,
    requireEmailVerification: false,
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    
    // إعدادات النسخ الاحتياطي
    autoBackup: false,
    backupFrequency: 'daily',
    backupTime: '02:00',
  });
  const API_URL = 'https://refaq.online/backend/settings.php';

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch(API_URL);
        const json = await res.json();
        if (json?.success && json.data) {
          setSettings((prev) => ({ ...prev, ...json.data }));
        }
      } catch (e) {
        toast({ title: 'خطأ', description: 'تعذر تحميل الإعدادات', variant: 'destructive' });
      }
    };
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (section: string) => {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (json?.success) {
        toast({ title: 'تم الحفظ بنجاح', description: `تم حفظ إعدادات ${section}` });
      } else {
        toast({ title: 'فشل الحفظ', description: 'تحقق من الاتصال بالخادم', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'فشل الحفظ', description: 'حدث خطأ أثناء الحفظ', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <Settings className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">إعدادات النظام</h1>
              <p className="text-purple-100 mt-1">إدارة وتخصيص إعدادات المنصة</p>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-400/20 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-400/20 rounded-full -ml-24 -mb-24"></div>
      </div>

      <Tabs defaultValue="institution" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="institution" className="gap-2">
            <Building2 className="h-4 w-4" />
            <span className="hidden sm:inline">المؤسسة</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            <span className="hidden sm:inline">الإشعارات</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">النظام</span>
          </TabsTrigger>
          <TabsTrigger value="backup" className="gap-2">
            <Database className="h-4 w-4" />
            <span className="hidden sm:inline">النسخ الاحتياطي</span>
          </TabsTrigger>
        </TabsList>

        {/* إعدادات المؤسسة */}
        <TabsContent value="institution" className="space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                معلومات المؤسسة
              </CardTitle>
              <CardDescription>البيانات الأساسية للمؤسسة التعليمية</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="institutionName">اسم المؤسسة</Label>
                  <Input
                    id="institutionName"
                    value={settings.institutionName}
                    onChange={(e) => setSettings({ ...settings, institutionName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institutionEmail">البريد الإلكتروني</Label>
                  <Input
                    id="institutionEmail"
                    type="email"
                    value={settings.institutionEmail}
                    onChange={(e) => setSettings({ ...settings, institutionEmail: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institutionPhone">رقم الهاتف</Label>
                  <Input
                    id="institutionPhone"
                    value={settings.institutionPhone}
                    onChange={(e) => setSettings({ ...settings, institutionPhone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">العملة</Label>
                  <Select value={settings.currency} onValueChange={(value) => setSettings({ ...settings, currency: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EGP">جنيه مصري (ج.م)</SelectItem>
                      <SelectItem value="SAR">ريال سعودي (ر.س)</SelectItem>
                      <SelectItem value="AED">درهم إماراتي (د.إ)</SelectItem>
                      <SelectItem value="USD">دولار أمريكي ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="institutionAddress">العنوان</Label>
                <Textarea
                  id="institutionAddress"
                  value={settings.institutionAddress}
                  onChange={(e) => setSettings({ ...settings, institutionAddress: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">المنطقة الزمنية</Label>
                <Select value={settings.timezone} onValueChange={(value) => setSettings({ ...settings, timezone: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Africa/Cairo">القاهرة (GMT+2)</SelectItem>
                    <SelectItem value="Asia/Riyadh">الرياض (GMT+3)</SelectItem>
                    <SelectItem value="Asia/Dubai">دبي (GMT+4)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => handleSave('المؤسسة')} className="w-full">
                حفظ التغييرات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* إعدادات الإشعارات */}
        <TabsContent value="notifications" className="space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                إعدادات الإشعارات
              </CardTitle>
              <CardDescription>تخصيص طرق وأنواع الإشعارات</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">قنوات الإشعارات</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">إشعارات البريد الإلكتروني</p>
                        <p className="text-sm text-muted-foreground">إرسال الإشعارات عبر البريد</p>
                      </div>
                    </div>
                    <Switch
                      checked={settings.emailNotifications}
                      onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <Bell className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">إشعارات الدفع (Push)</p>
                        <p className="text-sm text-muted-foreground">إشعارات فورية على المتصفح</p>
                      </div>
                    </div>
                    <Switch
                      checked={settings.pushNotifications}
                      onCheckedChange={(checked) => setSettings({ ...settings, pushNotifications: checked })}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">أنواع الإشعارات</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium">طالب جديد</p>
                      <p className="text-sm text-muted-foreground">عند تسجيل طالب جديد</p>
                    </div>
                    <Switch
                      checked={settings.notifyOnNewStudent}
                      onCheckedChange={(checked) => setSettings({ ...settings, notifyOnNewStudent: checked })}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium">عمليات الدفع</p>
                      <p className="text-sm text-muted-foreground">عند إتمام عملية دفع</p>
                    </div>
                    <Switch
                      checked={settings.notifyOnPayment}
                      onCheckedChange={(checked) => setSettings({ ...settings, notifyOnPayment: checked })}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium">الغياب</p>
                      <p className="text-sm text-muted-foreground">عند تسجيل غياب طالب</p>
                    </div>
                    <Switch
                      checked={settings.notifyOnAbsence}
                      onCheckedChange={(checked) => setSettings({ ...settings, notifyOnAbsence: checked })}
                    />
                  </div>
                </div>
              </div>

              <Button onClick={() => handleSave('الإشعارات')} className="w-full">
                حفظ التغييرات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* إعدادات النظام */}
        <TabsContent value="system" className="space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                إعدادات الأمان والنظام
              </CardTitle>
              <CardDescription>التحكم في أمان وسلوك النظام</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium">وضع الصيانة</p>
                    <p className="text-sm text-muted-foreground">تعطيل الوصول للنظام مؤقتاً</p>
                  </div>
                  <Switch
                    checked={settings.maintenanceMode}
                    onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium">السماح بالتسجيل</p>
                    <p className="text-sm text-muted-foreground">السماح للمستخدمين الجدد بالتسجيل</p>
                  </div>
                  <Switch
                    checked={settings.allowRegistration}
                    onCheckedChange={(checked) => setSettings({ ...settings, allowRegistration: checked })}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium">التحقق من البريد الإلكتروني</p>
                    <p className="text-sm text-muted-foreground">طلب تأكيد البريد عند التسجيل</p>
                  </div>
                  <Switch
                    checked={settings.requireEmailVerification}
                    onCheckedChange={(checked) => setSettings({ ...settings, requireEmailVerification: checked })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sessionTimeout">مهلة الجلسة (دقيقة)</Label>
                  <Input
                    id="sessionTimeout"
                    type="number"
                    value={settings.sessionTimeout}
                    onChange={(e) => setSettings({ ...settings, sessionTimeout: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxLoginAttempts">محاولات تسجيل الدخول</Label>
                  <Input
                    id="maxLoginAttempts"
                    type="number"
                    value={settings.maxLoginAttempts}
                    onChange={(e) => setSettings({ ...settings, maxLoginAttempts: Number(e.target.value) })}
                  />
                </div>
              </div>

              <Button onClick={() => handleSave('النظام')} className="w-full">
                حفظ التغييرات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* إعدادات النسخ الاحتياطي */}
        <TabsContent value="backup" className="space-y-6">
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-b">
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-green-600 dark:text-green-400" />
                النسخ الاحتياطي
              </CardTitle>
              <CardDescription>إدارة النسخ الاحتياطي للبيانات</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">النسخ الاحتياطي التلقائي</p>
                  <p className="text-sm text-muted-foreground">إنشاء نسخة احتياطية تلقائياً</p>
                </div>
                <Switch
                  checked={settings.autoBackup}
                  onCheckedChange={(checked) => setSettings({ ...settings, autoBackup: checked })}
                />
              </div>

              {settings.autoBackup && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="backupFrequency">تكرار النسخ</Label>
                    <Select value={settings.backupFrequency} onValueChange={(value) => setSettings({ ...settings, backupFrequency: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">كل ساعة</SelectItem>
                        <SelectItem value="daily">يومياً</SelectItem>
                        <SelectItem value="weekly">أسبوعياً</SelectItem>
                        <SelectItem value="monthly">شهرياً</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="backupTime">وقت النسخ</Label>
                    <Input
                      id="backupTime"
                      type="time"
                      value={settings.backupTime}
                      onChange={(e) => setSettings({ ...settings, backupTime: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <Button variant="outline" className="w-full">
                  <Database className="h-4 w-4 ml-2" />
                  إنشاء نسخة احتياطية الآن
                </Button>
                <Button variant="outline" className="w-full">
                  استعادة من نسخة احتياطية
                </Button>
              </div>

              <Button onClick={() => handleSave('النسخ الاحتياطي')} className="w-full">
                حفظ التغييرات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
