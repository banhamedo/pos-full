import { useState, useEffect } from 'react';
import { Plus, BookOpen, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import CourseDialog from '@/components/courses/CourseDialog';
import CourseDetailsDialog from '@/components/courses/CourseDetailsDialog';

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
  createdAt: string;
  updatedAt: string;
}

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await fetch('https://refaq.online/backend/courses.php');
      const data = await response.json();
      if (data.success) {
        setCourses(data.data);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الكورس؟')) return;

    try {
      const response = await fetch('https://refaq.online/backend/courses.php?action=delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await response.json();
      if (data.success) {
        fetchCourses();
      }
    } catch (error) {
      console.error('Error deleting course:', error);
    }
  };

  const handleEdit = (course: Course) => {
    setSelectedCourse(course);
    setDialogOpen(true);
  };

  const handleViewDetails = (course: Course) => {
    setSelectedCourse(course);
    setDetailsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedCourse(null);
    fetchCourses();
  };

  if (loading) {
    return <div className="p-6">جاري التحميل...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">إدارة الكورسات</h1>
          <p className="text-muted-foreground mt-1">إضافة وإدارة المسارات التعليمية</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="ml-2 h-4 w-4" />
          إضافة كورس جديد
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((course) => (
          <Card key={course.id} className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  course.type === 'quran' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                }`}>
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{course.name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    course.type === 'quran' 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {course.type === 'quran' ? 'قرآن' : 'تعليمي'}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
              {course.description || 'لا يوجد وصف'}
            </p>

            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">عدد الحصص:</span>
                <span className="font-medium">{course.totalLessons}</span>
              </div>
              {course.durationWeeks && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">المدة:</span>
                  <span className="font-medium">{course.durationWeeks} أسبوع</span>
                </div>
              )}
              {course.level && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">المستوى:</span>
                  <span className="font-medium">{course.level}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => handleViewDetails(course)}
              >
                <Eye className="ml-2 h-4 w-4" />
                عرض
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleEdit(course)}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDelete(course.id)}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {courses.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">لا توجد كورسات حالياً</p>
          <Button className="mt-4" onClick={() => setDialogOpen(true)}>
            <Plus className="ml-2 h-4 w-4" />
            إضافة أول كورس
          </Button>
        </div>
      )}

      <CourseDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        course={selectedCourse}
      />

      <CourseDetailsDialog
        open={detailsDialogOpen}
        onClose={() => {
          setDetailsDialogOpen(false);
          setSelectedCourse(null);
        }}
        courseId={selectedCourse?.id || ''}
      />
    </div>
  );
}
