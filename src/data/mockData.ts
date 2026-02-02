// البيانات التجريبية للنظام

export interface Student {
  id: string;
  name: string;
  phone: string;
  parentPhone?: string;
  whatsapp?: string;
  status: 'active' | 'frozen' | 'archived';
  systemType: 'quran' | 'educational';
  teacherId: string;
  scheduleTime?: string;
  packageId: string;
  remainingSessions: number;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  teacherType: 'quran' | 'educational' | 'both'; // نوع المعلم
  hourlyRate: number;
  totalHours: number;
  walletBalance: number;
  status: 'active' | 'inactive';
}

export interface Group {
  id: string;
  name: string;
  teacherId: string;
  level: string;
  schedule: string;
  studentCount: number;
  maxStudents: number;
}

export interface Session {
  id: string;
  groupId: string;
  teacherId: string;
  date: string;
  time: string;
  duration: number; // بالدقائق
  status: 'scheduled' | 'completed' | 'cancelled';
  reportSubmitted: boolean;
  attendanceRecorded: boolean;
  zoomLink?: string; // رابط Zoom المرسل من المشرف
}

export interface Alert {
  id: string;
  type: 'payment' | 'report' | 'attendance' | 'subscription';
  message: string;
  severity: 'high' | 'medium' | 'low';
  targetRole: ('admin' | 'supervisor')[];
  createdAt: string;
  read: boolean;
}

export interface FinancialRecord {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  date: string;
}

// الطلاب
export const students: Student[] = [
  { id: '1', name: 'يوسف أحمد', phone: '01012345678', parentPhone: '01098765432', whatsapp: '01012345678', status: 'active', systemType: 'quran', teacherId: '4', scheduleTime: 'السبت 4:00 م', packageId: 'quran-12', remainingSessions: 10 },
  { id: '2', name: 'مريم محمد', phone: '01123456789', parentPhone: '01187654321', whatsapp: '01123456789', status: 'active', systemType: 'educational', teacherId: '1', scheduleTime: 'الأحد 6:00 م', packageId: 'edu-8', remainingSessions: 6 },
  { id: '3', name: 'عمر خالد', phone: '01234567890', parentPhone: '01276543210', whatsapp: '01234567890', status: 'frozen', systemType: 'quran', teacherId: '4', scheduleTime: 'الاثنين 4:00 م', packageId: 'quran-8', remainingSessions: 2 },
  { id: '4', name: 'فاطمة علي', phone: '01056789012', parentPhone: '01065432109', whatsapp: '01056789012', status: 'active', systemType: 'educational', teacherId: '2', scheduleTime: 'الثلاثاء 6:00 م', packageId: 'edu-12', remainingSessions: 12 },
  { id: '5', name: 'أحمد سعيد', phone: '01567890123', parentPhone: '01554321098', whatsapp: '01567890123', status: 'active', systemType: 'quran', teacherId: '3', scheduleTime: 'الأربعاء 4:00 م', packageId: 'quran-16', remainingSessions: 14 },
  { id: '6', name: 'نور الدين', phone: '01678901234', parentPhone: '01643210987', whatsapp: '01678901234', status: 'archived', systemType: 'educational', teacherId: '1', scheduleTime: 'الخميس 6:00 م', packageId: 'edu-8', remainingSessions: 0 },
  { id: '7', name: 'سلمى حسن', phone: '01789012345', parentPhone: '01732109876', whatsapp: '01789012345', status: 'active', systemType: 'quran', teacherId: '4', scheduleTime: 'السبت 6:00 م', packageId: 'quran-12', remainingSessions: 11 },
  { id: '8', name: 'كريم محمود', phone: '01890123456', parentPhone: '01821098765', whatsapp: '01890123456', status: 'active', systemType: 'educational', teacherId: '2', scheduleTime: 'الأحد 4:00 م', packageId: 'edu-16', remainingSessions: 15 },
];

// المعلمون
export const teachers: Teacher[] = [
  { id: '1', name: 'محمود علي', email: 'mahmoud@school.com', phone: '01011111111', specialization: 'رياضيات', teacherType: 'educational', hourlyRate: 100, totalHours: 120, walletBalance: 3500, status: 'active' },
  { id: '2', name: 'سمية أحمد', email: 'somaya@school.com', phone: '01022222222', specialization: 'لغة عربية', teacherType: 'educational', hourlyRate: 90, totalHours: 95, walletBalance: 2800, status: 'active' },
  { id: '3', name: 'حسام الدين', email: 'hossam@school.com', phone: '01033333333', specialization: 'علوم', teacherType: 'both', hourlyRate: 95, totalHours: 80, walletBalance: 2200, status: 'active' },
  { id: '4', name: 'منى السيد', email: 'mona@school.com', phone: '01044444444', specialization: 'لغة إنجليزية', teacherType: 'quran', hourlyRate: 110, totalHours: 105, walletBalance: 4100, status: 'active' },
];

