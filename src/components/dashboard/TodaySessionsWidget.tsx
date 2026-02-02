import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Session, groups, teachers } from '@/data/mockData';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

interface TodaySessionsWidgetProps {
  sessions: Session[];
}

export default function TodaySessionsWidget({ sessions }: TodaySessionsWidgetProps) {
  const getGroup = (groupId: string) => groups.find(g => g.id === groupId);
  const getTeacher = (teacherId: string) => teachers.find(t => t.id === teacherId);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge className="bg-success/10 text-success border-success/30 font-bold">
            <CheckCircle2 className="h-3.5 w-3.5 ml-1" />
            مكتملة
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="destructive" className="font-bold">
            <XCircle className="h-3.5 w-3.5 ml-1" />
            ملغاة
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="font-bold">
            <Clock className="h-3.5 w-3.5 ml-1" />
            مجدولة
          </Badge>
        );
    }
  };

  return (
    <Card className="shadow-md hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            حصص اليوم
          </CardTitle>
          <Badge variant="outline" className="font-bold">{sessions.length} حصة</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {sessions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-muted flex items-center justify-center">
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">لا توجد حصص اليوم</p>
          </div>
        ) : (
          sessions.map((session) => {
            const group = getGroup(session.groupId);
            const teacher = getTeacher(session.teacherId);
            return (
              <div
                key={session.id}
                className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-l from-muted/30 to-muted/50 hover:from-muted/50 hover:to-muted/70 transition-all duration-200 border border-border/50 hover:border-primary/30 hover:shadow-md"
              >
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground mb-1">{group?.name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                    {teacher?.name}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-left">
                    <p className="text-sm font-bold text-foreground">{session.time}</p>
                    <p className="text-xs text-muted-foreground">{session.duration} دقيقة</p>
                  </div>
                  {getStatusBadge(session.status)}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
