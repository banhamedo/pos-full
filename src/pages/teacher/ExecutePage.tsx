import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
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
import { useAuth } from '@/contexts/AuthContext';
import { Play, CheckCircle2, XCircle, Clock, Users, Calendar, BookOpen, AlertCircle, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ExecutePage() {
  const { user } = useAuth();
  const API_URL = 'https://refaq.online/backend/teacher_schedule.php';
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [sessionNote, setSessionNote] = useState('');
  const { toast } = useToast();
  
  const teacherId = user?.id ? String(user.id) : '';
  const todayStr = new Date().toISOString().slice(0,10);
  const todaySessions = sessionsList.filter(
    (s) => String(s.teacherId) === teacherId && s.date === todayStr
  );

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

  const handleStartSession = (session: any) => {
    setSelectedSession(session);
    setIsStartDialogOpen(true);
  };

  const confirmStartSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_URL}?action=start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const updated = json.data;
        setSessionsList((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        toast({ title: 'تم بدء الحصة', description: `تم بدء حصة ${getGroup(selectedSession.groupId)?.name} بنجاح` });
      }
    } catch (e) {}
    setIsStartDialogOpen(false);
    setSelectedSession(null);
  };

  const handleCompleteSession = (session: any) => {
    setSelectedSession(session);
    setSessionNote('');
    setIsCompleteDialogOpen(true);
  };

  const confirmCompleteSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_URL}?action=complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id, note: sessionNote }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const updated = json.data;
        setSessionsList((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        toast({ title: 'تم إكمال الحصة', description: `تم تسجيل حصة ${getGroup(selectedSession.groupId)?.name} كمكتملة` });
      }
    } catch (e) {}
    setIsCompleteDialogOpen(false);
    setSelectedSession(null);
    setSessionNote('');
  };

  const handleCancelSession = (session: any) => {
    setSelectedSession(session);
    setSessionNote('');
    setIsCancelDialogOpen(true);
  };

  const confirmCancelSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_URL}?action=cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id, note: sessionNote }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const updated = json.data;
        setSessionsList((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        toast({ title: 'تم إلغاء الحصة', description: `تم إلغاء حصة ${getGroup(selectedSession.groupId)?.name}`, variant: 'destructive' });
      }
    } catch (e) {}
    setIsCancelDialogOpen(false);
    setSelectedSession(null);
    setSessionNote('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-indigo-500/20 via-purple-500/15 to-pink-500/10 p-10 rounded-3xl border-2 border-indigo-400/40 shadow-2xl overflow-hidden backdrop-blur-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-400/10 via-transparent to-transparent"></div>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-400/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-400/20 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4 mb-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-xl">
                <Play className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-5xl font-black text-foreground tracking-tight bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-purple-400">
                تنفيذ الحصص
              </h1>
            </div>
            <p className="text-lg text-muted-foreground font-semibold mr-20">
              إدارة وتسجيل حالة الحصص اليومية
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Badge className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-0 font-black text-lg px-6 py-3 shadow-lg">
              📅 {todaySessions.length} حصة اليوم
            </Badge>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                ✓ {todaySessions.filter(s => s.status === 'completed').length} مكتملة
              </span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">
                ⏳ {todaySessions.filter(s => s.status === 'scheduled').length} قادمة
              </span>
            </div>
          </div>
        </div>
      </div>

      {todaySessions.length === 0 ? (
        <Card className="shadow-xl border-2 border-border/50">
          <CardContent className="py-16 text-center">
            <div className="p-6 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/10 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-3xl font-black mb-3">لا توجد حصص اليوم</h3>
            <p className="text-lg text-muted-foreground font-medium">استمتع بيومك! 🎉</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {todaySessions.map((session) => {
            const group = getGroup(session.groupId);
            const isScheduled = session.status === 'scheduled';
            const isCompleted = session.status === 'completed';
            const isCancelled = session.status === 'cancelled';
            
            return (
              <Card 
                key={session.id} 
                className={`shadow-xl border-2 transition-all duration-300 hover:shadow-2xl ${
                  isCompleted ? 'border-emerald-400/50 bg-gradient-to-br from-emerald-50/50 to-teal-50/30 dark:from-emerald-950/20 dark:to-teal-950/10' :
                  isCancelled ? 'border-red-400/50 bg-gradient-to-br from-red-50/50 to-rose-50/30 dark:from-red-950/20 dark:to-rose-950/10 opacity-75' :
                  'border-indigo-400/50 bg-gradient-to-br from-indigo-50/50 to-purple-50/30 dark:from-indigo-950/20 dark:to-purple-950/10 hover:scale-[1.02]'
                }`}
              >
                <CardHeader className={`pb-4 border-b-2 ${
                  isCompleted ? 'bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-emerald-200 dark:border-emerald-800' :
                  isCancelled ? 'bg-gradient-to-r from-red-500/10 to-rose-500/5 border-red-200 dark:border-red-800' :
                  'bg-gradient-to-r from-indigo-500/10 to-purple-500/5 border-indigo-200 dark:border-indigo-800'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl shadow-lg ${
                        isCompleted ? 'bg-gradient-to-br from-emerald-500/30 to-teal-500/20' :
                        isCancelled ? 'bg-gradient-to-br from-red-500/30 to-rose-500/20' :
                        'bg-gradient-to-br from-indigo-500/30 to-purple-500/20'
                      }`}>
                        {isCompleted ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                        ) : isCancelled ? (
                          <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                        ) : (
                          <BookOpen className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                        )}
                      </div>
                      <CardTitle className="text-xl font-black">{group?.name}</CardTitle>
                    </div>
                    <Badge
                      className={`font-black text-base px-4 py-2 ${
                        isCompleted ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white' :
                        isCancelled ? 'bg-gradient-to-r from-red-500 to-rose-500 text-white' :
                        'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                      }`}
                    >
                      {isCompleted ? '✓ مكتملة' : isCancelled ? '✗ ملغاة' : '⏳ مجدولة'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  <div className="p-4 rounded-xl bg-white/50 dark:bg-gray-900/30 border border-border/50">
                    <p className="text-base font-bold text-muted-foreground mb-3 flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {group?.level}
                    </p>
                    
                    <div className="flex items-center gap-6 text-base">
                      <div className="flex items-center gap-2 font-bold">
                        <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        <span>{session.time}</span>
                      </div>
                      <div className="flex items-center gap-2 font-bold">
                        <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        <span>{group?.studentCount} طالب</span>
                      </div>
                    </div>
                  </div>

                  {isScheduled && (
                    <div className="space-y-3">
                      <Button 
                        onClick={() => handleStartSession(session)}
                        className="w-full gap-2 py-6 text-lg font-bold shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
                      >
                        <Play className="h-5 w-5" />
                        بدء الحصة الآن
                      </Button>
                      <div className="grid grid-cols-2 gap-3">
                        <Button 
                          onClick={() => handleCompleteSession(session)}
                          variant="outline" 
                          className="gap-2 py-5 font-bold hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-400 dark:hover:bg-emerald-950/30 transition-all"
                        >
                          <CheckCircle2 className="h-5 w-5" />
                          مكتملة
                        </Button>
                        <Button 
                          onClick={() => handleCancelSession(session)}
                          variant="outline" 
                          className="gap-2 py-5 font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-400 dark:hover:bg-red-950/30 transition-all"
                        >
                          <XCircle className="h-5 w-5" />
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  )}

                  {isCompleted && (
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-2 border-emerald-300 dark:border-emerald-700">
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-black text-emerald-700 dark:text-emerald-300">تم إكمال الحصة بنجاح</span>
                    </div>
                  )}

                  {isCancelled && (
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-red-500/10 to-rose-500/5 border-2 border-red-300 dark:border-red-700">
                      <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                      <span className="font-black text-red-700 dark:text-red-300">تم إلغاء الحصة</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog بدء الحصة */}
      <Dialog open={isStartDialogOpen} onOpenChange={setIsStartDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/10">
                <Play className="h-6 w-6 text-indigo-600" />
              </div>
              بدء الحصة
            </DialogTitle>
            <DialogDescription className="text-base">
              هل أنت متأكد من بدء حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStartDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={confirmStartSession} className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600">
              بدء الحصة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إكمال الحصة */}
      <Dialog open={isCompleteDialogOpen} onOpenChange={setIsCompleteDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              </div>
              إكمال الحصة
            </DialogTitle>
            <DialogDescription className="text-base">
              تسجيل حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span> كمكتملة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-base font-bold flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                ملاحظات عن الحصة (اختياري)
              </Label>
              <Textarea
                placeholder="أضف ملاحظات عن سير الحصة..."
                className="resize-none h-24 text-base"
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCompleteDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={confirmCompleteSession} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600">
              تأكيد الإكمال
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إلغاء الحصة */}
      <AlertDialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-red-500/20 to-rose-500/10">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              إلغاء الحصة
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              هل أنت متأكد من إلغاء حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-4">
            <Label className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              سبب الإلغاء (اختياري)
            </Label>
            <Textarea
              placeholder="أضف سبب إلغاء الحصة..."
              className="resize-none h-20 text-base"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelSession} className="bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600">
              تأكيد الإلغاء
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
