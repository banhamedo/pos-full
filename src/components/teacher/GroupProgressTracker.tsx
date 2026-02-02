import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2, BookOpen, Calendar } from 'lucide-react';

interface Group {
  id: string;
  name: string;
  courseId: string | null;
  currentLesson: number;
}

interface Course {
  id: string;
  name: string;
  totalLessons: number;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  lessonNumber: number;
  title: string;
  description: string;
  durationMinutes: number;
}

interface GroupProgressTrackerProps {
  teacherId: string;
}

export default function GroupProgressTracker({ teacherId }: GroupProgressTrackerProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [courses, setCourses] = useState<{ [key: string]: Course }>({});
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    attendanceCount: 0,
    notes: '',
    homeworkAssigned: false,
    nextLessonDate: '',
  });

  useEffect(() => {
    fetchGroups();
  }, [teacherId]);

  const fetchGroups = async () => {
    try {
      const response = await fetch('https://refaq.online/backend/groups.php');
      const data = await response.json();
      if (data.success) {
        const teacherGroups = data.data.filter((g: Group) => g.courseId);
        setGroups(teacherGroups);
        
        // جلب تفاصيل الكورسات
        const courseIds = [...new Set(teacherGroups.map((g: Group) => g.courseId).filter(Boolean))];
        for (const courseId of courseIds) {
          fetchCourse(courseId as string);
        }
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  const fetchCourse = async (courseId: string) => {
    try {
      const response = await fetch(`https://refaq.online/backend/courses.php?id=${courseId}`);
      const data = await response.json();
      if (data.success) {
        setCourses(prev => ({ ...prev, [courseId]: data.data }));
      }
    } catch (error) {
      console.error('Error fetching course:', error);
    }
  };

  const handleMarkComplete = (group: Group) => {
    setSelectedGroup(group);
    setFormData({
      attendanceCount: 0,
      notes: '',
      homeworkAssigned: false,
      nextLessonDate: '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !selectedGroup.courseId) return;

    const course = courses[selectedGroup.courseId];
    if (!course) return;

    const currentLesson = course.lessons.find(l => l.lessonNumber === selectedGroup.currentLesson);
    if (!currentLesson) return;

    const payload = {
      groupId: selectedGroup.id,
      lessonId: currentLesson.id,
      teacherId,
      ...formData,
    };

    try {
      const response = await fetch('https://refaq.online/backend/courses.php?action=update-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        setDialogOpen(false);
        fetchGroups();
      } else {
        alert(data.message || 'حدث خطأ');
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      alert('حدث خطأ في الاتصال');
    }
  };

  return (
    <>
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">تتبع تقدم المجموعات</h2>

        {groups.length === 0 ? (
          <Card className="p-6 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">لا توجد مجموعات مرتبطة بكورسات</p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {groups.map((group) => {
              const course = group.courseId ? courses[group.courseId] : null;
              if (!course) return null;

              const progress = (group.currentLesson / course.totalLessons) * 100;
              const currentLesson = course.lessons.find(l => l.lessonNumber === group.currentLesson);

              return (
                <Card key={group.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{group.name}</h3>
                      <p className="text-sm text-muted-foreground">{course.name}</p>
                    </div>
                    <div className="text-left">
                      <div className="text-2xl font-bold text-primary">
                        {group.currentLesson}/{course.totalLessons}
                      </div>
                      <div className="text-xs text-muted-foreground">حصة</div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span>التقدم</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {currentLesson && (
                    <div className="mb-4 p-3 bg-accent rounded-lg">
                      <div className="text-sm font-medium mb-1">
                        الدرس الحالي: {currentLesson.lessonNumber}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {currentLesson.title}
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={() => handleMarkComplete(group)}
                    disabled={group.currentLesson > course.totalLessons}
                    className="w-full"
                  >
                    <CheckCircle2 className="ml-2 h-4 w-4" />
                    تسجيل إتمام الحصة
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تسجيل إتمام الحصة</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="attendanceCount">عدد الحضور</Label>
              <Input
                id="attendanceCount"
                type="number"
                min="0"
                value={formData.attendanceCount}
                onChange={(e) => setFormData({ ...formData, attendanceCount: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div>
              <Label htmlFor="notes">ملاحظات</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                placeholder="ملاحظات عن الحصة، أداء الطلاب، إلخ"
              />
            </div>

            <div>
              <Label htmlFor="nextLessonDate">موعد الحصة القادمة</Label>
              <Input
                id="nextLessonDate"
                type="date"
                value={formData.nextLessonDate}
                onChange={(e) => setFormData({ ...formData, nextLessonDate: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="homeworkAssigned"
                checked={formData.homeworkAssigned}
                onChange={(e) => setFormData({ ...formData, homeworkAssigned: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="homeworkAssigned" className="cursor-pointer">
                تم تكليف الطلاب بواجب منزلي
              </Label>
            </div>

            <div className="flex gap-2 justify-end pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit">
                تسجيل
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
