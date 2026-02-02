import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// We'll fetch real students/teachers from backend
import { Send, MessageSquare, Phone, Mail, Bell, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// API endpoint for storing/retrieving sent notifications
const API_URL = 'https://refaq.online/backend/notifications.php';
const STUDENTS_API = 'https://refaq.online/backend/students.php';
const TEACHERS_API = 'https://refaq.online/backend/teachers.php';

type NotificationItem = {
  id: string;
  recipient: string;
  type: 'internal' | 'whatsapp' | 'email';
  message: string;
  date: string;
  status?: 'pending' | 'sent' | 'failed';
  attempts?: number;
  lastError?: string | null;
};

const sentNotifications: NotificationItem[] = [
  { id: '1', recipient: 'ولي أمر يوسف أحمد', type: 'whatsapp', message: 'تذكير بموعد الاشتراك', date: '2026-01-27T10:00:00', status: 'sent', attempts: 1 },
  { id: '2', recipient: 'محمود علي', type: 'internal', message: 'يرجى تقديم تقرير حصة أمس', date: '2026-01-26T09:00:00', status: 'sent', attempts: 1 },
  { id: '3', recipient: 'ولي أمر عمر خالد', type: 'whatsapp', message: 'تنبيه بشأن المتأخرات المالية', date: '2026-01-25T14:30:00', status: 'sent', attempts: 1 },
];

export default function NotificationsPage() {
  const { toast } = useToast();
  const [recipientType, setRecipientType] = useState('');
  const [recipient, setRecipient] = useState('');
  const [sendMethod, setSendMethod] = useState('');
  const [message, setMessage] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(sentNotifications);
  const [filterMethod, setFilterMethod] = useState<string>('all');
  const [filterRecipientType, setFilterRecipientType] = useState<string>('all');
  const [studentsList, setStudentsList] = useState<{id: string; name: string;}[]>([]);
  const [teachersList, setTeachersList] = useState<{id: string; name: string;}[]>([]);

  // Load previously sent notifications from backend
  const loadNotifications = async () => {
    try {
      const params = new URLSearchParams();
      if (filterMethod && filterMethod !== 'all') params.append('method', filterMethod);
      if (filterRecipientType && filterRecipientType !== 'all') params.append('recipient_type', filterRecipientType);
      const qs = params.toString();
      const res = await fetch(`${API_URL}${qs ? `?${qs}` : ''}`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setNotifications(json.data);
      }
    } catch (e) {
      // keep local state if loading fails
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [filterMethod, filterRecipientType]);

  // Load students/teachers when recipient type changes
  useEffect(() => {
    const load = async () => {
      try {
        if (recipientType === 'student') {
          const res = await fetch(STUDENTS_API);
          const json = await res.json();
          if (json?.success && Array.isArray(json.data)) {
            setStudentsList(json.data.map((s: any) => ({ id: String(s.id), name: s.name })));
          } else {
            setStudentsList([]);
          }
        } else if (recipientType === 'teacher') {
          const res = await fetch(TEACHERS_API);
          const json = await res.json();
          if (json?.success && Array.isArray(json.data)) {
            setTeachersList(json.data.map((t: any) => ({ id: String(t.id), name: t.name })));
          } else {
            setTeachersList([]);
          }
        }
      } catch (e) {
        if (recipientType === 'student') setStudentsList([]);
        if (recipientType === 'teacher') setTeachersList([]);
      }
    };
    // reset selected recipient when type changes
    setRecipient('');
    if (recipientType) load();
  }, [recipientType]);

  const handleSendNotification = () => {
    if (!recipientType || !recipient || !sendMethod || !message) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول",
        variant: "destructive",
      });
      return;
    }
    setShowConfirmDialog(true);
  };

  const confirmSend = async () => {
    const recipientName = recipientType === 'student'
      ? studentsList.find(s => s.id === recipient)?.name
      : teachersList.find(t => t.id === recipient)?.name;

    const finalRecipient = recipientType === 'student' ? `ولي أمر ${recipientName}` : (recipientName || '');
    const backendRecipientType = recipientType === 'student' ? 'parent' : 'teacher';

    try {
      const res = await fetch(`${API_URL}?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: finalRecipient,
          recipientType: backendRecipientType,
          type: sendMethod,
          message: message,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        setNotifications([json.data, ...notifications]);
        toast({
          title: 'تم الإرسال بنجاح',
          description: `تم إرسال الإشعار إلى ${finalRecipient}`,
        });
        // Reset form
        setRecipientType('');
        setRecipient('');
        setSendMethod('');
        setMessage('');
        setShowConfirmDialog(false);
      } else {
        toast({ title: 'تعذر الإرسال', description: json?.message || 'حدث خطأ غير متوقع', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'whatsapp':
        return (
          <Badge className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0">
            <Phone className="h-3 w-3 mr-1" />
            واتساب
          </Badge>
        );
      case 'email':
        return (
          <Badge className="bg-gradient-to-r from-pink-500 to-pink-600 text-white border-0">
            <Mail className="h-3 w-3 mr-1" />
            بريد
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white border-0">
            <Bell className="h-3 w-3 mr-1" />
            داخلي
          </Badge>
        );
    }
  };

  const stats = [
    {
      title: 'إجمالي الإشعارات',
      value: notifications.length,
      icon: MessageSquare,
      gradient: 'from-purple-500 to-purple-600',
    },
    {
      title: 'إشعارات اليوم',
      value: notifications.filter(n => 
        new Date(n.date).toDateString() === new Date().toDateString()
      ).length,
      icon: Clock,
      gradient: 'from-pink-500 to-pink-600',
    },
    {
      title: 'عبر واتساب',
      value: notifications.filter(n => n.type === 'whatsapp').length,
      icon: Phone,
      gradient: 'from-indigo-500 to-indigo-600',
    },
    {
      title: 'معدل الإرسال',
      value: '95%',
      icon: TrendingUp,
      gradient: 'from-violet-500 to-violet-600',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with gradient */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-purple-600/30 rounded-xl backdrop-blur-sm">
              <Bell className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">الإشعارات والتذكيرات</h1>
              <p className="text-purple-100 mt-1">إرسال تذكيرات وإشعارات للمعلمين وأولياء الأمور</p>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-400/20 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-400/20 rounded-full -ml-24 -mb-24"></div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="border border-purple-500/20 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-slate-800/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-300 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-white">
                    {stat.value}
                  </p>
                </div>
                <div className={`p-4 rounded-2xl bg-gradient-to-br ${stat.gradient} shadow-lg`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* نموذج إرسال إشعار */}
        <Card className="border border-purple-500/20 shadow-xl bg-slate-800/50 backdrop-blur-sm">
          <CardHeader className="bg-slate-700/50 border-b border-purple-500/20">
            <CardTitle className="flex items-center gap-2 text-xl text-white">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg">
                <Send className="h-5 w-5 text-white" />
              </div>
              إرسال إشعار جديد
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label className="text-base font-semibold text-purple-200">نوع المستلم</Label>
              <Select value={recipientType} onValueChange={setRecipientType}>
                <SelectTrigger className="h-11 border-2 border-purple-500/30 bg-slate-700/50 text-white hover:border-purple-400 transition-colors">
                  <SelectValue placeholder="اختر نوع المستلم" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">ولي أمر طالب</SelectItem>
                  <SelectItem value="teacher">معلم</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-semibold text-purple-200">المستلم</Label>
              <Select value={recipient} onValueChange={setRecipient} disabled={!recipientType}>
                <SelectTrigger className="h-11 border-2 border-purple-500/30 bg-slate-700/50 text-white hover:border-purple-400 transition-colors">
                  <SelectValue placeholder="اختر المستلم" />
                </SelectTrigger>
                <SelectContent>
                  {recipientType === 'student'
                    ? studentsList.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))
                    : teachersList.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-semibold text-purple-200">طريقة الإرسال</Label>
              <Select value={sendMethod} onValueChange={setSendMethod}>
                <SelectTrigger className="h-11 border-2 border-purple-500/30 bg-slate-700/50 text-white hover:border-purple-400 transition-colors">
                  <SelectValue placeholder="اختر طريقة الإرسال" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-indigo-500" />
                      إشعار داخلي
                    </div>
                  </SelectItem>
                  <SelectItem value="whatsapp">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-purple-500" />
                      واتساب
                    </div>
                  </SelectItem>
                  <SelectItem value="email">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-pink-500" />
                      بريد إلكتروني
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-base font-semibold text-purple-200">الرسالة</Label>
              <Textarea 
                placeholder="اكتب رسالتك هنا..." 
                rows={5} 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="border-2 border-purple-500/30 bg-slate-700/50 text-white placeholder:text-gray-400 hover:border-purple-400 transition-colors resize-none"
              />
            </div>

            <Button 
              className="w-full gap-2 h-12 text-base bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 shadow-lg hover:shadow-xl transition-all"
              onClick={handleSendNotification}
            >
              <Send className="h-5 w-5" />
              إرسال الإشعار
            </Button>
          </CardContent>
        </Card>

        {/* الإشعارات المرسلة */}
        <Card className="border border-purple-500/20 shadow-xl bg-slate-800/50 backdrop-blur-sm">
          <CardHeader className="bg-slate-700/50 border-b border-purple-500/20">
            <CardTitle className="flex items-center gap-2 text-xl text-white">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                <MessageSquare className="h-5 w-5 text-white" />
              </div>
              الإشعارات المرسلة
            </CardTitle>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-sm text-purple-200 mb-1 block">تصفية حسب الطريقة</Label>
                <Select value={filterMethod} onValueChange={setFilterMethod}>
                  <SelectTrigger className="h-10 border-2 border-purple-500/30 bg-slate-700/50 text-white">
                    <SelectValue placeholder="الكل" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="internal">داخلي</SelectItem>
                    <SelectItem value="whatsapp">واتساب</SelectItem>
                    <SelectItem value="email">بريد</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm text-purple-200 mb-1 block">تصفية حسب نوع المستلم</Label>
                <Select value={filterRecipientType} onValueChange={setFilterRecipientType}>
                  <SelectTrigger className="h-10 border-2 border-purple-500/30 bg-slate-700/50 text-white">
                    <SelectValue placeholder="الكل" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="parent">ولي أمر</SelectItem>
                    <SelectItem value="teacher">معلم</SelectItem>
                    <SelectItem value="student">طالب</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-6 max-h-[600px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="text-center py-12 text-purple-300">
                <Bell className="h-16 w-16 mx-auto mb-4 opacity-20" />
                <p>لا توجد إشعارات مرسلة</p>
              </div>
            ) : (
              notifications.map((notification: NotificationItem) => (
                <div
                  key={notification.id}
                  className="p-5 rounded-xl border-2 border-purple-500/30 bg-slate-700/50 hover:bg-slate-700/70 hover:shadow-lg transition-all duration-300 hover:border-purple-400"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-semibold text-lg text-white">{notification.recipient}</span>
                    <div className="flex items-center gap-2">
                      {getTypeBadge(notification.type)}
                      {notification.status && (
                        <Badge variant={notification.status === 'sent' ? 'default' : notification.status === 'pending' ? 'secondary' : 'destructive'}>
                          {notification.status === 'sent' ? 'تم الإرسال' : notification.status === 'pending' ? 'قيد الإرسال' : 'فشل'}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-purple-200 mb-3 leading-relaxed">{notification.message}</p>
                  <div className="flex items-center gap-3 text-xs text-purple-300 flex-wrap">
                    <Clock className="h-3 w-3" />
                    {new Date(notification.date).toLocaleString('ar-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                    {typeof notification.attempts === 'number' && (
                      <span className="ml-2">— محاولات: {notification.attempts}</span>
                    )}
                    {notification.lastError && notification.status === 'failed' && (
                      <span className="text-red-300">خطأ: {notification.lastError}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg">
                <Send className="h-5 w-5 text-white" />
              </div>
              تأكيد إرسال الإشعار
            </DialogTitle>
            <DialogDescription className="text-base pt-4">
              هل أنت متأكد من إرسال هذا الإشعار؟
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">المستلم:</p>
              <p className="font-semibold">
                {recipientType === 'student' 
                  ? `ولي أمر ${studentsList.find(s => s.id === recipient)?.name}`
                  : teachersList.find(t => t.id === recipient)?.name
                }
              </p>
            </div>
            <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">الرسالة:</p>
              <p className="text-sm">{message}</p>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              className="gap-2"
            >
              إلغاء
            </Button>
            <Button
              onClick={confirmSend}
              className="gap-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              تأكيد الإرسال
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
