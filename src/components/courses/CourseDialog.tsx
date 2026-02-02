import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Course {
  id: string;
  name: string;
  description: string;
  type: 'quran' | 'educational';
  totalLessons: number;
  durationWeeks: number | null;
  level: string;
  prerequisites: string;
  objectives: string;
  status: 'active' | 'inactive';
}

interface CourseDialogProps {
  open: boolean;
  onClose: () => void;
  course: Course | null;
}

export default function CourseDialog({ open, onClose, course }: CourseDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
  });

  useEffect(() => {
    if (course) {
      setFormData({
        name: course.name,
      });
    } else {
      setFormData({
        name: '',
      });
    }
  }, [course, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: formData.name,
      description: '',
      type: 'educational',
      totalLessons: 1,
      durationWeeks: null,
      level: '',
      prerequisites: '',
      objectives: '',
      status: 'active',
      ...(course && { id: course.id }),
    };

    try {
      const action = course ? 'update' : 'create';
      const response = await fetch(`https://refaq.online/backend/courses.php?action=${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        onClose();
      } else {
        alert(data.message || 'حدث خطأ');
      }
    } catch (error) {
      console.error('Error saving course:', error);
      alert('حدث خطأ في الاتصال');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{course ? 'تعديل الكورس' : 'إضافة كورس جديد'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">اسم الكورس / المسار *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="مثال: أساسيات الرياضيات"
              required
              className="h-12"
            />
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit">
              {course ? 'تحديث' : 'إضافة'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
