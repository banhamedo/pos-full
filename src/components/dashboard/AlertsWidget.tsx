import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/data/mockData';
import { AlertTriangle, CreditCard, FileText, UserX, CheckCircle2 } from 'lucide-react';

interface AlertsWidgetProps {
  alerts: Alert[];
}

export default function AlertsWidget({ alerts }: AlertsWidgetProps) {
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="h-4 w-4" />;
      case 'report':
        return <FileText className="h-4 w-4" />;
      case 'attendance':
        return <UserX className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'medium':
        return 'bg-warning/10 text-warning border-warning/20';
      default:
        return 'bg-info/10 text-info border-info/20';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'high':
        return <Badge variant="destructive" className="text-xs font-bold">عاجل</Badge>;
      case 'medium':
        return <Badge className="bg-warning text-warning-foreground text-xs font-bold">متوسط</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">منخفض</Badge>;
    }
  };

  const unreadAlerts = alerts.filter(a => !a.read);

  return (
    <Card className="shadow-md hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl flex items-center gap-2">
            <div className="p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            التنبيهات الحرجة
          </CardTitle>
          {unreadAlerts.length > 0 && (
            <Badge variant="destructive" className="animate-pulse">{unreadAlerts.length} جديد</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <p className="text-sm text-muted-foreground">لا توجد تنبيهات</p>
          </div>
        ) : (
          alerts.slice(0, 5).map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start gap-3 p-4 rounded-xl border transition-all duration-200 hover:scale-[1.02] ${getSeverityColor(alert.severity)} ${
                !alert.read ? 'ring-2 ring-primary/30 shadow-md' : 'hover:shadow-sm'
              }`}
            >
              <div className="shrink-0 mt-0.5 p-2 rounded-lg bg-background/50">{getAlertIcon(alert.type)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-tight mb-2">{alert.message}</p>
                <div className="flex items-center gap-2">
                  {getSeverityBadge(alert.severity)}
                  <span className="text-xs text-muted-foreground">
                    {new Date(alert.createdAt).toLocaleDateString('ar-EG')}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
