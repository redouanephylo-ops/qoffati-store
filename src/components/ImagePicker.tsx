import { useRef, useState } from 'react';
import { Upload, Link2, Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface ImagePickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export default function ImagePicker({ value, onChange, label }: ImagePickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFile = async (file: File) => {
    setError('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('الصورة يجب أن تكون بصيغة JPG أو PNG أو WEBP');
      return;
    }
    if (file.size > MAX_SIZE) {
      setError('حجم الصورة كبير جدًا — الحد الأقصى 5 ميغابايت');
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (e) {
      console.error('upload failed', e);
      setError('تعذر رفع الصورة، حاول مرة أخرى');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {label && <p className="text-xs font-bold text-stone-600">{label}</p>}

      {value && (
        <div className="relative w-fit">
          <img src={value} alt="" className="h-24 rounded-lg object-cover border border-stone-200" />
          <button
            onClick={() => onChange('')}
            className="absolute -top-2 -left-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow"
            title="إزالة الصورة"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white transition-colors"
        >
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {uploading ? 'جارٍ الرفع...' : 'رفع صورة من جهازي'}
        </button>
        <button
          onClick={() => setShowUrlInput((s) => !s)}
          className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:border-emerald-400 hover:text-emerald-700 transition-colors"
        >
          <Link2 size={16} />
          وضع رابط
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />

      {showUrlInput && (
        <input
          placeholder="الصق رابط الصورة هنا"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          dir="ltr"
          className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-emerald-300"
        />
      )}

      {error && (
        <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}
