import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CreditCard, FileText, UserX, CheckCircle2, Bell } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AlertsPage() {
  const [alertsList, setAlertsList] = useState<any[]>([]);
  const { toast } = useToast();
  const API_URL = 'https://refaq.online/backend/alerts.php';

  const loadAlerts = async () => {
    try {
      const res = await fetch(`${API_URL}?role=supervisor`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setAlertsList(json.data);
      } else {
        setAlertsList([]);
      }
    } catch (e) {
      setAlertsList([]);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="h-6 w-6" />;
      case 'report':
        return <FileText className="h-6 w-6" />;
      case 'attendance':
        return <UserX className="h-6 w-6" />;
      default:
        return <AlertTriangle className="h-6 w-6" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'from-destructive/20 to-destructive/5 border-destructive/50';
      case 'medium':
        return 'from-warning/20 to-warning/5 border-warning/50';
      default:
        return 'from-primary/20 to-primary/5 border-primary/50';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'high':
        return <Badge variant="destructive" className="font-black text-sm px-3 py-1">🔴 عاجل</Badge>;
      case 'medium':
        return <Badge className="bg-warning text-warning-foreground font-black text-sm px-3 py-1">🟡 متوسط</Badge>;
      default:
        return <Badge variant="secondary" className="font-black text-sm px-3 py-1">🔵 منخفض</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const badges = {
      payment: { text: '💰 مالي', color: 'bg-success/10 text-success border-success/30' },
      report: { text: '📄 تقرير', color: 'bg-info/10 text-info border-info/30' },
      attendance: { text: '👥 حضور', color: 'bg-warning/10 text-warning border-warning/30' },
      subscription: { text: '📦 اشتراك', color: 'bg-primary/10 text-primary border-primary/30' },
    };
    const badge = badges[type as keyof typeof badges] || badges.subscription;
    return <Badge className={`font-bold ${badge.color}`}>{badge.text}</Badge>;
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`${API_URL}?action=mark_read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const json = await res.json();
      if (json?.success) {
        await loadAlerts();
        toast({ title: 'تم التحديث', description: 'تم تحديد التنبيه كمقروء' });
      }
    } catch (e) {
      // ignore
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const res = await fetch(`${API_URL}?action=mark_all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'supervisor' })
      });
      const json = await res.json();
      if (json?.success) {
        await loadAlerts();
        toast({ title: 'تم التحديث', description: 'تم تحديد جميع التنبيهات كمقروءة' });
      }
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">التنبيهات</h1>
            <p className="text-muted-foreground font-medium">التنبيهات والإشعارات الهامة</p>
          </div>
          <Button 
            onClick={handleMarkAllAsRead}
            className="gap-2 px-6 py-6 text-lg font-bold shadow-xl hover:shadow-2xl transition-all hover:scale-105"
          >
            <CheckCircle2 className="h-5 w-5" />
            تحديد الكل كمقروء
          </Button>
        </div>
      </div>

      {/* التنبيهات */}
      <div className="grid grid-cols-1 gap-4">
        {alertsList.length === 0 ? (
          <Card className="shadow-xl border-2 border-border/50">
            <CardContent className="py-16 text-center">
              <div className="p-6 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <Bell className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-2xl font-black text-foreground mb-2">لا توجد تنبيهات</h3>
              <p className="text-muted-foreground font-medium">جميع التنبيهات تم قراءتها</p>
            </CardContent>
          </Card>
        ) : (
          alertsList.map((alert) => (
            <Card 
              key={alert.id} 
              className={`group relative overflow-hidden border-2 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${
                !alert.read ? 'border-primary/50 shadow-xl' : 'border-border/50'
              }`}
            >
              {/* شريط جانبي */}
              <div className={`absolute top-0 right-0 bottom-0 w-2 bg-gradient-to-b ${getSeverityColor(alert.severity)}`}></div>
              
              {/* نقطة غير مقروء */}
              {!alert.read && (
                <div className="absolute top-4 left-4 z-10">
                  <div className="w-3 h-3 rounded-full bg-primary animate-pulse shadow-lg"></div>
                </div>
              )}

              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  {/* الأيقونة */}
                  <div className={`p-4 rounded-xl shadow-lg bg-gradient-to-br ${getSeverityColor(alert.severity)}`}>
                    <div className={`${
                      alert.severity === 'high' ? 'text-destructive' :
                      alert.severity === 'medium' ? 'text-warning' :
                      'text-primary'
                    }`}>
                      {getAlertIcon(alert.type)}
                    </div>
                  </div>

                  {/* المحتوى */}
                  <div className="flex-1">
                    <p className="text-lg font-black text-foreground mb-3 leading-relaxed">{alert.message}</p>
                    <div className="flex items-center gap-3 flex-wrap">
                      {getSeverityBadge(alert.severity)}
                      {getTypeBadge(alert.type)}
                      <span className="text-sm text-muted-foreground font-medium">
                        📅 {new Date(alert.createdAt).toLocaleString('ar-EG')}
                      </span>
                    </div>
                  </div>

                  {/* زر التحديد كمقروء */}
                  {!alert.read && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="font-bold hover:bg-success/10 hover:text-success hover:border-success transition-all"
                      onClick={() => handleMarkAsRead(alert.id)}
                    >
                      <CheckCircle2 className="h-4 w-4 ml-1" />
                      تحديد كمقروء
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
