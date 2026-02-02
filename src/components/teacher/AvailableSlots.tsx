import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { TimePicker } from '@/components/ui/time-picker';

interface TimeSlot {
  id: string;
  teacherId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  notes: string;
}

interface AvailableSlotsProps {
  teacherId: string;
}

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export default function AvailableSlots({ teacherId }: AvailableSlotsProps) {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    dayOfWeek: '',
    startTime: '',
    duration: '60', // المدة بالدقائق (افتراضي: ساعة)
    notes: '',
  });
  const { toast } = useToast();

  // حساب وقت النهاية بناءً على وقت البداية والمدة
  const calculateEndTime = (startTime: string, durationMinutes: number): string => {
    if (!startTime) return '';
    
    const [hours, minutes] = startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0);
    
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
    
    const endHours = endDate.getHours().toString().padStart(2, '0');
    const endMinutes = endDate.getMinutes().toString().padStart(2, '0');
    
    return `${endHours}:${endMinutes}`;
  };

  useEffect(() => {
    fetchSlots();
  }, [teacherId]);

  const fetchSlots = async () => {
    try {
      const response = await fetch(`https://refaq.online/backend/teacher_slots.php?teacherId=${teacherId}`);
      const data = await response.json();
      if (data.success) {
        setSlots(data.data);
      }
    } catch (error) {
      console.error('Error fetching slots:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const endTime = calculateEndTime(formData.startTime, parseInt(formData.duration));

    try {
      const response = await fetch('https://refaq.online/backend/teacher_slots.php?action=create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherId,
          dayOfWeek: formData.dayOfWeek,
          startTime: formData.startTime,
          endTime: endTime,
          notes: formData.notes,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setDialogOpen(false);
        setFormData({ dayOfWeek: '', startTime: '', duration: '60', notes: '' });
        fetchSlots();
        toast({ title: 'تم إضافة الموعد بنجاح' });
      } else {
        toast({ title: 'خطأ', description: data.message, variant: 'destructive' });
      }
    } catch (error) {
      console.error('Error adding slot:', error);
      toast({ title: 'خطأ في الاتصال', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الموعد؟')) return;

    try {
      const response = await fetch('https://refaq.online/backend/teacher_slots.php?action=delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();
      if (data.success) {
        fetchSlots();
        toast({ title: 'تم حذف الموعد بنجاح' });
      }
    } catch (error) {
      console.error('Error deleting slot:', error);
    }
  };

  // تجميع المواعيد حسب اليوم
  const slotsByDay = DAYS.map(day => ({
    day,
    slots: slots.filter(slot => slot.dayOfWeek === day),
  }));

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              المواعيد المتاحة
            </CardTitle>
            <Button onClick={() => setDialogOpen(true)} size="sm">
              <Plus className="ml-2 h-4 w-4" />
              إضافة موعد
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {slotsByDay.map(({ day, slots: daySlots }) => (
              <div key={day} className="border-2 rounded-xl p-5 bg-gradient-to-br from-background to-muted/20 hover:shadow-lg transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-primary">{day}</h3>
                  <div className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold">
                    {daySlots.length} موعد
                  </div>
                </div>
                {daySlots.length === 0 ? (
                  <div className="text-center py-6 border-2 border-dashed rounded-lg">
                    <Clock className="h-8 w-8 mx-auto text-muted-foreground mb-2 opacity-50" />
                    <p className="text-sm text-muted-foreground">لا توجد مواعيد متاحة</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {daySlots.map(slot => {
                      // تحويل الوقت من 24 ساعة إلى 12 ساعة
                      const formatTime = (time: string) => {
                        const [hours, minutes] = time.split(':');
                        const hour = parseInt(hours);
                        const period = hour >= 12 ? 'م' : 'ص';
                        const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                        return `${hour12}:${minutes} ${period}`;
                      };

                      return (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-xl border-2 border-primary/20 hover:border-primary/40 transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/20">
                              <Clock className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <div className="font-bold text-lg">
                                {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                              </div>
                              {slot.notes && (
                                <div className="text-sm text-muted-foreground">{slot.notes}</div>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(slot.id)}
                            className="hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة موعد متاح</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="dayOfWeek">اليوم *</Label>
              <Select
                value={formData.dayOfWeek}
                onValueChange={(value) => setFormData({ ...formData, dayOfWeek: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر اليوم" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map(day => (
                    <SelectItem key={day} value={day}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <TimePicker
              value={formData.startTime}
              onChange={(value) => setFormData({ ...formData, startTime: value })}
              label="وقت البداية *"
            />

            <div>
              <Label htmlFor="duration">مدة الحصة *</Label>
              <Select
                value={formData.duration}
                onValueChange={(value) => setFormData({ ...formData, duration: value })}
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

            {/* عرض وقت النهاية المحسوب */}
            {formData.startTime && (
              <div className="p-4 bg-primary/10 rounded-lg border-2 border-primary/20">
                <div className="text-sm text-muted-foreground mb-1">وقت النهاية (تلقائي)</div>
                <div className="text-xl font-black text-primary">
                  {(() => {
                    const endTime = calculateEndTime(formData.startTime, parseInt(formData.duration));
                    if (!endTime) return '-';
                    const [hours, minutes] = endTime.split(':');
                    const hour = parseInt(hours);
                    const period = hour >= 12 ? 'م' : 'ص';
                    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                    return `${hour12}:${minutes} ${period}`;
                  })()}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="notes">ملاحظات</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={2}
                placeholder="ملاحظات اختيارية"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit">إضافة</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
