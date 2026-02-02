import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Calendar, Clock, Users, ChevronRight, ChevronLeft, Play, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export default function SchedulePage() {
  const { user } = useAuth();
  const API_URL = 'https://refaq.online/backend/teacher_schedule.php';
  const [sessionsList, setSessionsList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const teacherId = user?.id ? String(user.id) : '';
  const teacherSessions = sessionsList.filter(s => String(s.teacherId) === teacherId);
  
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
  
  const getGroup = (groupId: string) => groups.find((g) => String(g.id) === String(groupId));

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
        const group = getGroup(selectedSession.groupId);
        toast({ title: 'تم بدء الحصة', description: `تم بدء حصة ${group?.name} بنجاح` });
      }
    } catch (e) {}
    setIsStartDialogOpen(false);
    setSelectedSession(null);
  };

  const handleCompleteSession = (session: any) => {
    setSelectedSession(session);
    setIsCompleteDialogOpen(true);
  };

  const confirmCompleteSession = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`${API_URL}?action=complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedSession.id }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        const updated = json.data;
        setSessionsList((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
        const group = getGroup(selectedSession.groupId);
        toast({ title: 'تم إكمال الحصة', description: `تم تسجيل حصة ${group?.name} كمكتملة` });
      }
    } catch (e) {}
    setIsCompleteDialogOpen(false);
    setSelectedSession(null);
  };

  // تجميع الحصص حسب التاريخ
  const sessionsByDate = teacherSessions.reduce((acc: Record<string, any[]>, session: any) => {
    if (!acc[session.date]) {
      acc[session.date] = [];
    }
    acc[session.date].push(session);
    return acc;
  }, {} as Record<string, any[]>);

  const sortedDates = Object.keys(sessionsByDate).sort();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'from-success/20 to-success/5 border-success/50';
      case 'cancelled':
        return 'from-destructive/20 to-destructive/5 border-destructive/50';
      default:
        return 'from-primary/20 to-primary/5 border-primary/50';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success/10 text-success border-success/30 font-black">✓ مكتملة</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className="font-black">✕ ملغاة</Badge>;
      default:
        return <Badge className="bg-primary/10 text-primary border-primary/30 font-black">⏱️ مجدولة</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">الجدول</h1>
            <p className="text-muted-foreground font-medium">عرض جدول الحصص اليومي والشهري</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="h-12 w-12 hover:bg-primary/10 hover:border-primary transition-all">
              <ChevronRight className="h-5 w-5" />
            </Button>
            <span className="font-black text-xl px-4">يناير 2026</span>
            <Button variant="outline" size="icon" className="h-12 w-12 hover:bg-primary/10 hover:border-primary transition-all">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* الحصص */}
      <div className="space-y-6">
        {sortedDates.map((date) => (
          <Card key={date} className="shadow-xl border-2 border-border/50">
            <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent border-b-2 border-border/50">
              <CardTitle className="flex items-center gap-3 text-2xl font-black">
                <div className="p-3 rounded-xl bg-primary/20 shadow-lg">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                {new Date(date).toLocaleDateString('ar-EG', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sessionsByDate[date].map((session) => {
                  const group = getGroup(session.groupId);
                  return (
                    <div
                      key={session.id}
                      className={`group relative p-5 rounded-xl border-2 bg-gradient-to-br ${getStatusColor(session.status)} transition-all duration-300 hover:shadow-xl hover:-translate-y-1`}
                    >
                      {/* شريط علوي */}
                      <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-xl ${
                        session.status === 'completed' 
                          ? 'bg-success' 
                          : session.status === 'cancelled'
                          ? 'bg-destructive'
                          : 'bg-primary'
                      }`}></div>

                      <div className="flex items-center justify-between mb-4">
                        <Badge variant="outline" className="font-black text-base px-3 py-1">
                          🕐 {session.time}
                        </Badge>
                        {getStatusBadge(session.status)}
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <p className="font-black text-foreground text-xl">{group?.name}</p>
                        <p className="text-sm text-muted-foreground font-bold">{group?.level}</p>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground font-medium">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {session.duration} دقيقة
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          {group?.studentCount} طالب
                        </div>
                      </div>

                      {session.status === 'scheduled' && (
                        <div className="grid grid-cols-2 gap-2 mt-4">
                          <Button 
                            onClick={() => handleStartSession(session)}
                            className="gap-2 font-bold hover:scale-105 transition-all bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 shadow-lg"
                            size="sm"
                          >
                            <Play className="h-4 w-4" />
                            بدء
                          </Button>
                          <Button 
                            onClick={() => handleCompleteSession(session)}
                            variant="outline"
                            className="gap-2 font-bold hover:scale-105 transition-all hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-400 dark:hover:bg-emerald-950/30"
                            size="sm"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            مكتملة
                          </Button>
                        </div>
                      )}

                      {session.status === 'completed' && (
                        <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-400/30 flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                            تم إكمال الحصة بنجاح
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog بدء الحصة */}
      <Dialog open={isStartDialogOpen} onOpenChange={setIsStartDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
                <Play className="h-6 w-6 text-blue-600" />
              </div>
              بدء الحصة
            </DialogTitle>
            <DialogDescription className="text-base">
              هل أنت متأكد من بدء حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span>؟
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedSession && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/20 border-2 border-blue-200 dark:border-blue-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-muted-foreground">الوقت:</span>
                    <span className="text-lg font-black">{selectedSession.time}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-muted-foreground">المدة:</span>
                    <span className="text-lg font-black">{selectedSession.duration} دقيقة</span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/20 border-2 border-purple-200 dark:border-purple-800">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-muted-foreground">عدد الطلاب:</span>
                    <span className="text-lg font-black">{getGroup(selectedSession.groupId)?.studentCount} طالب</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStartDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              onClick={confirmStartSession}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 gap-2"
            >
              <Play className="h-4 w-4" />
              بدء الحصة الآن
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
              هل أنت متأكد من تسجيل حصة <span className="font-bold text-foreground">{selectedSession && getGroup(selectedSession.groupId)?.name}</span> كمكتملة؟
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedSession && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border-2 border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-muted-foreground">الوقت:</span>
                    <span className="text-lg font-black">{selectedSession.time}</span>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-muted-foreground">المدة:</span>
                    <span className="text-lg font-black">{selectedSession.duration} دقيقة</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-muted-foreground">عدد الطلاب:</span>
                    <span className="text-lg font-black">{getGroup(selectedSession.groupId)?.studentCount} طالب</span>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border-2 border-amber-200 dark:border-amber-800">
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-300 text-center">
                    ⚠️ تأكد من تسجيل الحضور والتقييم قبل إكمال الحصة
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCompleteDialogOpen(false)}>
              إلغاء
            </Button>
            <Button 
              onClick={confirmCompleteSession}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              تأكيد الإكمال
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
