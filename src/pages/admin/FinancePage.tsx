import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { teachers } from '@/data/mockData';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Download,
  ArrowUpCircle,
  ArrowDownCircle,
  Users,
  FileText,
  CreditCard,
  Minus,
  PiggyBank,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const monthlyData = [
  { month: 'سبتمبر', income: 35000, expense: 26000 },
  { month: 'أكتوبر', income: 40000, expense: 29000 },
  { month: 'نوفمبر', income: 38000, expense: 28000 },
  { month: 'ديسمبر', income: 42000, expense: 30000 },
  { month: 'يناير', income: 45000, expense: 32000 },
];

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  date: string;
  person?: string;
}

interface Vault {
  id: string;
  name: string;
  balance: number;
  description: string;
}

interface Supervisor {
  id: string;
  name: string;
  role: string;
  monthlySalary: number;
  paidAmount: number;
  remainingAmount: number;
}

export default function FinancePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [vaults, setVaults] = useState<Vault[]>([
    { id: '1', name: 'الخزنة الرئيسية', balance: 45000, description: 'الخزنة الأساسية للمركز' },
    { id: '2', name: 'خزنة الطوارئ', balance: 15000, description: 'خزنة احتياطية للطوارئ' },
  ]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([
    { id: '1', name: 'أحمد محمود', role: 'مشرف عام', monthlySalary: 5000, paidAmount: 3000, remainingAmount: 2000 },
    { id: '2', name: 'سارة علي', role: 'مشرفة أكاديمية', monthlySalary: 4500, paidAmount: 4500, remainingAmount: 0 },
    { id: '3', name: 'محمد حسن', role: 'مشرف إداري', monthlySalary: 4000, paidAmount: 2000, remainingAmount: 2000 },
  ]);
  const [isAddVaultOpen, setIsAddVaultOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddDepositOpen, setIsAddDepositOpen] = useState(false);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [isPayTeacherOpen, setIsPayTeacherOpen] = useState(false);
  const [isPaySupervisorOpen, setIsPaySupervisorOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isTeacherBalancesOpen, setIsTeacherBalancesOpen] = useState(false);
  const [isSupervisorBalancesOpen, setIsSupervisorBalancesOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [selectedSupervisor, setSelectedSupervisor] = useState<Supervisor | null>(null);
  const [expenseCategories, setExpenseCategories] = useState<string[]>([
    'رواتب المعلمين',
    'رواتب المشرفين',
    'رواتب الإداريين',
    'إيجار',
    'كهرباء',
    'مياه',
    'إنترنت',
    'صيانة',
    'قرطاسية',
    'مواصلات',
    'إعلانات وتسويق',
    'إعداد محتوى',
    'مصاريف تشغيلية',
    'مصاريف أخرى',
  ]);
  const [incomeCategories, setIncomeCategories] = useState<string[]>([
    'اشتراكات',
    'تبرعات',
    'مبيعات مواد تعليمية',
    'إيرادات أخرى',
  ]);
  const [isAddingCustomExpenseCategory, setIsAddingCustomExpenseCategory] = useState(false);
  const [newExpenseCategory, setNewExpenseCategory] = useState('');
  const [isAddingCustomIncomeCategory, setIsAddingCustomIncomeCategory] = useState(false);
  const [newIncomeCategory, setNewIncomeCategory] = useState('');
  const [vaultForm, setVaultForm] = useState({
    name: '',
    balance: 0,
    description: '',
  });
  const [expenseForm, setExpenseForm] = useState({
    category: '',
    description: '',
    amount: 0,
    vaultId: '',
  });
  const [depositForm, setDepositForm] = useState({
    description: '',
    amount: 0,
    vaultId: '',
    source: '',
    studentId: '', // إضافة معرف الطالب
    category: '', // إضافة تصنيف الإيداع
  });
  const [depositStudentSearch, setDepositStudentSearch] = useState('');
  const [transactionForm, setTransactionForm] = useState({
    type: 'income' as 'income' | 'expense',
    category: '',
    description: '',
    amount: 0,
    person: '',
  });
  const [paymentAmount, setPaymentAmount] = useState(0);
  const { toast } = useToast();
  const API_URL = 'https://refaq.online/backend/finance.php';
  type FinanceStats = { monthlyRevenue: number; monthlyExpenses: number; netProfit: number; unpaidAmount: number };
  const [statsData, setStatsData] = useState<FinanceStats>({ monthlyRevenue: 0, monthlyExpenses: 0, netProfit: 0, unpaidAmount: 0 });
  type TeacherBalance = { id: string; name: string; hourlyRate: number | null; earnedThisMonth: number; paidThisMonth: number; dueThisMonth: number };
  type SupervisorBalance = { id: string; name: string; salary: number; paidThisMonth: number; dueThisMonth: number };
  const [teacherBalances, setTeacherBalances] = useState<TeacherBalance[]>([]);
  const [supervisorBalances, setSupervisorBalances] = useState<SupervisorBalance[]>([]);

  const fetchVaults = async () => {
    try {
      const res = await fetch(`${API_URL}?resource=vaults`);
      const data = await res.json();
      if (data?.success) setVaults(data.data);
    } catch (e) {
      // ignore initial load errors
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_URL}?resource=stats`);
      const data = await res.json();
      if (data?.success) setStatsData(data.data);
    } catch (e) {
      // ignore initial load errors
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${API_URL}?resource=transactions`);
      const data = await res.json();
      if (data?.success) setTransactions(data.data);
    } catch (e) {
      // ignore initial load errors
    }
  };

  const fetchTeacherBalances = async () => {
    try {
      const res = await fetch(`${API_URL}?resource=teacher_balances`);
      const data = await res.json();
      if (data?.success) setTeacherBalances(data.data);
    } catch (e) {}
  };

  const fetchSupervisorBalances = async () => {
    try {
      const res = await fetch(`${API_URL}?resource=supervisor_balances`);
      const data = await res.json();
      if (data?.success) setSupervisorBalances(data.data);
    } catch (e) {}
  };

  useEffect(() => {
    // Load initial data
    fetchVaults();
    fetchTransactions();
    fetchStats();
    fetchTeacherBalances();
    fetchSupervisorBalances();

    const fetchStudents = async () => {
      try {
        const res = await fetch('https://refaq.online/backend/students.php');
        const data = await res.json();
        if (res.ok && data?.success && Array.isArray(data.data)) {
          setStudentsList(data.data);
        } else {
          setStudentsList([]);
        }
      } catch (e) {
        setStudentsList([]);
      }
    };
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddVault = async () => {
    try {
      const res = await fetch(`${API_URL}?action=add_vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vaultForm),
      });
      const data = await res.json();
      if (data?.success) {
        setVaults([...vaults, data.data]);
        setIsAddVaultOpen(false);
        setVaultForm({ name: '', balance: 0, description: '' });
        toast({ title: 'تم إضافة الخزنة', description: `تم إضافة خزنة ${data.data?.name} بنجاح` });
      } else {
        toast({ title: 'فشل إضافة الخزنة', description: data?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleAddExpense = async () => {
    const vault = vaults.find(v => v.id === expenseForm.vaultId);
    if (!vault) return;
    let finalCategory = expenseForm.category;
    if (isAddingCustomExpenseCategory && newExpenseCategory.trim()) {
      finalCategory = newExpenseCategory.trim();
      if (!expenseCategories.includes(finalCategory)) setExpenseCategories([...expenseCategories, finalCategory]);
    }
    try {
      const res = await fetch(`${API_URL}?action=add_transaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'expense',
          category: finalCategory,
          description: `${expenseForm.description} (من ${vault.name})`,
          amount: expenseForm.amount,
          vaultId: Number(expenseForm.vaultId),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTransactions([data.data, ...transactions]);
        // الخادم حدّث رصيد الخزنة؛ نُحدثه محلياً أيضاً
        setVaults(vaults.map(v => v.id === expenseForm.vaultId ? { ...v, balance: v.balance - expenseForm.amount } : v));
        fetchStats();
        setIsAddExpenseOpen(false);
        setExpenseForm({ category: '', description: '', amount: 0, vaultId: '' });
        setIsAddingCustomExpenseCategory(false);
        setNewExpenseCategory('');
        toast({ title: 'تم إضافة المصروف', description: `تم صرف ${expenseForm.amount} ج.م من ${vault.name}` });
      } else {
        toast({ title: 'فشل إضافة المصروف', description: data?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleAddDeposit = async () => {
    const vault = vaults.find(v => v.id === depositForm.vaultId);
    if (!vault) return;
    try {
      const res = await fetch(`${API_URL}?action=add_transaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'income',
          category: depositForm.category || 'إيداع',
          description: `${depositForm.description} (إلى ${vault.name})`,
          amount: depositForm.amount,
          person: depositForm.source,
          vaultId: Number(depositForm.vaultId),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setTransactions([data.data, ...transactions]);
        setVaults(vaults.map(v => v.id === depositForm.vaultId ? { ...v, balance: v.balance + depositForm.amount } : v));
        fetchStats();
        setIsAddDepositOpen(false);
        setDepositForm({ description: '', amount: 0, vaultId: '', source: '', studentId: '', category: '' });
        setDepositStudentSearch('');
        toast({ title: 'تم إضافة الإيداع', description: `تم إيداع ${depositForm.amount} ج.م في ${vault.name}` });
      } else {
        toast({ title: 'فشل إضافة الإيداع', description: data?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleAddTransaction = async () => {
    try {
      const res = await fetch(`${API_URL}?action=add_transaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transactionForm),
      });
      const data = await res.json();
      if (data?.success) {
        setTransactions([data.data, ...transactions]);
        fetchStats();
        setIsAddTransactionOpen(false);
        setTransactionForm({ type: 'income', category: '', description: '', amount: 0, person: '' });
        setIsAddingCustomIncomeCategory(false);
        setNewIncomeCategory('');
        toast({ title: 'تم إضافة المعاملة', description: `تم إضافة ${data.data?.type === 'income' ? 'إيراد' : 'مصروف'} بقيمة ${data.data?.amount} ج.م` });
      } else {
        toast({ title: 'فشل إضافة المعاملة', description: data?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handlePayTeacher = () => {
    if (!selectedTeacher) return;
    const newTransaction: Transaction = {
      id: String(transactions.length + 1),
      type: 'expense',
      category: 'رواتب المعلمين',
      description: `صرف راتب ${selectedTeacher.name}`,
      amount: paymentAmount,
      date: new Date().toISOString(),
      person: selectedTeacher.name,
    };
    setTransactions([newTransaction, ...transactions]);
    setIsPayTeacherOpen(false);
    setSelectedTeacher(null);
    setPaymentAmount(0);
    toast({
      title: "تم صرف الراتب",
      description: `تم صرف ${paymentAmount} ج.م للمعلم ${selectedTeacher.name}`,
    });
  };

  const handlePaySupervisor = async () => {
    if (!selectedSupervisor) return;
    try {
      const res = await fetch(`${API_URL}?action=pay_supervisor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supervisorId: Number(selectedSupervisor.id),
          amount: paymentAmount,
          note: `صرف راتب ${selectedSupervisor.name}`,
          // يمكن إضافة اختيار الخزنة لاحقاً؛ الآن بدون ربط خزنة
        }),
      });
      const data = await res.json();
      if (data?.success) {
        // حدث المعاملات من الخادم لمعرفة العملية المسجلة
        await fetchTransactions();
        await fetchStats();
        // حدث بيانات المشرف محلياً (مازال نموذج وهمي في الواجهة)
        setSupervisors(supervisors.map(s => s.id === selectedSupervisor.id ? {
          ...s,
          paidAmount: s.paidAmount + paymentAmount,
          remainingAmount: s.remainingAmount - paymentAmount,
        } : s));
        setIsPaySupervisorOpen(false);
        setSelectedSupervisor(null);
        setPaymentAmount(0);
        toast({ title: 'تم صرف الراتب', description: `تم صرف ${paymentAmount} ج.م للمشرف ${selectedSupervisor.name}` });
      } else {
        toast({ title: 'فشل صرف الراتب', description: data?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const openPaySupervisorDialog = (supervisor: Supervisor) => {
    setSelectedSupervisor(supervisor);
    setPaymentAmount(supervisor.remainingAmount);
    setIsPaySupervisorOpen(true);
  };

  const openPayTeacherDialog = (teacher: any) => {
    setSelectedTeacher(teacher);
    setPaymentAmount(teacher.walletBalance);
    setIsPayTeacherOpen(true);
  };

  // دالة تصدير Excel
  const exportToExcel = () => {
    toast({
      title: "جاري التصدير",
      description: "جاري تصدير التقرير المالي بصيغة Excel...",
    });

    setTimeout(() => {
      const wb = XLSX.utils.book_new();
      
      // ورقة الخزنات
      const vaultsData = vaults.map(v => ({
        'اسم الخزنة': v.name,
        'الوصف': v.description,
        'الرصيد الحالي': `${v.balance.toLocaleString('ar-EG')} ج.م`,
      }));
      const ws1 = XLSX.utils.json_to_sheet(vaultsData);
      XLSX.utils.book_append_sheet(wb, ws1, 'الخزنات');
      
      // ورقة الإحصائيات
      const statsSheetData = [
        { 'البيان': 'إيرادات الشهر', 'القيمة': `${statsData.monthlyRevenue.toLocaleString('ar-EG')} ج.م` },
        { 'البيان': 'مصروفات الشهر', 'القيمة': `${statsData.monthlyExpenses.toLocaleString('ar-EG')} ج.م` },
        { 'البيان': 'صافي الربح', 'القيمة': `${statsData.netProfit.toLocaleString('ar-EG')} ج.م` },
        { 'البيان': 'إجمالي رصيد الخزنات', 'القيمة': `${vaults.reduce((sum, v) => sum + v.balance, 0).toLocaleString('ar-EG')} ج.م` },
      ];
      const ws2 = XLSX.utils.json_to_sheet(statsSheetData);
      XLSX.utils.book_append_sheet(wb, ws2, 'الإحصائيات');
      
      // ورقة المعاملات
      const transactionsData = transactions.map(t => ({
        'التاريخ': new Date(t.date).toLocaleDateString('ar-EG'),
        'النوع': t.type === 'income' ? 'إيراد' : 'مصروف',
        'الفئة': t.category,
        'الوصف': t.description,
        'الشخص': t.person || '-',
        'المبلغ': `${t.amount.toLocaleString('ar-EG')} ج.م`,
      }));
      const ws3 = XLSX.utils.json_to_sheet(transactionsData);
      XLSX.utils.book_append_sheet(wb, ws3, 'المعاملات');
      
      // ورقة كشف حساب المعلمين
      const teachersData = teachers.map(t => ({
        'الاسم': t.name,
        'التخصص': t.specialization,
        'عدد الساعات': t.totalHours,
        'سعر الساعة': `${t.hourlyRate} ج.م`,
        'الرصيد المستحق': `${t.walletBalance.toLocaleString('ar-EG')} ج.م`,
      }));
      const ws4 = XLSX.utils.json_to_sheet(teachersData);
      XLSX.utils.book_append_sheet(wb, ws4, 'كشف حساب المعلمين');
      
      // ورقة رواتب المشرفين
      const supervisorsData = supervisors.map(s => ({
        'الاسم': s.name,
        'الدور': s.role,
        'الراتب الشهري': `${s.monthlySalary.toLocaleString('ar-EG')} ج.م`,
        'المبلغ المدفوع': `${s.paidAmount.toLocaleString('ar-EG')} ج.م`,
        'المبلغ المتبقي': `${s.remainingAmount.toLocaleString('ar-EG')} ج.م`,
      }));
      const ws5 = XLSX.utils.json_to_sheet(supervisorsData);
      XLSX.utils.book_append_sheet(wb, ws5, 'رواتب المشرفين');
      
      const date = new Date().toLocaleDateString('ar-EG').replace(/\//g, '-');
      XLSX.writeFile(wb, `التقرير_المالي_الشامل_${date}.xlsx`);
      
      toast({
        title: "✅ تم التصدير بنجاح",
        description: "تم تصدير التقرير المالي بصيغة Excel وحفظه على جهازك",
      });
    }, 1000);
  };

  // دالة تصدير PDF
  const exportToPDF = async () => {
    toast({
      title: "جاري التصدير",
      description: "جاري تصدير التقرير المالي بصيغة PDF...",
    });

    setTimeout(async () => {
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
        
        // العنوان الرئيسي
        const titleEl = document.createElement('h1');
        titleEl.textContent = 'التقرير المالي الشامل';
        titleEl.style.textAlign = 'center';
        titleEl.style.marginBottom = '30px';
        titleEl.style.fontSize = '32px';
        titleEl.style.fontWeight = 'bold';
        titleEl.style.color = '#14b8a6';
        tempDiv.appendChild(titleEl);
        
        // التاريخ
        const dateEl = document.createElement('p');
        dateEl.textContent = `التاريخ: ${new Date().toLocaleDateString('ar-EG')}`;
        dateEl.style.textAlign = 'right';
        dateEl.style.marginBottom = '30px';
        dateEl.style.fontSize = '14px';
        dateEl.style.color = '#666';
        tempDiv.appendChild(dateEl);
        
        // قسم الإحصائيات
        const statsTitle = document.createElement('h2');
        statsTitle.textContent = 'الإحصائيات المالية';
        statsTitle.style.fontSize = '24px';
        statsTitle.style.fontWeight = 'bold';
        statsTitle.style.marginTop = '20px';
        statsTitle.style.marginBottom = '15px';
        statsTitle.style.color = '#14b8a6';
        tempDiv.appendChild(statsTitle);
        
        const statsTable = createTable(
          ['البيان', 'القيمة'],
          [
            ['إيرادات الشهر', `${statsData.monthlyRevenue.toLocaleString('ar-EG')} ج.م`],
            ['مصروفات الشهر', `${statsData.monthlyExpenses.toLocaleString('ar-EG')} ج.م`],
            ['صافي الربح', `${statsData.netProfit.toLocaleString('ar-EG')} ج.م`],
            ['إجمالي رصيد الخزنات', `${vaults.reduce((sum, v) => sum + v.balance, 0).toLocaleString('ar-EG')} ج.م`],
          ]
        );
        tempDiv.appendChild(statsTable);
        
        // قسم الخزنات
        const vaultsTitle = document.createElement('h2');
        vaultsTitle.textContent = 'الخزنات';
        vaultsTitle.style.fontSize = '24px';
        vaultsTitle.style.fontWeight = 'bold';
        vaultsTitle.style.marginTop = '30px';
        vaultsTitle.style.marginBottom = '15px';
        vaultsTitle.style.color = '#14b8a6';
        tempDiv.appendChild(vaultsTitle);
        
        const vaultsTable = createTable(
          ['اسم الخزنة', 'الوصف', 'الرصيد الحالي'],
          vaults.map(v => [v.name, v.description, `${v.balance.toLocaleString('ar-EG')} ج.م`])
        );
        tempDiv.appendChild(vaultsTable);
        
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
          orientation: 'portrait',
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
        
        const date = new Date().toLocaleDateString('ar-EG').replace(/\//g, '-');
        pdf.save(`التقرير_المالي_الشامل_${date}.pdf`);
        
        toast({
          title: "✅ تم التصدير بنجاح",
          description: "تم تصدير التقرير المالي بصيغة PDF وحفظه على جهازك",
        });
      } catch (error) {
        console.error('PDF Export Error:', error);
        toast({
          title: "❌ فشل التصدير",
          description: "حدث خطأ أثناء التصدير، يرجى المحاولة مرة أخرى",
          variant: "destructive",
        });
      }
    }, 1000);
  };

  // دالة مساعدة لإنشاء جدول HTML
  const createTable = (headers: string[], data: string[][]) => {
    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.marginTop = '10px';
    table.style.marginBottom = '20px';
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
    
    return table;
  };

  return (
    <div className="space-y-3 sm:space-y-4 md:space-y-6 animate-fade-in pb-4">
      {/* العنوان */}
      <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 p-3 sm:p-4 md:p-6 lg:p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 md:p-3 bg-white/20 rounded-lg sm:rounded-xl backdrop-blur-sm">
                <Wallet className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold truncate">الإدارة المالية (الخزنة)</h1>
                <p className="text-emerald-100 mt-0.5 sm:mt-1 text-xs sm:text-sm truncate">إدارة الخزنات والإيرادات والمصروفات</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              <Button 
                onClick={() => setIsAddVaultOpen(true)}
                className="gap-1.5 text-xs sm:text-sm bg-white text-emerald-600 hover:bg-emerald-50 h-9 sm:h-10"
              >
                <PiggyBank className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden xs:inline">إضافة</span> خزنة
              </Button>
              <Button 
                onClick={() => setIsAddDepositOpen(true)}
                className="gap-1.5 text-xs sm:text-sm bg-green-600 hover:bg-green-700 h-9 sm:h-10"
              >
                <ArrowUpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                إيداع
              </Button>
              <Button 
                onClick={() => setIsAddExpenseOpen(true)}
                className="gap-1.5 text-xs sm:text-sm bg-red-600 hover:bg-red-700 h-9 sm:h-10"
              >
                <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                مصروف
              </Button>
              <Button 
                onClick={() => setIsExportDialogOpen(true)}
                variant="outline"
                className="gap-1.5 text-xs sm:text-sm bg-white/10 border-white/30 hover:bg-white/20 text-white h-9 sm:h-10"
              >
                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">تصدير</span>
              </Button>
              <Button
                onClick={async () => { await fetchTeacherBalances(); setIsTeacherBalancesOpen(true); }}
                variant="secondary"
                className="gap-1.5 text-xs sm:text-sm h-9 sm:h-10"
              >
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                مستحقات المعلمين
              </Button>
              <Button
                onClick={async () => { await fetchSupervisorBalances(); setIsSupervisorBalancesOpen(true); }}
                variant="secondary"
                className="gap-1.5 text-xs sm:text-sm h-9 sm:h-10"
              >
                <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                مستحقات المشرفين
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 md:w-48 md:h-48 lg:w-64 lg:h-64 bg-cyan-400/20 rounded-full -mr-12 sm:-mr-16 md:-mr-24 lg:-mr-32 -mt-12 sm:-mt-16 md:-mt-24 lg:-mt-32"></div>
        <div className="absolute bottom-0 left-0 w-20 h-20 sm:w-24 sm:h-24 md:w-36 md:h-36 lg:w-48 lg:h-48 bg-emerald-400/20 rounded-full -ml-10 sm:-ml-12 md:-ml-18 lg:-ml-24 -mb-10 sm:-mb-12 md:-mb-18 lg:-mb-24"></div>
      </div>

      {/* بطاقات الخزنات */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 md:gap-4">
        {vaults.map((vault) => (
          <Card key={vault.id} className="border-0 shadow-lg bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
            <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <div className="p-2 sm:p-2.5 md:p-3 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg">
                  <PiggyBank className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-white" />
                </div>
              </div>
              <h3 className="font-bold text-sm sm:text-base md:text-lg mb-0.5 sm:mb-1 truncate">{vault.name}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3 line-clamp-1">{vault.description}</p>
              <div className="p-2.5 sm:p-3 md:p-4 rounded-lg sm:rounded-xl bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-800">
                <p className="text-xs text-muted-foreground mb-0.5 sm:mb-1">الرصيد الحالي</p>
                <p className="text-xl sm:text-2xl md:text-3xl font-bold text-emerald-600 truncate">{vault.balance.toLocaleString('ar-EG')}</p>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">جنيه مصري</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* الإحصائيات المالية */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 md:gap-3 lg:gap-4">
        <Card className="overflow-hidden border-0 border-l-4 border-l-success transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 shadow-md">
          <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground font-bold mb-1 truncate">إيرادات الشهر</p>
                <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-foreground truncate">
                  {statsData.monthlyRevenue.toLocaleString('ar-EG')}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">جنيه مصري</p>
              </div>
              <div className="p-2.5 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-success/20 to-success/10 shadow-lg self-end sm:self-auto">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-hidden border-0 border-l-4 border-l-destructive transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 shadow-md">
          <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground font-bold mb-1 truncate">مصروفات الشهر</p>
                <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-foreground truncate">
                  {statsData.monthlyExpenses.toLocaleString('ar-EG')}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">جنيه مصري</p>
              </div>
              <div className="p-2.5 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-destructive/20 to-destructive/10 shadow-lg self-end sm:self-auto">
                <TrendingDown className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-hidden border-0 border-l-4 border-l-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 shadow-md">
          <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground font-bold mb-1 truncate">صافي الربح</p>
                <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-success truncate">
                  {statsData.netProfit.toLocaleString('ar-EG')}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">جنيه مصري</p>
              </div>
              <div className="p-2.5 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-lg self-end sm:self-auto">
                <Wallet className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="overflow-hidden border-0 border-l-4 border-l-warning transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 shadow-md">
          <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground font-bold mb-1 truncate">المتأخرات</p>
                <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-warning truncate">
                  {statsData.unpaidAmount.toLocaleString('ar-EG')}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">جنيه مصري</p>
              </div>
              <div className="p-2.5 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-warning/20 to-warning/10 shadow-lg self-end sm:self-auto">
                <ArrowDownCircle className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7 lg:h-8 lg:w-8 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الرسم البياني */}
      <Card className="shadow-xl border-2 border-border/50">
        <CardHeader className="p-4 sm:p-5 md:p-6">
          <CardTitle className="text-lg sm:text-xl md:text-2xl font-black flex items-center gap-2">
            <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            <span className="hidden sm:inline">الإيرادات والمصروفات (آخر 5 شهور)</span>
            <span className="sm:hidden">الإيرادات والمصروفات</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-2 sm:p-4 md:p-6">
          <div className="h-[250px] sm:h-[300px] md:h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="month" className="text-xs sm:text-sm font-bold" />
                <YAxis className="text-xs sm:text-sm font-bold" tickFormatter={(v) => `${v/1000}ك`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '2px solid hsl(var(--border))',
                    borderRadius: '12px',
                    direction: 'rtl',
                    fontWeight: 'bold',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [`${value.toLocaleString('ar-EG')} ج.م`]}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="الإيرادات"
                  stroke="hsl(142, 76%, 36%)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorIncome)"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="المصروفات"
                  stroke="hsl(0, 84%, 60%)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorExpense)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="transactions" className="space-y-3 sm:space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1 gap-1 bg-muted/50">
          <TabsTrigger value="transactions" className="font-bold text-xs sm:text-sm py-2 sm:py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <span className="hidden xs:inline">المعاملات</span>
            <span className="xs:hidden">معاملات</span>
          </TabsTrigger>
          <TabsTrigger value="wallets" className="font-bold text-xs sm:text-sm py-2 sm:py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <span className="hidden xs:inline">كشف حساب المعلمين</span>
            <span className="xs:hidden">المعلمين</span>
          </TabsTrigger>
          <TabsTrigger value="supervisors" className="font-bold text-xs sm:text-sm py-2 sm:py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <span className="hidden xs:inline">رواتب المشرفين</span>
            <span className="xs:hidden">المشرفين</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="transactions" className="space-y-2 sm:space-y-3">
          <Card className="shadow-lg border-0">
            <CardContent className="p-2 sm:p-3 md:p-4 lg:p-6">
              <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                {transactions.map((record) => (
                  <div
                    key={record.id}
                    className="flex flex-col p-2.5 sm:p-3 md:p-4 rounded-lg sm:rounded-xl bg-gradient-to-l from-muted/20 to-muted/40 hover:from-muted/40 hover:to-muted/60 transition-all duration-200 border border-border/50 gap-2 sm:gap-2.5"
                  >
                    <div className="flex items-start gap-2 sm:gap-3">
                      <div className={`p-2 sm:p-2.5 rounded-lg flex-shrink-0 ${
                        record.type === 'income' 
                          ? 'bg-gradient-to-br from-success/20 to-success/10' 
                          : 'bg-gradient-to-br from-destructive/20 to-destructive/10'
                      }`}>
                        {record.type === 'income' ? (
                          <ArrowUpCircle className="h-4 w-4 sm:h-5 sm:w-5 text-success" />
                        ) : (
                          <ArrowDownCircle className="h-4 w-4 sm:h-5 sm:w-5 text-destructive" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-1">
                          <Badge className={`text-xs px-1.5 py-0.5 ${record.type === 'income' ? 'bg-success/10 text-success font-bold' : 'bg-destructive/10 text-destructive font-bold'}`}>
                            {record.type === 'income' ? 'إيراد' : 'مصروف'}
                          </Badge>
                          <Badge variant="outline" className="font-bold text-xs px-1.5 py-0.5 truncate max-w-[120px] sm:max-w-none">{record.category}</Badge>
                        </div>
                        <p className="font-bold text-xs sm:text-sm text-foreground line-clamp-2">{record.description}</p>
                        {record.person && (
                          <p className="text-xs text-muted-foreground font-medium mt-0.5 truncate">الشخص: {record.person}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/30">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">التاريخ:</span>
                        <span className="text-xs font-bold">{new Date(record.date).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' })}</span>
                      </div>
                      <div className="text-left">
                        <p className={`text-base sm:text-lg md:text-xl font-black ${record.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                          {record.type === 'income' ? '+' : '-'}{record.amount.toLocaleString('ar-EG')}
                        </p>
                        <p className="text-xs text-muted-foreground">ج.م</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="wallets" className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {teachers.map((teacher) => (
              <Card
                key={teacher.id}
                className="group relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
              >
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary to-primary/70"></div>

                <CardHeader className="pb-3 sm:pb-4 pt-4 sm:pt-6 p-3 sm:p-4 md:p-6">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 sm:p-3 rounded-xl shadow-lg bg-gradient-to-br from-primary/20 to-primary/10">
                      <Users className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base sm:text-lg md:text-xl font-black truncate">{teacher.name}</CardTitle>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">{teacher.specialization}</p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-4 md:p-6">
                  <div className="flex items-center justify-between p-2 sm:p-3 rounded-xl bg-muted/30">
                    <span className="text-xs sm:text-sm font-bold text-foreground">الساعات:</span>
                    <span className="text-xs sm:text-sm font-black">{teacher.totalHours} ساعة</span>
                  </div>

                  <div className="flex items-center justify-between p-2 sm:p-3 rounded-xl bg-muted/30">
                    <span className="text-xs sm:text-sm font-bold text-foreground">سعر الساعة:</span>
                    <span className="text-xs sm:text-sm font-black">{teacher.hourlyRate} ج.م</span>
                  </div>

                  <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 text-center">
                    <p className="text-xs text-muted-foreground mb-1">الرصيد المستحق</p>
                    <p className="text-2xl sm:text-3xl font-black text-primary">
                      {teacher.walletBalance.toLocaleString('ar-EG')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">جنيه مصري</p>
                  </div>

                  <Button 
                    className="w-full font-bold py-4 sm:py-5 md:py-6 shadow-lg hover:shadow-xl transition-all text-xs sm:text-sm"
                    onClick={() => openPayTeacherDialog(teacher)}
                  >
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 ml-2" />
                    صرف الراتب
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        {/* تبويب رواتب المشرفين */}
        <TabsContent value="supervisors" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {supervisors.map((supervisor) => (
              <Card
                key={supervisor.id}
                className="group relative overflow-hidden border-2 border-border/50 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2"
              >
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-cyan-500 to-blue-500"></div>

                <CardHeader className="pb-4 pt-6 p-4 sm:p-6">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="p-2 sm:p-3 rounded-xl shadow-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/10">
                      <Users className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-600" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-base sm:text-xl font-black">{supervisor.name}</CardTitle>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium">{supervisor.role}</p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6">
                  <div className="flex items-center justify-between p-2 sm:p-3 rounded-xl bg-muted/30">
                    <span className="text-xs sm:text-sm font-bold text-foreground">الراتب الشهري:</span>
                    <span className="text-xs sm:text-sm font-black">{supervisor.monthlySalary.toLocaleString('ar-EG')} ج.م</span>
                  </div>

                  <div className="flex items-center justify-between p-2 sm:p-3 rounded-xl bg-green-50 dark:bg-green-950/20">
                    <span className="text-xs sm:text-sm font-bold text-green-700 dark:text-green-300">المدفوع:</span>
                    <span className="text-xs sm:text-sm font-black text-green-600">{supervisor.paidAmount.toLocaleString('ar-EG')} ج.م</span>
                  </div>

                  <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/20 dark:to-blue-950/20 text-center border-2 border-cyan-200 dark:border-cyan-800">
                    <p className="text-xs text-muted-foreground mb-1">المتبقي</p>
                    <p className="text-2xl sm:text-3xl font-black text-cyan-600">
                      {supervisor.remainingAmount.toLocaleString('ar-EG')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">جنيه مصري</p>
                  </div>

                  <Button 
                    className="w-full font-bold py-4 sm:py-6 shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-xs sm:text-sm"
                    onClick={() => openPaySupervisorDialog(supervisor)}
                    disabled={supervisor.remainingAmount === 0}
                  >
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 ml-2" />
                    {supervisor.remainingAmount === 0 ? 'تم الصرف بالكامل' : 'صرف الراتب'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog إضافة خزنة */}
      <Dialog open={isAddVaultOpen} onOpenChange={setIsAddVaultOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <PiggyBank className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600" />
              إضافة خزنة جديدة
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              أدخل بيانات الخزنة الجديدة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="vaultName" className="font-bold text-xs sm:text-sm">اسم الخزنة</Label>
              <Input
                id="vaultName"
                placeholder="مثال: الخزنة الرئيسية"
                value={vaultForm.name}
                onChange={(e) => setVaultForm({ ...vaultForm, name: e.target.value })}
                className="text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vaultBalance" className="font-bold text-xs sm:text-sm">الرصيد الافتتاحي (جنيه)</Label>
              <Input
                id="vaultBalance"
                type="number"
                placeholder="0"
                value={vaultForm.balance}
                onChange={(e) => setVaultForm({ ...vaultForm, balance: Number(e.target.value) })}
                className="text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vaultDescription" className="font-bold text-xs sm:text-sm">الوصف</Label>
              <Input
                id="vaultDescription"
                placeholder="وصف الخزنة"
                value={vaultForm.description}
                onChange={(e) => setVaultForm({ ...vaultForm, description: e.target.value })}
                className="text-xs sm:text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddVaultOpen(false)} className="text-xs sm:text-sm">
              إلغاء
            </Button>
            <Button onClick={handleAddVault} disabled={!vaultForm.name} className="text-xs sm:text-sm">
              إضافة الخزنة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إضافة مصروف */}
      <Dialog open={isAddExpenseOpen} onOpenChange={setIsAddExpenseOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Minus className="h-5 w-5 sm:h-6 sm:w-6 text-red-600" />
              إضافة مصروف
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              تسجيل مصروف جديد من الخزنة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="expenseVault" className="font-bold text-xs sm:text-sm">الخزنة</Label>
              <Select value={expenseForm.vaultId} onValueChange={(value) => setExpenseForm({ ...expenseForm, vaultId: value })}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="اختر الخزنة" />
                </SelectTrigger>
                <SelectContent>
                  {vaults.map((vault) => (
                    <SelectItem key={vault.id} value={vault.id}>
                      {vault.name} (رصيد: {vault.balance.toLocaleString('ar-EG')} ج.م)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="expenseCategory" className="font-bold text-xs sm:text-sm">البند / التصنيف</Label>
              <Select
                value={isAddingCustomExpenseCategory ? 'custom' : expenseForm.category}
                onValueChange={(value) => {
                  if (value === 'custom') {
                    setIsAddingCustomExpenseCategory(true);
                    setExpenseForm({ ...expenseForm, category: '' });
                  } else {
                    setIsAddingCustomExpenseCategory(false);
                    setNewExpenseCategory('');
                    setExpenseForm({ ...expenseForm, category: value });
                  }
                }}
              >
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="اختر البند" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom" className="text-primary font-bold">
                    ➕ إضافة بند جديد
                  </SelectItem>
                </SelectContent>
              </Select>
              
              {isAddingCustomExpenseCategory && (
                <div className="space-y-2 mt-2 p-3 bg-muted/50 rounded-lg border-2 border-primary/20">
                  <Label htmlFor="newExpenseCategory" className="font-bold text-xs sm:text-sm text-primary">
                    اسم البند الجديد
                  </Label>
                  <Input
                    id="newExpenseCategory"
                    placeholder="مثال: صيانة - مواصلات - قرطاسية"
                    value={newExpenseCategory}
                    onChange={(e) => setNewExpenseCategory(e.target.value)}
                    className="text-xs sm:text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    سيتم إضافة هذا البند للقائمة ويمكن استخدامه لاحقاً
                  </p>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="expenseDescription" className="font-bold text-xs sm:text-sm">الوصف</Label>
              <Input
                id="expenseDescription"
                placeholder="وصف تفصيلي للمصروف"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                className="text-xs sm:text-sm"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="expenseAmount" className="font-bold text-xs sm:text-sm">المبلغ (جنيه)</Label>
              <Input
                id="expenseAmount"
                type="number"
                placeholder="0"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                className="text-xs sm:text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddExpenseOpen(false);
              setIsAddingCustomExpenseCategory(false);
              setNewExpenseCategory('');
            }} className="text-xs sm:text-sm">
              إلغاء
            </Button>
            <Button 
              onClick={handleAddExpense} 
              disabled={
                !expenseForm.vaultId || 
                !expenseForm.amount || 
                (!expenseForm.category && !newExpenseCategory.trim())
              } 
              className="text-xs sm:text-sm"
            >
              إضافة المصروف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إضافة إيداع */}
      <Dialog open={isAddDepositOpen} onOpenChange={setIsAddDepositOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <ArrowUpCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
              إضافة إيداع
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              تسجيل إيداع جديد في الخزنة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="depositVault" className="font-bold text-xs sm:text-sm">الخزنة</Label>
              <Select value={depositForm.vaultId} onValueChange={(value) => setDepositForm({ ...depositForm, vaultId: value })}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="اختر الخزنة" />
                </SelectTrigger>
                <SelectContent>
                  {vaults.map((vault) => (
                    <SelectItem key={vault.id} value={vault.id}>
                      {vault.name} (رصيد: {vault.balance.toLocaleString('ar-EG')} ج.م)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="depositCategory" className="font-bold text-xs sm:text-sm">التصنيف</Label>
              <Select value={depositForm.category} onValueChange={(value) => {
                setDepositForm({ ...depositForm, category: value });
                setDepositStudentSearch('');
                // إذا اختار اشتراكات الطلاب، نفرغ حقل المصدر
                if (value === 'اشتراكات الطلاب') {
                  setDepositForm({ ...depositForm, category: value, source: '', studentId: '' });
                }
              }}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="اختر التصنيف" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="اشتراكات الطلاب">اشتراكات الطلاب</SelectItem>
                  <SelectItem value="تبرعات">تبرعات</SelectItem>
                  <SelectItem value="مبيعات">مبيعات</SelectItem>
                  <SelectItem value="إيرادات أخرى">إيرادات أخرى</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {depositForm.category === 'اشتراكات الطلاب' && (
              <div className="space-y-2">
                <Label htmlFor="depositStudent" className="font-bold text-xs sm:text-sm">الطالب</Label>
                <Select value={depositForm.studentId} onValueChange={(value) => {
                  const student = studentsList.find(s => String(s.id) === String(value));
                  if (student) {
                    setDepositForm({ 
                      ...depositForm, 
                      studentId: value,
                      source: student.name,
                      description: `اشتراك ${student.name} - ${student.systemType === 'quran' ? 'قرآن' : 'تربوي'}`
                    });
                  }
                }}>
                  <SelectTrigger className="text-xs sm:text-sm">
                    <SelectValue placeholder="اختر الطالب" />
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2">
                      <Input
                        placeholder="بحث عن طالب..."
                        value={depositStudentSearch}
                        onChange={(e) => setDepositStudentSearch(e.target.value)}
                        className="h-9 text-xs sm:text-sm"
                      />
                    </div>
                    {studentsList
                      .filter(s => s.status === 'active')
                      .filter(s => {
                        const q = (depositStudentSearch || '').toLowerCase();
                        if (!q) return true;
                        const name = String(s.name || '').toLowerCase();
                        const phone = String((s.whatsapp || s.phone || '')).toLowerCase();
                        return name.includes(q) || phone.includes(q);
                      })
                      .map((student) => (
                      <SelectItem key={String(student.id)} value={String(student.id)}>
                        {student.name} - {student.systemType === 'quran' ? 'قرآن' : 'تربوي'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {depositForm.category !== 'اشتراكات الطلاب' && (
              <div className="space-y-2">
                <Label htmlFor="depositSource" className="font-bold text-xs sm:text-sm">المصدر</Label>
                <Input
                  id="depositSource"
                  placeholder="مثال: اسم المتبرع - جهة التبرع"
                  value={depositForm.source}
                  onChange={(e) => setDepositForm({ ...depositForm, source: e.target.value })}
                  className="text-xs sm:text-sm"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="depositDescription" className="font-bold text-xs sm:text-sm">الوصف</Label>
              <Input
                id="depositDescription"
                placeholder="وصف الإيداع"
                value={depositForm.description}
                onChange={(e) => setDepositForm({ ...depositForm, description: e.target.value })}
                className="text-xs sm:text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="depositAmount" className="font-bold text-xs sm:text-sm">المبلغ (جنيه)</Label>
              <Input
                id="depositAmount"
                type="number"
                placeholder="0"
                value={depositForm.amount}
                onChange={(e) => setDepositForm({ ...depositForm, amount: Number(e.target.value) })}
                className="text-xs sm:text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDepositOpen(false)} className="text-xs sm:text-sm">
              إلغاء
            </Button>
            <Button onClick={handleAddDeposit} disabled={!depositForm.vaultId || !depositForm.amount || !depositForm.category} className="text-xs sm:text-sm">
              إضافة الإيداع
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog إضافة معاملة */}
      <Dialog open={isAddTransactionOpen} onOpenChange={setIsAddTransactionOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">إضافة معاملة جديدة</DialogTitle>
            <DialogDescription>
              أدخل بيانات المعاملة المالية
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="type" className="font-bold">نوع المعاملة</Label>
              <Select value={transactionForm.type} onValueChange={(value: 'income' | 'expense') => setTransactionForm({ ...transactionForm, type: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">إيراد (من الطلاب)</SelectItem>
                  <SelectItem value="expense">مصروف (صرف)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category" className="font-bold">الفئة</Label>
              <Input
                id="category"
                placeholder={transactionForm.type === 'income' ? 'مثال: اشتراكات - رسوم إضافية' : 'مثال: رواتب - إيجار - مصروفات'}
                value={transactionForm.category}
                onChange={(e) => setTransactionForm({ ...transactionForm, category: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="font-bold">الوصف</Label>
              <Input
                id="description"
                placeholder="وصف المعاملة"
                value={transactionForm.description}
                onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="person" className="font-bold">الشخص (اختياري)</Label>
              <Input
                id="person"
                placeholder="اسم الطالب أو المعلم"
                value={transactionForm.person}
                onChange={(e) => setTransactionForm({ ...transactionForm, person: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount" className="font-bold">المبلغ (جنيه)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0"
                value={transactionForm.amount}
                onChange={(e) => setTransactionForm({ ...transactionForm, amount: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddTransactionOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleAddTransaction} disabled={!transactionForm.category || !transactionForm.amount}>
              إضافة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog صرف راتب معلم */}
      <Dialog open={isPayTeacherOpen} onOpenChange={setIsPayTeacherOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">صرف راتب المعلم</DialogTitle>
            <DialogDescription>
              صرف راتب للمعلم {selectedTeacher?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 rounded-xl bg-muted/50 space-y-2">
              <div className="flex justify-between">
                <span className="font-bold">المعلم:</span>
                <span>{selectedTeacher?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">الرصيد المستحق:</span>
                <span className="text-primary font-black">{selectedTeacher?.walletBalance.toLocaleString('ar-EG')} ج.م</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="paymentAmount" className="font-bold">المبلغ المراد صرفه</Label>
              <Input
                id="paymentAmount"
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPayTeacherOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handlePayTeacher} disabled={!paymentAmount || paymentAmount <= 0}>
              صرف الراتب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog صرف راتب مشرف */}
      <Dialog open={isPaySupervisorOpen} onOpenChange={setIsPaySupervisorOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 text-cyan-600" />
              صرف راتب المشرف
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              صرف راتب للمشرف {selectedSupervisor?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4 py-4">
            <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-950/20 dark:to-blue-950/20 space-y-2 border-2 border-cyan-200 dark:border-cyan-800">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="font-bold">المشرف:</span>
                <span>{selectedSupervisor?.name}</span>
              </div>
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="font-bold">الوظيفة:</span>
                <span>{selectedSupervisor?.role}</span>
              </div>
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="font-bold">الراتب الشهري:</span>
                <span className="font-black">{selectedSupervisor?.monthlySalary.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="font-bold">المدفوع:</span>
                <span className="text-green-600 font-black">{selectedSupervisor?.paidAmount.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <div className="flex justify-between text-sm sm:text-base pt-2 border-t-2 border-cyan-300 dark:border-cyan-700">
                <span className="font-bold">المتبقي:</span>
                <span className="text-cyan-600 font-black text-lg sm:text-xl">{selectedSupervisor?.remainingAmount.toLocaleString('ar-EG')} ج.م</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="supervisorPaymentAmount" className="font-bold text-xs sm:text-sm">المبلغ المراد صرفه</Label>
              <Input
                id="supervisorPaymentAmount"
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                max={selectedSupervisor?.remainingAmount}
                className="text-xs sm:text-sm"
              />
              <p className="text-xs text-muted-foreground">الحد الأقصى: {selectedSupervisor?.remainingAmount.toLocaleString('ar-EG')} ج.م</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaySupervisorOpen(false)} className="text-xs sm:text-sm">
              إلغاء
            </Button>
            <Button 
              onClick={handlePaySupervisor} 
              disabled={!paymentAmount || paymentAmount <= 0 || paymentAmount > (selectedSupervisor?.remainingAmount || 0)}
              className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-xs sm:text-sm"
            >
              صرف الراتب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog مستحقات المعلمين */}
      <Dialog open={isTeacherBalancesOpen} onOpenChange={setIsTeacherBalancesOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">مستحقات المعلمين (هذا الشهر)</DialogTitle>
            <DialogDescription>إجمالي المكتسب والمدفوع والمتبقي لكل معلم</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-auto">
            {teacherBalances.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد بيانات حالياً</p>
            ) : (
              teacherBalances.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-xl border-2">
                  <div className="space-y-1">
                    <p className="font-black">{t.name}</p>
                    <p className="text-xs text-muted-foreground">سعر الساعة: {t.hourlyRate ?? '-'} ج.م</p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">المكتسب</p>
                      <p className="font-black text-success">{t.earnedThisMonth.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">المدفوع</p>
                      <p className="font-black">{t.paidThisMonth.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">المتبقي</p>
                      <p className="font-black text-warning">{t.dueThisMonth.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTeacherBalancesOpen(false)}>إغلاق</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog مستحقات المشرفين */}
      <Dialog open={isSupervisorBalancesOpen} onOpenChange={setIsSupervisorBalancesOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">مستحقات المشرفين (هذا الشهر)</DialogTitle>
            <DialogDescription>الراتب الشهري والمدفوع والمتبقي لكل مشرف</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-auto">
            {supervisorBalances.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد بيانات حالياً</p>
            ) : (
              supervisorBalances.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border-2">
                  <div className="space-y-1">
                    <p className="font-black">{s.name}</p>
                    <p className="text-xs text-muted-foreground">راتب شهري: {s.salary.toLocaleString('ar-EG')} ج.م</p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">المدفوع</p>
                      <p className="font-black">{s.paidThisMonth.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">المتبقي</p>
                      <p className="font-black text-warning">{s.dueThisMonth.toLocaleString('ar-EG')} ج.م</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSupervisorBalancesOpen(false)}>إغلاق</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog اختيار نوع التصدير */}
      <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Download className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              تصدير التقرير المالي
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              اختر صيغة التصدير المناسبة
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-6">
            <Button
              onClick={() => {
                exportToExcel();
                setIsExportDialogOpen(false);
              }}
              className="w-full h-16 text-base font-bold bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg hover:shadow-xl transition-all"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-6 w-6" />
                <div className="text-right">
                  <div>تصدير Excel</div>
                  <div className="text-xs font-normal opacity-90">ملف Excel شامل بجميع البيانات</div>
                </div>
              </div>
            </Button>
            
            <Button
              onClick={() => {
                exportToPDF();
                setIsExportDialogOpen(false);
              }}
              className="w-full h-16 text-base font-bold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-lg hover:shadow-xl transition-all"
            >
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6" />
                <div className="text-right">
                  <div>تصدير PDF</div>
                  <div className="text-xs font-normal opacity-90">ملف PDF للطباعة والمشاركة</div>
                </div>
              </div>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsExportDialogOpen(false)} className="text-xs sm:text-sm">
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
