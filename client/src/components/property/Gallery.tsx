'use client';

import { tr } from '@/i18n/core';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SafeImage } from '@/components/ui';
import { cn } from '@/lib/format';

export default function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const count = images.length;

  const prev = () => setIndex((i) => (i - 1 + count) % count);
  const next = () => setIndex((i) => (i + 1) % count);

  // კლავიატურით ნავიგაცია სრულ ეკრანზე
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + count) % count);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, count]);

  if (count === 0) return <SafeImage alt={title} className="aspect-[16/10] w-full rounded-2xl" />;

  const arrow =
    'absolute top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-md transition hover:bg-surface';

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-slate-100">
        <button onClick={() => setFullscreen(true)} className="block w-full">
          <SafeImage src={images[index]} alt={title} className="aspect-[16/10] w-full" />
        </button>
        {count > 1 && (
          <>
            <button onClick={prev} className={cn(arrow, 'left-3')} aria-label={tr('წინა')}>
              <ChevronLeft size={22} />
            </button>
            <button onClick={next} className={cn(arrow, 'right-3')} aria-label={tr('შემდეგი')}>
              <ChevronRight size={22} />
            </button>
          </>
        )}
        <span className="absolute bottom-3 right-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
          {index + 1} / {count}
        </span>
      </div>

      {count > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src + i}
              onClick={() => setIndex(i)}
              className={cn(
                'h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition',
                i === index ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <SafeImage src={src} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}

      {fullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" onClick={() => setFullscreen(false)}>
          <button className="absolute right-4 top-4 text-white/80 hover:text-white" aria-label={tr('დახურვა')}>
            <X size={30} />
          </button>
          <img
            src={images[index]}
            alt={title}
            className="max-h-[90vh] max-w-[92vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {count > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className={cn(arrow, 'left-4')}
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className={cn(arrow, 'right-4')}
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
