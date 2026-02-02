import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, UserPlus, UserMinus, Edit, Trash2, DollarSign, FileText, Shield } from 'lucide-react';

type AuditLog = {
  id: string;
  action: string;
  entity: string;
  user: string;
  role: string;
  timestamp: string;
  type: 'create' | 'update' | 'delete' | 'finance' | 'other' | string;
};

export default function AuditPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/audit.php');
        const json = await res.json();
        if (json?.success && Array.isArray(json.data)) {
          setLogs(json.data as AuditLog[]);
        } else {
          setLogs([]);
        }
      } catch (e) {
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log =>
    log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.entity.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.user.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'create':
        return <UserPlus className="h-5 w-5" />;
      case 'update':
        return <Edit className="h-5 w-5" />;
      case 'delete':
        return <Trash2 className="h-5 w-5" />;
      case 'finance':
        return <DollarSign className="h-5 w-5" />;
      default:
        return <FileText className="h-5 w-5" />;
    }
  };

  const getActionBadge = (type: string) => {
    switch (type) {
      case 'create':
        return <Badge className="bg-success/10 text-success border-success/30 font-black">✓ إضافة</Badge>;
      case 'update':
        return <Badge className="bg-info/10 text-info border-info/30 font-black">✎ تعديل</Badge>;
      case 'delete':
        return <Badge variant="destructive" className="font-black">✕ حذف</Badge>;
      case 'finance':
        return <Badge className="bg-warning/10 text-warning border-warning/30 font-black">💰 مالي</Badge>;
      default:
        return <Badge variant="secondary" className="font-black">آخر</Badge>;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-primary/10 text-primary border-primary/30 font-black">👑 إداري</Badge>;
      case 'supervisor':
        return <Badge className="bg-info/10 text-info border-info/30 font-black">👁️ مشرف</Badge>;
      default:
        return <Badge variant="secondary" className="font-black">👨‍🏫 معلم</Badge>;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'create':
        return 'from-success/20 to-success/5 border-success/50';
      case 'update':
        return 'from-info/20 to-info/5 border-info/50';
      case 'delete':
        return 'from-destructive/20 to-destructive/5 border-destructive/50';
      case 'finance':
        return 'from-warning/20 to-warning/5 border-warning/50';
      default:
        return 'from-muted/20 to-muted/5 border-border/50';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight flex items-center gap-3">
              <Shield className="h-10 w-10 text-primary" />
              سجل المراجعة
            </h1>
            <p className="text-muted-foreground font-medium">تتبع جميع التغييرات والعمليات في النظام</p>
          </div>
          <div className="relative max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="بحث في السجلات..."
              className="pr-12 h-12 w-80"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* السجلات */}
      <div className="grid grid-cols-1 gap-4">
        {loading && (
          <Card className="border-2">
            <CardContent className="p-6 text-center text-muted-foreground">جاري التحميل...</CardContent>
          </Card>
        )}
        {!loading && filteredLogs.length === 0 && (
          <Card className="border-2">
            <CardContent className="p-6 text-center text-muted-foreground">لا توجد سجلات</CardContent>
          </Card>
        )}
        {!loading && filteredLogs.map((log) => (
          <Card
            key={log.id}
            className={`group relative overflow-hidden border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1`}
          >
            {/* شريط جانبي */}
            <div className={`absolute top-0 right-0 bottom-0 w-2 bg-gradient-to-b ${getTypeColor(log.type)}`}></div>

            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-6 items-center">
                {/* الأيقونة والإجراء */}
                <div className="md:col-span-2">
                  <div className="flex items-center gap-4">
                    <div className={`p-4 rounded-xl shadow-lg bg-gradient-to-br ${getTypeColor(log.type)}`}>
                      {getActionIcon(log.type)}
                    </div>
                    <div>
                      <p className="font-black text-foreground text-lg">{log.action}</p>
                      <p className="text-sm text-muted-foreground font-medium">{log.entity}</p>
                    </div>
                  </div>
                </div>

                {/* النوع */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">النوع</p>
                  {getActionBadge(log.type)}
                </div>

                {/* المستخدم */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">المستخدم</p>
                  <p className="text-sm font-black">{log.user}</p>
                </div>

                {/* الدور */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">الدور</p>
                  {getRoleBadge(log.role)}
                </div>

                {/* التاريخ */}
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">التاريخ والوقت</p>
                  <p className="text-sm font-bold">
                    {new Date(log.timestamp).toLocaleString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
