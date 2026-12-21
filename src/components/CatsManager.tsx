import { useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, FolderTree, X } from 'lucide-react';
import { ADMIN_PASSWORD } from '@/lib/constants';
import type { Category, Subcategory } from '@/lib/types';

interface CatsManagerProps {
  categories: Category[];
  subcategories: Subcategory[];
  adminHeaders: () => Record<string, string>;
  reload: () => Promise<void>;
}

export default function CatsManager({ categories, subcategories, adminHeaders, reload }: CatsManagerProps) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<{ type: 'category' | 'subcategory'; id: string; name: string } | null>(null);

  const call = async (method: string, body?: unknown, query = '') => {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-categories${query}`,
        {
          method,
          headers: adminHeaders(),
          body: body ? JSON.stringify(body) : undefined,
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.error === 'Category has subcategories') {
          setMsg('لا يمكن حذف قسم به فئات فرعية — احذف الفئات أولًا');
        } else {
          setMsg('تعذر تنفيذ العملية، حاول مرة أخرى');
        }
        return false;
      }
      await reload();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const addSubcategory = async (categoryId: string) => {
    if (!newName.trim()) return;
    const ok = await call('POST', { type: 'subcategory', category_id: categoryId, name_ar: newName.trim() });
    if (ok) {
      setNewName('');
      setAddingFor(null);
      setMsg('تمت إضافة الفئة الفرعية');
    }
  };

  const renameItem = async () => {
    if (!editing || !editing.name.trim()) return;
    const ok = await call('PATCH', { type: editing.type, id: editing.id, name_ar: editing.name.trim() });
    if (ok) {
      setEditing(null);
      setMsg('تم تحديث الاسم');
    }
  };

  const deleteItem = async (type: 'category' | 'subcategory', id: string) => {
    const ok = await call('DELETE', undefined, `?type=${type}&id=${encodeURIComponent(id)}`);
    if (ok) setMsg('تم الحذف');
  };

  return (
    <div className="space-y-4">
      {msg && (
        <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          {msg}
        </p>
      )}
      <p className="text-xs text-stone-500 leading-relaxed">
        الأقسام الرئيسية والفئات الفرعية التي تظهر للزبائن. أضف فئة فرعية جديدة تحت أي قسم، أو عدّل اسم فئة موجودة.
      </p>

      {categories.map((c) => {
        const subs = subcategories.filter((s) => s.category_id === c.id);
        return (
          <div key={c.id} className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-stone-800 flex items-center gap-2">
                <FolderTree size={16} className="text-emerald-600" />
                {c.name_ar}
                <span className="text-[11px] font-normal text-stone-400" dir="ltr">({c.name_fr})</span>
              </h3>
              <button
                onClick={() => { setAddingFor(addingFor === c.id ? null : c.id); setNewName(''); }}
                disabled={busy}
                className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                <Plus size={13} />
                فئة فرعية
              </button>
            </div>

            {addingFor === c.id && (
              <div className="flex gap-2">
                <input
                  placeholder="اسم الفئة الفرعية الجديدة"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSubcategory(c.id)}
                  className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
                <button
                  onClick={() => addSubcategory(c.id)}
                  disabled={busy || !newName.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-3 rounded-lg transition-colors flex items-center gap-1"
                >
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                  إضافة
                </button>
              </div>
            )}

            {subs.length === 0 ? (
              <p className="text-xs text-stone-400">لا توجد فئات فرعية بعد</p>
            ) : (
              <ul className="space-y-1.5">
                {subs.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 bg-stone-50 rounded-lg px-3 py-2">
                    {editing && editing.type === 'subcategory' && editing.id === s.id ? (
                      <div className="flex gap-2 flex-1">
                        <input
                          value={editing.name}
                          onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                          className="flex-1 border border-stone-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-300"
                        />
                        <button onClick={renameItem} disabled={busy} className="text-emerald-700 hover:text-emerald-900 p-1">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => setEditing(null)} className="text-stone-400 hover:text-stone-600 p-1">
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-semibold text-stone-700">{s.name_ar}</span>
                        <span className="flex items-center gap-1">
                          <button
                            onClick={() => setEditing({ type: 'subcategory', id: s.id, name: s.name_ar })}
                            className="text-stone-400 hover:text-emerald-600 p-1 transition-colors"
                            title="تعديل الاسم"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => deleteItem('subcategory', s.id)}
                            className="text-stone-300 hover:text-red-500 p-1 transition-colors"
                            title="حذف"
                          >
                            <Trash2 size={13} />
                          </button>
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
