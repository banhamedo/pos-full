import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface LessonDialogProps {
  open: boolean;
  onClose: () => void;
  courseId: string;
  nextLessonNumber: number;
}

export default function LessonDialog({ open, onClose, courseId, nextLessonNumber }: LessonDialogProps) {
  const [formData, setFormData] = useState({
    lessonNumber: nextLessonNumber,
    title: '',
    description: '',
    content: '',
    objectives: '',
    durationMinutes: 60,
    resources: '',
    homework: '',
  });

  useEffect(() => {
    if (open) {
      setFormData({
        lessonNumber: nextLessonNumber,
        title: '',
        description: '',
        content: '',
        objectives: '',
        durationMinutes: 60,
        resources: '',
        homework: '',
      });
    }
  }, [open, nextLessonNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      courseId,
      ...formData,
    };

    try {
      const response = await fetch('https://refaq.online/backend/courses.php?action=add-lesson', {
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
      console.error('Error saving lesson:', error);
      alert('حدث خطأ في الاتصال');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>إضافة درس جديد</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="lessonNumber">رقم الدرس *</Label>
              <Input
                id="lessonNumber"
                type="number"
                min="1"
                value={formData.lessonNumber}
                onChange={(e) => setFormData({ ...formData, lessonNumber: parseInt(e.target.value) || 1 })}
                required
              />
            </div>

            <div>
              <Label htmlFor="durationMinutes">المدة (بالدقائق) *</Label>
              <Input
                id="durationMinutes"
                type="number"
                min="1"
                value={formData.durationMinutes}
                onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 60 })}
                required
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="title">عنوان الدرس *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="description">وصف مختصر</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="content">محتوى الدرس</Label>
              <Textarea
                id="content"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={4}
                placeholder="تفاصيل ما سيتم شرحه في هذا الدرس"
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="objectives">أهداف الدرس</Label>
              <Textarea
                id="objectives"
                value={formData.objectives}
                onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
                rows={3}
                placeholder="ما سيتعلمه الطالب من هذا الدرس"
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="resources">الموارد والمراجع</Label>
              <Textarea
                id="resources"
                value={formData.resources}
                onChange={(e) => setFormData({ ...formData, resources: e.target.value })}
                rows={2}
                placeholder="روابط، كتب، فيديوهات، إلخ"
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="homework">الواجب المنزلي</Label>
              <Textarea
                id="homework"
                value={formData.homework}
                onChange={(e) => setFormData({ ...formData, homework: e.target.value })}
                rows={2}
                placeholder="المهام المطلوبة من الطالب بعد الدرس"
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit">
              إضافة الدرس
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
