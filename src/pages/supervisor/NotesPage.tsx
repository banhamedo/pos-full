import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// We'll fetch real students/teachers from backend
import { StickyNote, Plus, User, GraduationCap, Lock, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'react-router-dom';

const NOTES_API = 'https://refaq.online/backend/notes.php';
const STUDENTS_API = 'https://refaq.online/backend/students.php';
const TEACHERS_API = 'https://refaq.online/backend/teachers.php';

type NoteItem = {
  id: string;
  entityType: 'teacher' | 'student';
  entityId?: string | null;
  entityName: string;
  content: string;
  priority: 'high' | 'medium' | 'low';
  date: string;
};

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const location = useLocation();
  const [noteForm, setNoteForm] = useState({
    entityType: 'teacher',
    entityName: '',
    entityId: '',
    priority: 'medium',
    content: '',
  });
  const { toast } = useToast();
  const [studentsList, setStudentsList] = useState<{id: string; name: string;}[]>([]);
  const [teachersList, setTeachersList] = useState<{id: string; name: string;}[]>([]);
  const [filterEntityType, setFilterEntityType] = useState<'teacher' | 'student' | ''>('');
  const [filterEntityId, setFilterEntityId] = useState<string>('');
  const [editingNoteId, setEditingNoteId] = useState<string>('');
  const [editContent, setEditContent] = useState<string>('');
  const [editPriority, setEditPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const loadNotes = async () => {
    try {
      const params = new URLSearchParams();
      if (filterEntityType) params.append('entity_type', filterEntityType);
      if (filterEntityId) params.append('entity_id', filterEntityId);
      const qs = params.toString();
      const res = await fetch(`${NOTES_API}${qs ? `?${qs}` : ''}`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) setNotes(json.data);
      else setNotes([]);
    } catch (e) { setNotes([]); }
  };

  // Parse URL filters and reload when changed
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const et = sp.get('entity_type');
    const eid = sp.get('entity_id');
    setFilterEntityType(et === 'teacher' || et === 'student' ? et : '');
    setFilterEntityId(eid ? String(eid) : '');
  }, [location.search]);

  useEffect(() => { loadNotes(); }, [filterEntityType, filterEntityId]);

  // Load entities when type changes
  useEffect(() => {
    const loadEntities = async () => {
      try {
        if (noteForm.entityType === 'teacher') {
          const res = await fetch(TEACHERS_API);
          const json = await res.json();
          if (json?.success && Array.isArray(json.data)) {
            setTeachersList(json.data.map((t: any) => ({ id: String(t.id), name: t.name })));
          } else { setTeachersList([]); }
        } else {
          const res = await fetch(STUDENTS_API);
          const json = await res.json();
          if (json?.success && Array.isArray(json.data)) {
            setStudentsList(json.data.map((s: any) => ({ id: String(s.id), name: s.name })));
          } else { setStudentsList([]); }
        }
      } catch (e) {
        if (noteForm.entityType === 'teacher') setTeachersList([]);
        else setStudentsList([]);
      }
    };
    // reset selection
    setNoteForm(f => ({ ...f, entityName: '', entityId: '' }));
    loadEntities();
  }, [noteForm.entityType]);

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Badge variant="destructive" className="font-black">🔴 هام</Badge>;
      case 'medium':
        return <Badge className="bg-warning text-warning-foreground font-black">🟡 متوسط</Badge>;
      default:
        return <Badge variant="secondary" className="font-black">🔵 عادي</Badge>;
    }
  };

  const getEntityIcon = (type: string) => {
    return type === 'teacher' ? <User className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />;
  };

  const handleAddNote = async () => {
    if (!noteForm.content || !noteForm.entityName) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول",
        variant: "destructive",
      });
      return;
    }
    try {
      const res = await fetch(`${NOTES_API}?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: noteForm.entityType,
          entityId: noteForm.entityId || null,
          entityName: noteForm.entityName,
          priority: noteForm.priority,
          content: noteForm.content,
        }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        setNotes([json.data, ...notes]);
        setNoteForm({ entityType: 'teacher', entityName: '', entityId: '', priority: 'medium', content: '' });
        toast({ title: 'تم الحفظ', description: 'تم إضافة الملاحظة بنجاح' });
      } else {
        toast({ title: 'تعذر الحفظ', description: json?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      const res = await fetch(`${NOTES_API}?action=delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (json?.success) {
        setNotes(notes.filter(n => n.id !== id));
        toast({ title: 'تم الحذف', description: 'تم حذف الملاحظة', variant: 'destructive' });
      }
    } catch (e) {}
  };

  // Inline edit handlers
  const startEdit = (note: NoteItem) => {
    setEditingNoteId(note.id);
    setEditContent(note.content);
    setEditPriority(note.priority);
  };
  const cancelEdit = () => {
    setEditingNoteId('');
    setEditContent('');
    setEditPriority('medium');
  };
  const saveEdit = async () => {
    if (!editingNoteId) return;
    try {
      const res = await fetch(`${NOTES_API}?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingNoteId, content: editContent, priority: editPriority }),
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        setNotes(notes.map(n => n.id === editingNoteId ? json.data : n));
        cancelEdit();
        toast({ title: 'تم التحديث', description: 'تم تعديل الملاحظة بنجاح' });
      } else {
        toast({ title: 'تعذر التحديث', description: json?.message || 'حدث خطأ', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'خطأ في الاتصال', description: 'تعذر الاتصال بالسيرفر', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* العنوان */}
      <div className="relative bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 p-8 rounded-2xl shadow-2xl overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-orange-600/30 rounded-xl backdrop-blur-sm">
              <StickyNote className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">الملاحظات الداخلية</h1>
              <p className="text-orange-100 mt-1 flex items-center gap-2">
                <Lock className="h-4 w-4" />
                ملاحظات خاصة غير مرئية للمعلمين
              </p>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-400/20 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-red-400/20 rounded-full -ml-24 -mb-24"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* إضافة ملاحظة */}
        <Card className="border border-orange-500/20 shadow-xl bg-slate-800/50 backdrop-blur-sm h-fit">
          <CardHeader className="bg-slate-700/50 border-b border-orange-500/20">
            <CardTitle className="flex items-center gap-2 text-xl text-white">
              <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500">
                <Plus className="h-5 w-5 text-white" />
              </div>
              إضافة ملاحظة جديدة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label className="font-semibold text-base text-orange-200">نوع الكيان</Label>
              <Select value={noteForm.entityType} onValueChange={(value) => setNoteForm({ ...noteForm, entityType: value })}>
                <SelectTrigger className="h-11 border-2 border-orange-500/30 bg-slate-700/50 text-white hover:border-orange-400 transition-colors">
                  <SelectValue placeholder="اختر النوع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="teacher">👨‍🏫 معلم</SelectItem>
                  <SelectItem value="student">🎓 طالب</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-base text-orange-200">الاسم</Label>
              <Select value={noteForm.entityName} onValueChange={(value) => setNoteForm({ ...noteForm, entityName: value })}>
                <SelectTrigger className="h-11 border-2 border-orange-500/30 bg-slate-700/50 text-white hover:border-orange-400 transition-colors">
                  <SelectValue placeholder="اختر" />
                </SelectTrigger>
                <SelectContent>
                  {noteForm.entityType === 'teacher' 
                    ? teachersList.map(t => (
                        <SelectItem key={t.id} value={t.name} onClick={() => setNoteForm(f => ({ ...f, entityId: t.id }))}>{t.name}</SelectItem>
                      ))
                    : studentsList.map(s => (
                        <SelectItem key={s.id} value={s.name} onClick={() => setNoteForm(f => ({ ...f, entityId: s.id }))}>{s.name}</SelectItem>
                      ))
                  }
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-base text-orange-200">الأهمية</Label>
              <Select value={noteForm.priority} onValueChange={(value) => setNoteForm({ ...noteForm, priority: value })}>
                <SelectTrigger className="h-11 border-2 border-orange-500/30 bg-slate-700/50 text-white hover:border-orange-400 transition-colors">
                  <SelectValue placeholder="اختر الأهمية" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">🔴 هام</SelectItem>
                  <SelectItem value="medium">🟡 متوسط</SelectItem>
                  <SelectItem value="low">🔵 عادي</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-base text-orange-200">الملاحظة</Label>
              <Textarea 
                placeholder="اكتب ملاحظتك هنا..." 
                rows={5} 
                className="border-2 border-orange-500/30 bg-slate-700/50 text-white placeholder:text-gray-400 hover:border-orange-400 transition-colors resize-none"
                value={noteForm.content}
                onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
              />
            </div>

            <Button 
              className="w-full gap-2 h-12 text-base bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg hover:shadow-xl transition-all"
              onClick={handleAddNote}
            >
              <StickyNote className="h-5 w-5" />
              حفظ الملاحظة
            </Button>
          </CardContent>
        </Card>

        {/* الملاحظات السابقة */}
        <Card className="border border-orange-500/20 shadow-xl bg-slate-800/50 backdrop-blur-sm">
          <CardHeader className="bg-slate-700/50 border-b border-orange-500/20">
            <CardTitle className="flex items-center gap-2 text-xl text-white">
              <div className="p-2 rounded-lg bg-gradient-to-br from-orange-500 to-red-500">
                <StickyNote className="h-5 w-5 text-white" />
              </div>
              الملاحظات السابقة ({notes.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-6 max-h-[600px] overflow-y-auto">
            {notes.length === 0 ? (
              <div className="py-12 text-center">
                <StickyNote className="h-16 w-16 text-orange-300 mx-auto mb-4 opacity-20" />
                <p className="text-orange-300">لا توجد ملاحظات</p>
              </div>
            ) : (
              notes.map((note) => (
                <div
                  key={note.id}
                  className="group relative p-5 rounded-xl border-2 border-orange-500/30 bg-slate-700/50 hover:bg-slate-700/70 hover:shadow-lg transition-all duration-300 hover:border-orange-400"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        note.entityType === 'teacher' 
                          ? 'bg-blue-500/20' 
                          : 'bg-green-500/20'
                      }`}>
                        {getEntityIcon(note.entityType)}
                      </div>
                      <div>
                        <span className="font-bold text-white text-lg">{note.entityName}</span>
                        <p className="text-xs text-orange-300">
                          {note.entityType === 'teacher' ? '👨‍🏫 معلم' : '🎓 طالب'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {editingNoteId === note.id ? (
                        <Select value={editPriority} onValueChange={(v: 'high'|'medium'|'low') => setEditPriority(v)}>
                          <SelectTrigger className="h-8 border-orange-500/30 bg-slate-700/50 text-white">
                            <SelectValue placeholder="الأهمية" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="high">🔴 هام</SelectItem>
                            <SelectItem value="medium">🟡 متوسط</SelectItem>
                            <SelectItem value="low">🔵 عادي</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        getPriorityBadge(note.priority)
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20 hover:text-red-400"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {editingNoteId === note.id ? (
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={4}
                      className="mb-3 border-2 border-orange-500/30 bg-slate-700/50 text-white"
                    />
                  ) : (
                    <p className="text-sm text-orange-100 mb-3 leading-relaxed">{note.content}</p>
                  )}
                  <p className="text-xs text-orange-300">
                    📅 {new Date(note.date).toLocaleString('ar-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                  <div className="mt-3 flex gap-2">
                    {editingNoteId === note.id ? (
                      <>
                        <Button className="h-9" onClick={saveEdit}>حفظ</Button>
                        <Button variant="outline" className="h-9" onClick={cancelEdit}>إلغاء</Button>
                      </>
                    ) : (
                      <Button variant="secondary" className="h-9" onClick={() => startEdit(note)}>تعديل</Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
