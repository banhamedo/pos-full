import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// استبدال البيانات الوهمية ببيانات حقيقية من الباك اند
import { Download, FileText, Users, GraduationCap, Calendar, TrendingUp, TrendingDown, Search, Eye, BarChart3, PieChart as PieChartIcon, Activity, Award, Clock, CheckCircle2, XCircle, AlertCircle, FileSpreadsheet } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';

// يتم جلب الحضور من الباك اند
// شكل العنصر: { week, present, absent, late }

// أداء المعلمين يُجلب من الباك اند (teacherPerfRows)

// التحليل المالي الشهري يُجلب من الباك اند (monthlyRows)

// تحليلات الأداء تُجلب من الباك اند (analytics)

// أنواع الاشتراكات تُجلب من الباك اند (analytics)

interface StudentReport {
  id: string;
  name: string;
  group: string;
  attendance: number;
  performance: string;
  sessionsCompleted: number;
  totalSessions: number;
  lastSession: string;
  teacher: string;
  notes: string;
}

// تقارير الطلاب تُجلب من الباك اند

export default function ReportsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedStudent, setSelectedStudent] = useState<StudentReport | null>(null);
  const [isStudentReportOpen, setIsStudentReportOpen] = useState(false);
  const { toast } = useToast();

  const API_URL = 'https://refaq.online/backend/reports.php';
  type Overview = {
    totalStudents: number;
    activeStudents: number;
    frozenStudents: number;
    totalTeachers: number;
    activeTeachers: number;
    todaySessions: number;
    monthSessions: number;
    monthlyRevenue: number;
    monthlyExpenses: number;
    netProfit: number;
  };
  type MonthlyRow = { month: string; revenue: number; expenses: number; profit: number };
  type TeacherPerf = { name: string; sessions: number; reports: number; rating: number | null };
  type AttendanceRow = { week: string; present: number; absent: number; late: number };
  type PieItem = { name: string; value: number; color?: string };

  const [overview, setOverview] = useState<Overview | null>(null);
  const [monthlyRows, setMonthlyRows] = useState<MonthlyRow[]>([]);
  const [teacherPerfRows, setTeacherPerfRows] = useState<TeacherPerf[]>([]);
  const reportRate = teacherPerfRows.length
    ? Math.round(
        (teacherPerfRows.reduce((a, t) => a + t.reports, 0) /
          Math.max(1, teacherPerfRows.reduce((a, t) => a + t.sessions, 0))) * 100
      )
    : 0;
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRow[]>([]);
  const [perfPie, setPerfPie] = useState<PieItem[]>([]);
  const [subsPie, setSubsPie] = useState<PieItem[]>([]);
  const [studentReportsData, setStudentReportsData] = useState<StudentReport[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [ov, mf, tp, att, an, sr] = await Promise.all([
          fetch(`${API_URL}?resource=overview`).then(r => r.json()).catch(() => null),
          fetch(`${API_URL}?resource=monthly_financial`).then(r => r.json()).catch(() => null),
          fetch(`${API_URL}?resource=teacher_performance`).then(r => r.json()).catch(() => null),
          fetch(`${API_URL}?resource=attendance_weekly`).then(r => r.json()).catch(() => null),
          fetch(`${API_URL}?resource=analytics`).then(r => r.json()).catch(() => null),
          fetch(`${API_URL}?resource=student_reports`).then(r => r.json()).catch(() => null),
        ]);
        if (ov?.success) setOverview(ov.data);
        if (mf?.success) setMonthlyRows(mf.data);
        if (tp?.success) setTeacherPerfRows(tp.data);
        if (att?.success) setAttendanceRows(att.data);
        if (an?.success) {
          const palette = ['#22c55e', '#3b82f6', '#eab308', '#ef4444', '#14b8a6', '#a855f7'];
          const perf = (an.data?.studentPerformance || []).map((it: any, idx: number) => ({ name: String(it.name), value: Number(it.value||0), color: palette[idx % palette.length] }));
          const subs = (an.data?.subscriptionTypes || []).map((it: any, idx: number) => ({ name: String(it.name), value: Number(it.value||0), color: palette[idx % palette.length] }));
          setPerfPie(perf);
          setSubsPie(subs);
        }
        if (sr?.success) setStudentReportsData(sr.data);
      } catch {}
    };
    fetchAll();
  }, []);

  const filteredStudentReports = studentReportsData.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // دالة تصدير Excel
  const exportToExcel = (data: any[], filename: string, sheetName: string) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    // تنسيق العرض
    const wscols = Object.keys(data[0] || {}).map(() => ({ wch: 20 }));
    ws['!cols'] = wscols;
    
    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  // دالة تصدير PDF باستخدام HTML (تدعم العربية)
  const exportToPDF = async (title: string, headers: string[], data: any[][], filename: string) => {
    try {
      // إنشاء عنصر HTML مؤقت
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      tempDiv.style.width = '1200px';
      tempDiv.style.padding = '40px';
      tempDiv.style.backgroundColor = 'white';
      tempDiv.style.fontFamily = 'Arial, sans-serif';
      tempDiv.style.direction = 'rtl';
      
      // إضافة العنوان
      const titleEl = document.createElement('h1');
      titleEl.textContent = title;
      titleEl.style.textAlign = 'center';
      titleEl.style.marginBottom = '20px';
      titleEl.style.fontSize = '28px';
      titleEl.style.fontWeight = 'bold';
      titleEl.style.color = '#14b8a6';
      tempDiv.appendChild(titleEl);
      
      // إضافة التاريخ
      const dateEl = document.createElement('p');
      dateEl.textContent = `التاريخ: ${new Date().toLocaleDateString('ar-EG')}`;
      dateEl.style.textAlign = 'right';
      dateEl.style.marginBottom = '20px';
      dateEl.style.fontSize = '14px';
      dateEl.style.color = '#666';
      tempDiv.appendChild(dateEl);
      
      // إنشاء الجدول
      const table = document.createElement('table');
      table.style.width = '100%';
      table.style.borderCollapse = 'collapse';
      table.style.marginTop = '20px';
      table.style.fontSize = '14px';
      
      // رأس الجدول
      const thead = document.createElement('thead');
      const headerRow = document.createElement('tr');
      headers.forEach(header => {
        const th = document.createElement('th');
        th.textContent = header;
        th.style.backgroundColor = '#14b8a6';
        th.style.color = 'white';
        th.style.padding = '12px';
        th.style.textAlign = 'right';
        th.style.border = '1px solid #ddd';
        th.style.fontWeight = 'bold';
        headerRow.appendChild(th);
      });
      thead.appendChild(headerRow);
      table.appendChild(thead);
      
      // جسم الجدول
      const tbody = document.createElement('tbody');
      data.forEach((row, index) => {
        const tr = document.createElement('tr');
        tr.style.backgroundColor = index % 2 === 0 ? '#f9f9f9' : 'white';
        row.forEach(cell => {
          const td = document.createElement('td');
          td.textContent = cell;
          td.style.padding = '10px';
          td.style.textAlign = 'right';
          td.style.border = '1px solid #ddd';
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      tempDiv.appendChild(table);
      
      // إضافة العنصر إلى الصفحة
      document.body.appendChild(tempDiv);
      
      // تحويل إلى صورة
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      // إزالة العنصر المؤقت
      document.body.removeChild(tempDiv);
      
      // إنشاء PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 0;
      
      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      pdf.save(`${filename}.pdf`);
    } catch (error) {
      console.error('PDF Export Error:', error);
      throw error;
    }
  };

  // دالة التصدير الرئيسية
  const handleExportReport = async (type: string, format: 'excel' | 'pdf' = 'excel') => {
    toast({
      title: "جاري التصدير",
      description: `جاري تصدير ${type} بصيغة ${format === 'excel' ? 'Excel' : 'PDF'}...`,
    });
    
    setTimeout(async () => {
      try {
        const date = new Date().toLocaleDateString('ar-EG').replace(/\//g, '-');
        
        if (type === 'جميع التقارير') {
          await exportFullReport(format, date);
        } else if (type === 'تقرير الحضور') {
          await exportAttendanceReport(format, date);
        } else if (type === 'تقرير أداء المعلمين') {
          await exportTeacherPerformanceReport(format, date);
        } else if (type === 'التحليل المالي') {
          await exportFinancialReport(format, date);
        } else if (type === 'تقارير الطلاب') {
          await exportStudentsReport(format, date);
        } else if (type.includes('تقرير') && selectedStudent) {
          await exportStudentReport(selectedStudent, format, date);
        }
        
        toast({
          title: "✅ تم التصدير بنجاح",
          description: `تم تصدير ${type} بصيغة ${format === 'excel' ? 'Excel' : 'PDF'} وحفظه على جهازك`,
        });
      } catch (error) {
        console.error('Export error:', error);
        toast({
          title: "❌ فشل التصدير",
          description: "حدث خطأ أثناء التصدير، يرجى المحاولة مرة أخرى",
          variant: "destructive",
        });
      }
    }, 1000);
  };

  // تصدير التقرير الشامل
  const exportFullReport = async (format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const wb = XLSX.utils.book_new();
      
      // ورقة الإحصائيات العامة
      const statsData = [
        { 'البيان': 'إجمالي الطلاب', 'القيمة': overview?.totalStudents ?? 0 },
        { 'البيان': 'الطلاب النشطون', 'القيمة': overview?.activeStudents ?? 0 },
        { 'البيان': 'الطلاب المجمدون', 'القيمة': overview?.frozenStudents ?? 0 },
        { 'البيان': 'إجمالي المعلمين', 'القيمة': overview?.totalTeachers ?? 0 },
        { 'البيان': 'المعلمون النشطون', 'القيمة': overview?.activeTeachers ?? 0 },
        { 'البيان': 'حصص اليوم', 'القيمة': overview?.todaySessions ?? 0 },
        { 'البيان': 'الإيرادات الشهرية', 'القيمة': `${(overview?.monthlyRevenue ?? 0).toLocaleString('ar-EG')} ج.م` },
        { 'البيان': 'المصروفات الشهرية', 'القيمة': `${(overview?.monthlyExpenses ?? 0).toLocaleString('ar-EG')} ج.م` },
        { 'البيان': 'صافي الربح', 'القيمة': `${(overview?.netProfit ?? 0).toLocaleString('ar-EG')} ج.م` },
      ];
      const ws1 = XLSX.utils.json_to_sheet(statsData);
      XLSX.utils.book_append_sheet(wb, ws1, 'الإحصائيات العامة');
      
      // ورقة الحضور
      const ws2 = XLSX.utils.json_to_sheet(attendanceRows.map(w => ({
        'الأسبوع': w.week,
        'نسبة الحضور': `${w.present}%`,
        'نسبة الغياب': `${w.absent}%`,
        'نسبة التأخير': `${w.late}%`,
      })));
      XLSX.utils.book_append_sheet(wb, ws2, 'الحضور');
      
      // ورقة أداء المعلمين (من الباك اند)
      const ws3 = XLSX.utils.json_to_sheet((teacherPerfRows.length ? teacherPerfRows : []).map(t => ({
        'الاسم': t.name,
        'عدد الحصص': t.sessions,
        'التقارير المقدمة': t.reports,
        'نسبة التقارير': `${t.sessions ? ((t.reports / t.sessions) * 100).toFixed(0) : '0'}%`,
        'التقييم': t.rating ?? '-',
      })));
      XLSX.utils.book_append_sheet(wb, ws3, 'أداء المعلمين');
      
      // ورقة التحليل المالي (من الباك اند)
      const ws4 = XLSX.utils.json_to_sheet((monthlyRows.length ? monthlyRows : []).map(m => ({
        'الشهر': m.month,
        'الإيرادات': `${m.revenue.toLocaleString('ar-EG')} ج.م`,
        'المصروفات': `${m.expenses.toLocaleString('ar-EG')} ج.م`,
        'الربح': `${m.profit.toLocaleString('ar-EG')} ج.م`,
      })));
      XLSX.utils.book_append_sheet(wb, ws4, 'التحليل المالي');
      
      // ورقة تقارير الطلاب
      const ws5 = XLSX.utils.json_to_sheet(studentReportsData.map(s => ({
        'الاسم': s.name,
        'المجموعة': s.group,
        'المعلم': s.teacher,
        'نسبة الحضور': `${s.attendance}%`,
        'الأداء': s.performance,
        'الحصص المكتملة': `${s.sessionsCompleted}/${s.totalSessions}`,
        'آخر حصة': s.lastSession,
        'الملاحظات': s.notes,
      })));
      XLSX.utils.book_append_sheet(wb, ws5, 'تقارير الطلاب');
      
      XLSX.writeFile(wb, `تقرير_شامل_${date}.xlsx`);
    } else {
      // PDF - استخدام HTML
      const headers = ['البيان', 'القيمة'];
      const data = [
        ['إجمالي الطلاب', String(overview?.totalStudents ?? 0)],
        ['الطلاب النشطون', String(overview?.activeStudents ?? 0)],
        ['إجمالي المعلمين', String(overview?.totalTeachers ?? 0)],
        ['الإيرادات الشهرية', `${(overview?.monthlyRevenue ?? 0).toLocaleString('ar-EG')} ج.م`],
        ['صافي الربح', `${(overview?.netProfit ?? 0).toLocaleString('ar-EG')} ج.م`],
      ];
      await exportToPDF('التقرير الشامل - تحليل شامل', headers, data, `تقرير_شامل_${date}`);
    }
  };

  // تصدير تقرير الحضور
  const exportAttendanceReport = async (format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const data = attendanceRows.map(w => ({
        'الأسبوع': w.week,
        'نسبة الحضور': `${w.present}%`,
        'نسبة الغياب': `${w.absent}%`,
        'نسبة التأخير': `${w.late}%`,
      }));
      exportToExcel(data, `تقرير_الحضور_${date}`, 'الحضور');
    } else {
      const headers = ['الأسبوع', 'نسبة الحضور', 'نسبة الغياب', 'نسبة التأخير'];
      const data = attendanceRows.map(w => [w.week, `${w.present}%`, `${w.absent}%`, `${w.late}%`]);
      await exportToPDF('تقرير الحضور الأسبوعي', headers, data, `تقرير_الحضور_${date}`);
    }
  };

  // تصدير تقرير أداء المعلمين
  const exportTeacherPerformanceReport = async (format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const data = (teacherPerfRows.length ? teacherPerfRows : []).map(t => ({
        'الاسم': t.name,
        'عدد الحصص': t.sessions,
        'التقارير المقدمة': t.reports,
        'نسبة التقارير': `${t.sessions ? ((t.reports / t.sessions) * 100).toFixed(0) : '0'}%`,
        'التقييم': t.rating ?? '-',
      }));
      exportToExcel(data, `تقرير_أداء_المعلمين_${date}`, 'أداء المعلمين');
    } else {
      const headers = ['الاسم', 'عدد الحصص', 'التقارير المقدمة', 'نسبة التقارير', 'التقييم'];
      const data = (teacherPerfRows.length ? teacherPerfRows : []).map(t => [
        t.name,
        String(t.sessions),
        String(t.reports),
        `${t.sessions ? ((t.reports / t.sessions) * 100).toFixed(0) : '0'}%`,
        String(t.rating ?? '-')
      ]);
      await exportToPDF('تقرير أداء المعلمين', headers, data, `تقرير_أداء_المعلمين_${date}`);
    }
  };

  // تصدير التحليل المالي
  const exportFinancialReport = async (format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const data = (monthlyRows.length ? monthlyRows : []).map(m => ({
        'الشهر': m.month,
        'الإيرادات': `${m.revenue.toLocaleString('ar-EG')} ج.م`,
        'المصروفات': `${m.expenses.toLocaleString('ar-EG')} ج.م`,
        'الربح': `${m.profit.toLocaleString('ar-EG')} ج.م`,
      }));
      exportToExcel(data, `التحليل_المالي_${date}`, 'التحليل المالي');
    } else {
      const headers = ['الشهر', 'الإيرادات', 'المصروفات', 'الربح'];
      const data = (monthlyRows.length ? monthlyRows : []).map(m => [
        m.month,
        `${m.revenue.toLocaleString('ar-EG')} ج.م`,
        `${m.expenses.toLocaleString('ar-EG')} ج.م`,
        `${m.profit.toLocaleString('ar-EG')} ج.م`
      ]);
      await exportToPDF('التحليل المالي الشهري', headers, data, `التحليل_المالي_${date}`);
    }
  };

  // تصدير تقارير الطلاب
  const exportStudentsReport = async (format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const data = studentReportsData.map(s => ({
        'الاسم': s.name,
        'المجموعة': s.group,
        'المعلم': s.teacher,
        'نسبة الحضور': `${s.attendance}%`,
        'الأداء': s.performance,
        'الحصص المكتملة': `${s.sessionsCompleted}/${s.totalSessions}`,
        'آخر حصة': s.lastSession,
        'الملاحظات': s.notes,
      }));
      exportToExcel(data, `تقارير_الطلاب_${date}`, 'تقارير الطلاب');
    } else {
      const headers = ['الاسم', 'المجموعة', 'المعلم', 'نسبة الحضور', 'الأداء', 'الحصص'];
      const data = studentReportsData.map(s => [
        s.name,
        s.group,
        s.teacher,
        `${s.attendance}%`,
        s.performance,
        `${s.sessionsCompleted}/${s.totalSessions}`
      ]);
      await exportToPDF('تقارير الطلاب التفصيلية', headers, data, `تقارير_الطلاب_${date}`);
    }
  };

  // تصدير تقرير طالب محدد
  const exportStudentReport = async (student: StudentReport, format: 'excel' | 'pdf', date: string) => {
    if (format === 'excel') {
      const data = [
        { 'البيان': 'الاسم', 'القيمة': student.name },
        { 'البيان': 'المجموعة', 'القيمة': student.group },
        { 'البيان': 'المعلم', 'القيمة': student.teacher },
        { 'البيان': 'نسبة الحضور', 'القيمة': `${student.attendance}%` },
        { 'البيان': 'الأداء', 'القيمة': student.performance },
        { 'البيان': 'الحصص المكتملة', 'القيمة': `${student.sessionsCompleted}/${student.totalSessions}` },
        { 'البيان': 'آخر حصة', 'القيمة': student.lastSession },
        { 'البيان': 'الملاحظات', 'القيمة': student.notes },
      ];
      exportToExcel(data, `تقرير_${student.name.replace(/\s/g, '_')}_${date}`, 'تقرير الطالب');
    } else {
      const headers = ['البيان', 'القيمة'];
      const data = [
        ['الاسم', student.name],
        ['المجموعة', student.group],
        ['المعلم', student.teacher],
        ['نسبة الحضور', `${student.attendance}%`],
        ['الأداء', student.performance],
        ['الحصص المكتملة', `${student.sessionsCompleted}/${student.totalSessions}`],
        ['آخر حصة', student.lastSession],
        ['الملاحظات', student.notes],
      ];
      await exportToPDF(`تقرير الطالب: ${student.name}`, headers, data, `تقرير_${student.name.replace(/\s/g, '_')}_${date}`);
    }
  };

  const handleViewStudentReport = (student: StudentReport) => {
    setSelectedStudent(student);
    setIsStudentReportOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-2xl border-2 border-primary/30 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50"></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black text-foreground mb-2 tracking-tight">التقارير والإحصائيات</h1>
            <p className="text-muted-foreground font-medium">تحليل شامل للبيانات والأداء</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-[180px] h-12 font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">هذا الأسبوع</SelectItem>
                <SelectItem value="month">هذا الشهر</SelectItem>
                <SelectItem value="quarter">هذا الربع</SelectItem>
                <SelectItem value="year">هذا العام</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              className="gap-2 px-6 py-6 text-lg font-bold bg-success hover:bg-success/90 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
              onClick={() => handleExportReport('جميع التقارير', 'excel')}
            >
              <FileSpreadsheet className="h-5 w-5" />
              Excel
            </Button>
            <Button 
              className="gap-2 px-6 py-6 text-lg font-bold bg-destructive hover:bg-destructive/90 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
              onClick={() => handleExportReport('جميع التقارير', 'pdf')}
            >
              <Download className="h-5 w-5" />
              PDF
            </Button>
          </div>
        </div>
      </div>

      {/* ملخص سريع */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all hover:shadow-2xl hover:-translate-y-1">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary to-primary/70"></div>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
              <Badge className="bg-primary/10 text-primary border-primary/30 font-black">
                نشطون: {overview ? overview.activeStudents : 0}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-bold mb-1">إجمالي الطلاب</p>
            <p className="text-4xl font-black text-foreground">{overview ? overview.totalStudents : 0}</p>
            <p className="text-xs text-muted-foreground mt-2">مقارنة بالشهر الماضي</p>
          </CardContent>
        </Card>
        
        <Card className="relative overflow-hidden border-2 border-border/50 hover:border-success/50 transition-all hover:shadow-2xl hover:-translate-y-1">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-success to-success/70"></div>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-success/20 to-success/10 shadow-lg">
                <Users className="h-8 w-8 text-success" />
              </div>
              <Badge className="bg-success/10 text-success border-success/30 font-black">
                نشطون: {overview ? overview.activeTeachers : 0}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-bold mb-1">إجمالي المعلمين</p>
            <p className="text-4xl font-black text-foreground">{overview ? overview.totalTeachers : 0}</p>
            <p className="text-xs text-muted-foreground mt-2">معلم نشط</p>
          </CardContent>
        </Card>
        
        <Card className="relative overflow-hidden border-2 border-border/50 hover:border-info/50 transition-all hover:shadow-2xl hover:-translate-y-1">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-info to-info/70"></div>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-info/20 to-info/10 shadow-lg">
                <Calendar className="h-8 w-8 text-info" />
              </div>
              <Badge className="bg-info/10 text-info border-info/30 font-black">
                اليوم: {overview ? overview.todaySessions : 0}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-bold mb-1">الحصص هذا الشهر</p>
            <p className="text-4xl font-black text-foreground">{overview ? overview.monthSessions : 0}</p>
            <p className="text-xs text-muted-foreground mt-2">حصة مكتملة</p>
          </CardContent>
        </Card>
        
        <Card className="relative overflow-hidden border-2 border-border/50 hover:border-warning/50 transition-all hover:shadow-2xl hover:-translate-y-1">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-warning to-warning/70"></div>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-warning/20 to-warning/10 shadow-lg">
                <FileText className="h-8 w-8 text-warning" />
              </div>
              <Badge className="bg-warning/10 text-warning border-warning/30 font-black">
                {reportRate}%
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-bold mb-1">نسبة التقارير</p>
            <p className="text-4xl font-black text-foreground">{reportRate}%</p>
            <p className="text-xs text-muted-foreground mt-2">من إجمالي الحصص</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="attendance" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 h-auto p-2 bg-muted/50">
          <TabsTrigger value="attendance" className="gap-2 py-3 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <BarChart3 className="h-4 w-4" />
            الحضور
          </TabsTrigger>
          <TabsTrigger value="performance" className="gap-2 py-3 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Activity className="h-4 w-4" />
            أداء المعلمين
          </TabsTrigger>
          <TabsTrigger value="financial" className="gap-2 py-3 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <TrendingUp className="h-4 w-4" />
            التحليل المالي
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2 py-3 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <PieChartIcon className="h-4 w-4" />
            التحليلات
          </TabsTrigger>
          <TabsTrigger value="students" className="gap-2 py-3 font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <GraduationCap className="h-4 w-4" />
            تقارير الطلاب
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="attendance" className="mt-4">
          <Card className="shadow-glow border-2 border-border/50 animate-fade-in">
            <CardHeader className="glass-effect border-b-2 border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <BarChart3 className="h-6 w-6 text-primary" />
                  نسبة الحضور الأسبوعية
                </CardTitle>
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-success/10 hover:text-success hover:border-success"
                    onClick={() => handleExportReport('تقرير الحضور', 'excel')}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                    onClick={() => handleExportReport('تقرير الحضور', 'pdf')}
                  >
                    <Download className="h-4 w-4" />
                    PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceRows}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="week" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        direction: 'rtl',
                      }}
                    />
                    <Bar dataKey="present" name="حضور" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absent" name="غياب" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="performance" className="mt-4">
          <Card className="shadow-glow border-2 border-border/50 animate-fade-in">
            <CardHeader className="glass-effect border-b-2 border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <Activity className="h-6 w-6 text-success" />
                  أداء المعلمين (الحصص والتقارير)
                </CardTitle>
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-success/10 hover:text-success hover:border-success"
                    onClick={() => handleExportReport('تقرير أداء المعلمين', 'excel')}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                    onClick={() => handleExportReport('تقرير أداء المعلمين', 'pdf')}
                  >
                    <Download className="h-4 w-4" />
                    PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teacherPerfRows} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis type="number" className="text-xs" />
                    <YAxis dataKey="name" type="category" className="text-xs" width={120} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        direction: 'rtl',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="sessions" name="الحصص" fill="hsl(174, 62%, 47%)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="reports" name="التقارير" fill="hsl(199, 89%, 48%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              {/* جدول تفصيلي */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {teacherPerfRows.map((teacher, index) => (
                  <div
                    key={index}
                    className="p-5 rounded-xl glass-effect border-2 border-border/50 hover:border-primary/30 transition-all duration-300 hover-lift"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                          <Users className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-lg">{teacher.name}</p>
                          <p className="text-sm text-muted-foreground">معلم</p>
                        </div>
                      </div>
                      <Badge className="bg-warning/20 text-warning border-warning/40 font-black text-lg px-4 py-2">
                        ⭐ {teacher.rating}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                        <p className="text-xs text-muted-foreground mb-1">الحصص</p>
                        <p className="text-2xl font-black text-primary">{teacher.sessions}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                        <p className="text-xs text-muted-foreground mb-1">التقارير</p>
                        <p className="text-2xl font-black text-success">{teacher.reports}</p>
                      </div>
                    </div>
                    
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-muted-foreground font-bold">نسبة التقارير</span>
                        <span className="font-black">{(teacher.sessions ? ((teacher.reports / teacher.sessions) * 100).toFixed(0) : '0')}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-primary to-success h-2 rounded-full transition-all"
                          style={{ width: `${teacher.sessions ? ((teacher.reports / teacher.sessions) * 100) : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="financial" className="mt-4">
          <Card className="shadow-xl border-2 border-border/50">
            <CardHeader className="bg-gradient-to-r from-success/10 to-transparent border-b-2 border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <TrendingUp className="h-6 w-6 text-success" />
                  التحليل المالي الشهري
                </CardTitle>
                <div className="flex gap-2">
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-success/10 hover:text-success hover:border-success"
                    onClick={() => handleExportReport('التحليل المالي', 'excel')}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                  </Button>
                  <Button 
                    variant="outline"
                    size="sm"
                    className="gap-2 font-bold hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                    onClick={() => handleExportReport('التحليل المالي', 'pdf')}
                  >
                    <Download className="h-4 w-4" />
                    PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyRows}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        direction: 'rtl',
                      }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" name="الإيرادات" stroke="hsl(142, 76%, 36%)" fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="expenses" name="المصروفات" stroke="hsl(0, 84%, 60%)" fillOpacity={1} fill="url(#colorExpenses)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="analytics" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-xl border-2 border-border/50">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent border-b-2 border-border/50">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <Award className="h-6 w-6 text-primary" />
                  توزيع أداء الطلاب
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={perfPie}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {perfPie.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-xl border-2 border-border/50">
              <CardHeader className="bg-gradient-to-r from-success/10 to-transparent border-b-2 border-border/50">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <PieChartIcon className="h-6 w-6 text-success" />
                  توزيع أنواع الاشتراكات
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={subsPie}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {subsPie.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="students" className="mt-4">
          <Card className="shadow-xl border-2 border-border/50">
            <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent border-b-2 border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-black flex items-center gap-2">
                  <GraduationCap className="h-6 w-6 text-primary" />
                  تقارير الطلاب التفصيلية
                </CardTitle>
                <div className="flex items-center gap-3">
                  <div className="flex gap-2">
                    <Button 
                      variant="outline"
                      size="sm"
                      className="gap-2 font-bold hover:bg-success/10 hover:text-success hover:border-success"
                      onClick={() => handleExportReport('تقارير الطلاب', 'excel')}
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      Excel
                    </Button>
                    <Button 
                      variant="outline"
                      size="sm"
                      className="gap-2 font-bold hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                      onClick={() => handleExportReport('تقارير الطلاب', 'pdf')}
                    >
                      <Download className="h-4 w-4" />
                      PDF
                    </Button>
                  </div>
                  <div className="relative max-w-md">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      placeholder="بحث بالاسم أو المجموعة..."
                      className="pr-12 h-12 w-80"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 gap-4">
                {filteredStudentReports.map((student) => (
                  <div
                    key={student.id}
                    className="group relative p-6 rounded-xl border-2 border-border/50 bg-gradient-to-l from-muted/20 to-muted/40 hover:from-muted/40 hover:to-muted/60 transition-all duration-200 hover:shadow-xl"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-6 items-center">
                      {/* معلومات الطالب */}
                      <div className="md:col-span-2">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg">
                            <GraduationCap className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <p className="font-black text-foreground text-lg">{student.name}</p>
                            <p className="text-sm text-muted-foreground font-medium">{student.group}</p>
                            <p className="text-xs text-muted-foreground">المعلم: {student.teacher}</p>
                          </div>
                        </div>
                      </div>

                      {/* الحضور */}
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">نسبة الحضور</p>
                        <div className="flex items-center justify-center gap-2">
                          <div className={`p-2 rounded-lg ${
                            student.attendance >= 90 ? 'bg-success/10' :
                            student.attendance >= 75 ? 'bg-warning/10' :
                            'bg-destructive/10'
                          }`}>
                            {student.attendance >= 90 ? (
                              <CheckCircle2 className="h-5 w-5 text-success" />
                            ) : student.attendance >= 75 ? (
                              <AlertCircle className="h-5 w-5 text-warning" />
                            ) : (
                              <XCircle className="h-5 w-5 text-destructive" />
                            )}
                          </div>
                          <p className="text-2xl font-black">{student.attendance}%</p>
                        </div>
                      </div>

                      {/* الأداء */}
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">الأداء</p>
                        <Badge className={`font-black text-sm px-3 py-1 ${
                          student.performance === 'ممتاز' ? 'bg-success/10 text-success border-success/30' :
                          student.performance === 'جيد جداً' ? 'bg-primary/10 text-primary border-primary/30' :
                          student.performance === 'جيد' ? 'bg-warning/10 text-warning border-warning/30' :
                          'bg-destructive/10 text-destructive border-destructive/30'
                        }`}>
                          {student.performance}
                        </Badge>
                      </div>

                      {/* الحصص */}
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">الحصص المكتملة</p>
                        <p className="text-lg font-black">
                          {student.sessionsCompleted}/{student.totalSessions}
                        </p>
                        <div className="w-full bg-muted rounded-full h-2 mt-2">
                          <div 
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{ width: `${(student.sessionsCompleted / student.totalSessions) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* آخر حصة */}
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">آخر حصة</p>
                        <Badge variant="outline" className="font-bold">
                          <Clock className="h-3 w-3 ml-1" />
                          {student.lastSession}
                        </Badge>
                      </div>

                      {/* زر العرض */}
                      <div className="text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="font-bold hover:bg-primary/10 hover:text-primary hover:border-primary transition-all"
                          onClick={() => handleViewStudentReport(student)}
                        >
                          <Eye className="h-4 w-4 ml-1" />
                          عرض التفاصيل
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog تفاصيل تقرير الطالب */}
      <Dialog open={isStudentReportOpen} onOpenChange={setIsStudentReportOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">تقرير الطالب التفصيلي</DialogTitle>
            <DialogDescription>
              تقرير شامل عن أداء وحضور الطالب
            </DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-6 py-4">
              {/* معلومات أساسية */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/20">
                  <p className="text-sm text-muted-foreground mb-1">اسم الطالب</p>
                  <p className="font-black text-lg">{selectedStudent.name}</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-success/10 to-success/5 border-2 border-success/20">
                  <p className="text-sm text-muted-foreground mb-1">المجموعة</p>
                  <p className="font-black text-lg">{selectedStudent.group}</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-info/10 to-info/5 border-2 border-info/20">
                  <p className="text-sm text-muted-foreground mb-1">المعلم</p>
                  <p className="font-black text-lg">{selectedStudent.teacher}</p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-warning/10 to-warning/5 border-2 border-warning/20">
                  <p className="text-sm text-muted-foreground mb-1">آخر حصة</p>
                  <p className="font-black text-lg">{selectedStudent.lastSession}</p>
                </div>
              </div>

              {/* الإحصائيات */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-success/10 to-success/5 border-2 border-success/20">
                  <p className="text-sm text-muted-foreground mb-2">نسبة الحضور</p>
                  <p className="text-4xl font-black text-success">{selectedStudent.attendance}%</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/20">
                  <p className="text-sm text-muted-foreground mb-2">الأداء</p>
                  <p className="text-2xl font-black text-primary">{selectedStudent.performance}</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-info/10 to-info/5 border-2 border-info/20">
                  <p className="text-sm text-muted-foreground mb-2">الحصص</p>
                  <p className="text-2xl font-black text-info">{selectedStudent.sessionsCompleted}/{selectedStudent.totalSessions}</p>
                </div>
              </div>

              {/* الملاحظات */}
              <div className="p-6 rounded-xl bg-gradient-to-br from-muted/40 to-muted/20 border-2 border-border/50">
                <p className="text-sm text-muted-foreground font-bold mb-2">ملاحظات المعلم:</p>
                <p className="text-base text-foreground font-medium leading-relaxed">{selectedStudent.notes}</p>
              </div>

              {/* أزرار */}
              <div className="flex items-center gap-3">
                <Button 
                  className="flex-1 gap-2 font-bold"
                  onClick={() => handleExportReport(`تقرير ${selectedStudent.name}`)}
                >
                  <Download className="h-4 w-4" />
                  تصدير التقرير
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 font-bold"
                  onClick={() => setIsStudentReportOpen(false)}
                >
                  إغلاق
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