// المجموعات
export const groups: Group[] = [
  { id: '1', name: 'رياضيات - المستوى الأول', teacherId: '1', level: 'الصف الأول الثانوي', schedule: 'السبت والثلاثاء 4:00 م', studentCount: 12, maxStudents: 15 },
  { id: '2', name: 'رياضيات - المستوى المتقدم', teacherId: '1', level: 'الصف الثالث الثانوي', schedule: 'الأحد والأربعاء 6:00 م', studentCount: 8, maxStudents: 10 },
  { id: '3', name: 'لغة عربية - الأدب', teacherId: '2', level: 'الصف الثاني الثانوي', schedule: 'السبت والاثنين 5:00 م', studentCount: 14, maxStudents: 15 },
  { id: '4', name: 'علوم - الفيزياء', teacherId: '3', level: 'الصف الأول الثانوي', schedule: 'الأحد والخميس 4:00 م', studentCount: 10, maxStudents: 12 },
];

// الحصص
export const sessions: Session[] = [
  { id: '1', groupId: '1', teacherId: '1', date: '2026-01-27', time: '16:00', duration: 90, status: 'scheduled', reportSubmitted: false, attendanceRecorded: false },
  { id: '2', groupId: '2', teacherId: '1', date: '2026-01-27', time: '18:00', duration: 90, status: 'scheduled', reportSubmitted: false, attendanceRecorded: false },
  { id: '3', groupId: '3', teacherId: '2', date: '2026-01-27', time: '17:00', duration: 90, status: 'scheduled', reportSubmitted: false, attendanceRecorded: false },
  { id: '4', groupId: '1', teacherId: '1', date: '2026-01-25', time: '16:00', duration: 90, status: 'completed', reportSubmitted: true, attendanceRecorded: true },
  { id: '5', groupId: '3', teacherId: '2', date: '2026-01-25', time: '17:00', duration: 90, status: 'completed', reportSubmitted: false, attendanceRecorded: true },
  { id: '6', groupId: '4', teacherId: '3', date: '2026-01-26', time: '16:00', duration: 90, status: 'completed', reportSubmitted: true, attendanceRecorded: true },
];

// التنبيهات
export const alerts: Alert[] = [
  { id: '1', type: 'payment', message: 'الطالب عمر خالد لديه مبلغ متأخر 700 ج.م', severity: 'high', targetRole: ['admin', 'supervisor'], createdAt: '2026-01-27T10:00:00', read: false },
  { id: '2', type: 'report', message: 'المعلمة سمية أحمد لم تقدم تقرير حصة 25 يناير', severity: 'high', targetRole: ['admin', 'supervisor'], createdAt: '2026-01-26T20:00:00', read: false },
  { id: '3', type: 'subscription', message: 'اشتراك الطالب كريم محمود ينتهي خلال 3 أيام', severity: 'medium', targetRole: ['admin', 'supervisor'], createdAt: '2026-01-22T09:00:00', read: true },
  { id: '4', type: 'attendance', message: 'الطالب أحمد سعيد تغيب 3 مرات متتالية', severity: 'medium', targetRole: ['admin', 'supervisor'], createdAt: '2026-01-20T15:00:00', read: true },
];

// السجلات المالية
export const financialRecords: FinancialRecord[] = [
  { id: '1', type: 'income', category: 'اشتراكات', amount: 4500, description: 'اشتراكات شهر يناير', date: '2026-01-15' },
  { id: '2', type: 'income', category: 'اشتراكات', amount: 3200, description: 'اشتراكات جديدة', date: '2026-01-20' },
  { id: '3', type: 'expense', category: 'رواتب المعلمين', amount: 8000, description: 'صرف رواتب يناير', date: '2026-01-25' },
  { id: '4', type: 'expense', category: 'مصاريف تشغيلية', amount: 1500, description: 'فواتير الكهرباء والمياه', date: '2026-01-10' },
  { id: '5', type: 'income', category: 'اشتراكات', amount: 2800, description: 'تجديد اشتراكات', date: '2026-01-22' },
];

// إحصائيات سريعة
export const stats = {
  totalStudents: students.length,
  activeStudents: students.filter(s => s.status === 'active').length,
  frozenStudents: students.filter(s => s.status === 'frozen').length,
  totalTeachers: teachers.length,
  activeTeachers: teachers.filter(t => t.status === 'active').length,
  totalGroups: groups.length,
  todaySessions: sessions.filter(s => s.date === '2026-01-27').length,
  dailyRevenue: 2500,
  monthlyRevenue: 45000,
  monthlyExpenses: 32000,
  netProfit: 13000,
  unpaidAmount: 0, // لم يعد مستخدماً في النظام الجديد
  pendingReports: sessions.filter(s => s.status === 'completed' && !s.reportSubmitted).length,
  totalRemainingSessions: students.reduce((sum, s) => sum + s.remainingSessions, 0),
};
