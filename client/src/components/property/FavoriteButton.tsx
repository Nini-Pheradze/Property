'use client';

import { tr } from '@/i18n/core';
import { Heart } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/format';

export default function FavoriteButton({ id, className }: { id: string; className?: string }) {
  const { isFavorite, toggleFavorite } = useApp();
  const active = isFavorite(id);

  return (
    <button
      onClick={(e) => {
        e.preventDefault(); // ბარათის ბმულზე არ გადავიდეს
        e.stopPropagation();
        toggleFavorite(id);
      }}
      aria-label={active ? tr('რჩეულებიდან წაშლა') : tr('რჩეულებში დამატება')}
      className={cn(
        'grid h-9 w-9 place-items-center rounded-full bg-surface/95 shadow-sm transition hover:scale-110',
        className,
      )}
    >
      <Heart size={18} className={active ? 'fill-rose-500 text-rose-500' : 'text-slate-600'} />
    </button>
  );
}
