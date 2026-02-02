import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BookOpen, Plus } from 'lucide-react';
import LessonDialog from './LessonDialog';

interface Lesson {
  id: string;
  courseId: string;
  lessonNumber: number;
  title: string;
  description: string;
  content: string;
  objectives: string;
  durationMinutes: number;
  resources: string;
  homework: string;
}

interface CourseDetails {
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
  lessons: Lesson[];
}

interface CourseDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  courseId: string;
}

export default function CourseDetailsDialog({ open, onClose, courseId }: CourseDetailsDialogProps) {
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);

  useEffect(() => {
    if (open && courseId) {
      fetchCourseDetails();
    }
  }, [open, courseId]);

  const fetchCourseDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch(`https://refaq.online/backend/courses.php?id=${courseId}`);
      const data = await response.json();
      if (data.success) {
        setCourse(data.data);
      }
    } catch (error) {
      console.error('Error fetching course details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !course) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <div className="p-6 text-center">جاري التحميل...</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">{course.name}</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="info">معلومات الكورس</TabsTrigger>
              <TabsTrigger value="lessons">الدروس ({course.lessons.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">الوصف</h3>
                <p className="text-muted-foreground">{course.description || 'لا يوجد وصف'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-2">النوع</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    course.type === 'quran' 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {course.type === 'quran' ? 'قرآن' : 'تعليمي'}
                  </span>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">عدد الحصص</h3>
                  <p className="text-muted-foreground">{course.totalLessons}</p>
                </div>

                {course.durationWeeks && (
                  <div>
                    <h3 className="font-semibold mb-2">المدة</h3>
                    <p className="text-muted-foreground">{course.durationWeeks} أسبوع</p>
                  </div>
                )}

                {course.level && (
                  <div>
                    <h3 className="font-semibold mb-2">المستوى</h3>
                    <p className="text-muted-foreground">{course.level}</p>
                  </div>
                )}
              </div>

              {course.prerequisites && (
                <div>
                  <h3 className="font-semibold mb-2">المتطلبات السابقة</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">{course.prerequisites}</p>
                </div>
              )}

              {course.objectives && (
                <div>
                  <h3 className="font-semibold mb-2">الأهداف التعليمية</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">{course.objectives}</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="lessons" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">قائمة الدروس</h3>
                <Button size="sm" onClick={() => setLessonDialogOpen(true)}>
                  <Plus className="ml-2 h-4 w-4" />
                  إضافة درس
                </Button>
              </div>

              {course.lessons.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">لا توجد دروس حالياً</p>
                  <Button className="mt-4" size="sm" onClick={() => setLessonDialogOpen(true)}>
                    <Plus className="ml-2 h-4 w-4" />
                    إضافة أول درس
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {course.lessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="p-4 border rounded-lg hover:bg-accent transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-primary">
                              الدرس {lesson.lessonNumber}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              ({lesson.durationMinutes} دقيقة)
                            </span>
                          </div>
                          <h4 className="font-medium mb-1">{lesson.title}</h4>
                          {lesson.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {lesson.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <LessonDialog
        open={lessonDialogOpen}
        onClose={() => {
          setLessonDialogOpen(false);
          fetchCourseDetails();
        }}
        courseId={courseId}
        nextLessonNumber={course.lessons.length + 1}
      />
    </>
  );
}
