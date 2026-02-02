import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Clock } from 'lucide-react';

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function TimePicker({ value, onChange, label }: TimePickerProps) {
  // تحويل القيمة الأولية من 24 ساعة إلى 12 ساعة
  const parseInitialValue = (val: string) => {
    if (!val) return { hour: '09', minute: '00', period: 'AM' as 'AM' | 'PM' };
    
    const [hours, minutes] = val.split(':');
    const hour24 = parseInt(hours);
    const period = hour24 >= 12 ? 'PM' : 'AM';
    let hour12 = hour24 > 12 ? hour24 - 12 : hour24;
    if (hour12 === 0) hour12 = 12;
    
    return {
      hour: hour12.toString().padStart(2, '0'),
      minute: minutes || '00',
      period
    };
  };

  const initial = parseInitialValue(value);
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initial.period);

  // تحديث القيم المحلية عند تغيير القيمة الخارجية
  useEffect(() => {
    if (value) {
      const parsed = parseInitialValue(value);
      setHour(parsed.hour);
      setMinute(parsed.minute);
      setPeriod(parsed.period);
    }
  }, [value]);

  const hours = Array.from({ length: 12 }, (_, i) => {
    const h = i + 1;
    return h.toString().padStart(2, '0');
  });

  const minutes = ['00', '15', '30', '45'];

  const updateTime = (newHour: string, newMinute: string, newPeriod: 'AM' | 'PM') => {
    let hour24 = parseInt(newHour);
    if (newPeriod === 'PM' && hour24 !== 12) {
      hour24 += 12;
    } else if (newPeriod === 'AM' && hour24 === 12) {
      hour24 = 0;
    }
    const timeString = `${hour24.toString().padStart(2, '0')}:${newMinute}`;
    onChange(timeString);
  };

  const handleHourChange = (h: string) => {
    setHour(h);
    updateTime(h, minute, period);
  };

  const handleMinuteChange = (m: string) => {
    setMinute(m);
    updateTime(hour, m, period);
  };

  const handlePeriodChange = (p: 'AM' | 'PM') => {
    setPeriod(p);
    updateTime(hour, minute, p);
  };

  return (
    <div className="space-y-3">
      {label && (
        <Label className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          {label}
        </Label>
      )}
      
      <div className="flex items-center gap-2">
        {/* الساعات */}
        <div className="flex-1">
          <div className="grid grid-cols-4 gap-2 p-2 border rounded-lg bg-muted/30 max-h-[200px] overflow-y-auto">
            {hours.map((h) => (
              <Button
                key={h}
                type="button"
                variant={hour === h ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleHourChange(h)}
                className="h-10 font-bold"
              >
                {h}
              </Button>
            ))}
          </div>
        </div>

        <div className="text-2xl font-bold">:</div>

        {/* الدقائق */}
        <div className="flex-1">
          <div className="grid grid-cols-2 gap-2 p-2 border rounded-lg bg-muted/30">
            {minutes.map((m) => (
              <Button
                key={m}
                type="button"
                variant={minute === m ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMinuteChange(m)}
                className="h-10 font-bold"
              >
                {m}
              </Button>
            ))}
          </div>
        </div>

        {/* صباحاً / مساءً */}
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant={period === 'AM' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handlePeriodChange('AM')}
            className="h-10 font-bold"
          >
            ص
          </Button>
          <Button
            type="button"
            variant={period === 'PM' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handlePeriodChange('PM')}
            className="h-10 font-bold"
          >
            م
          </Button>
        </div>
      </div>

      {/* عرض الوقت المختار */}
      <div className="text-center p-3 bg-primary/10 rounded-lg border-2 border-primary/20">
        <div className="text-sm text-muted-foreground mb-1">الوقت المختار</div>
        <div className="text-2xl font-black text-primary">
          {hour}:{minute} {period === 'AM' ? 'صباحاً' : 'مساءً'}
        </div>
      </div>
    </div>
  );
}
