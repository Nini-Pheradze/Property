'use client';

import { tr } from '@/i18n/core';
import { ImagePlus, Star, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { SafeImage, Spinner } from '@/components/ui';
import { api, getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/format';

const MAX = 15;

/** ფოტოებს ტვირთავს POST /api/uploads-ზე და აბრუნებს მათ ბმულებს */
export default function ImageUploader({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, MAX - images.length);
    if (!list.length) return toast.error(tr('მაქსიმუმ {0} ფოტო', MAX));

    const form = new FormData();
    list.forEach((f) => form.append('images', f));

    setUploading(true);
    try {
      const res = await api.post<{ urls: string[] }>('/uploads', form);
      onChange([...images, ...res.data.urls]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const remove = (i: number) => onChange(images.filter((_, idx) => idx !== i));
  const makeCover = (i: number) => onChange([images[i], ...images.filter((_, idx) => idx !== i)]);

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          upload(e.dataTransfer.files);
        }}
        disabled={uploading || images.length >= MAX}
        className={cn(
          'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
          dragOver ? 'border-brand-600 bg-brand-50' : 'border-line bg-slate-50 hover:border-brand-500 hover:bg-brand-50/50',
        )}
      >
        {uploading ? (
          <Spinner />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-surface text-brand-600 shadow-sm">
            <ImagePlus size={24} />
          </span>
        )}
        <span className="font-semibold">{uploading ? tr('იტვირთება...') : tr('აირჩიე ან ჩააგდე ფოტოები')}</span>
        <span className="text-xs text-muted">
          {tr('JPG, PNG, WEBP · მაქს. 5MB ·')} {images.length}/{MAX}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((src, i) => (
            <div key={src + i} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line">
              <SafeImage src={src} alt="" className="h-full w-full" />
              {i === 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {tr('მთავარი ფოტო')}
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 transition group-hover:opacity-100 max-sm:opacity-100">
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    title={tr('მთავარ ფოტოდ დაყენება')}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-surface/90 text-amber-500 hover:bg-surface"
                  >
                    <Star size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(i)}
                  title={tr('წაშლა')}
                  className="grid h-8 w-8 place-items-center rounded-lg bg-surface/90 text-rose-600 hover:bg-surface"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
