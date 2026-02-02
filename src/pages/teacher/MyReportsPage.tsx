import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { FileText, Send, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export default function MyReportsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const API_URL = 'https://refaq.online/backend/teacher_schedule.php';

  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const teacherId = user?.id ? String(user.id) : '';

  useEffect(() => {
    const load = async () => {
      if (!teacherId) return;
      try {
        const res = await fetch(`${API_URL}?teacher_id=${teacherId}`);
        const json = await res.json();
        if (json?.success && json?.data) {
          setSessionsList(Array.isArray(json.data.sessions) ? json.data.sessions : []);
          setGroups(Array.isArray(json.data.groups) ? json.data.groups : []);
        } else {
          setSessionsList([]);
          setGroups([]);
        }
      } catch (e) {
        setSessionsList([]);
        setGroups([]);
      }
    };
    load();
  }, [teacherId]);

  const getGroup = (groupId: string) => groups.find((g: any) => String(g.id) === String(groupId));

  const completedSessions = sessionsList.filter((s) => s.status === 'completed');
  const pendingReports = completedSessions.filter((s) => !s.note || String(s.note).trim() === '');
  const submittedReports = completedSessions.filter((s) => s.note && String(s.note).trim() !== '');

  const submitReport = async (sessionId: string) => {
    const note = noteDraft[sessionId] || '';
    if (!note.trim()) {
      toast({ title: 'أدخل التقرير', description: 'يرجى كتابة ملخص قبل الإرسال', variant: 'destructive' });
      return;
    }
    try {
      const res = await fetch(`${API_URL}?action=report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(sessionId), note }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const updated = json.data;
        setSessionsList((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        setNoteDraft((prev) => ({ ...prev, [sessionId]: '' }));
        toast({ title: 'تم إرسال التقرير', description: 'تم حفظ تقرير الحصة بنجاح' });
      } else {
        toast({ title: 'تعذر الإرسال', description: json?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">التقارير</h1>
        <p className="text-muted-foreground">تقديم تقارير الحصص المكتملة</p>
      </div>

      {/* التقارير المطلوبة */}
      {pendingReports.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              تقارير مطلوبة ({pendingReports.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingReports.map((session) => {
              const group = getGroup(session.groupId);
              return (
                <div key={session.id} className="p-4 rounded-lg border border-destructive/30 bg-destructive/5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-medium">{group?.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(session.date).toLocaleDateString('ar-EG')} - {session.time}
                      </p>
                    </div>
                    <Badge variant="destructive" className="gap-1">
                      <Clock className="h-3 w-3" />
                      مطلوب
                    </Badge>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label>ملخص الحصة</Label>
                      <Textarea
                        placeholder="اكتب ملخصاً لما تم تدريسه في الحصة..."
                        rows={3}
                        value={noteDraft[session.id] || ''}
                        onChange={(e) => setNoteDraft((prev) => ({ ...prev, [session.id]: e.target.value }))}
                      />
                    </div>
                    <Button className="gap-2" onClick={() => submitReport(session.id)}>
                      <Send className="h-4 w-4" />
                      إرسال التقرير
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* التقارير المقدمة */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            التقارير المقدمة ({submittedReports.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {submittedReports.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">لم تقدم أي تقارير بعد</p>
          ) : (
            <div className="space-y-3">
              {submittedReports.map((session) => {
                const group = getGroup(session.groupId);
                return (
                  <div key={session.id} className="flex items-center justify-between p-4 rounded-lg bg-success/5 border border-success/30">
                    <div className="flex-1 pr-4">
                      <p className="font-medium">{group?.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(session.date).toLocaleDateString('ar-EG')} - {session.time}
                      </p>
                      {session.note && (
                        <div className="mt-2 p-3 rounded-lg bg-white/60 dark:bg-gray-900/40 border border-success/20">
                          <p className="text-xs font-bold text-muted-foreground mb-1">التقرير:</p>
                          <p className="text-sm whitespace-pre-wrap">{session.note}</p>
                        </div>
                      )}
                    </div>
                    <Badge className="bg-success/10 text-success gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      تم التقديم
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
