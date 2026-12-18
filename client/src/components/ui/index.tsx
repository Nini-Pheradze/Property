'use client';

import { tr } from '@/i18n/core';
import { ChevronLeft, ChevronRight, House, LoaderCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/format';
import type { VipLevel } from '@/lib/types';

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn('animate-spin text-brand-600', className)} size={28} />;
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner />
    </div>
  );
}

const VIP_STYLE: Record<Exclude<VipLevel, 'none'>, { label: string; className: string }> = {
  super_vip: { label: 'S-VIP', className: 'bg-super-vip' },
  vip_plus: { label: 'VIP+', className: 'bg-vip-plus' },
  vip: { label: 'VIP', className: 'bg-vip' },
};

export function VipBadge({ level, className }: { level: VipLevel; className?: string }) {
  if (level === 'none') return null;
  const s = VIP_STYLE[level];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white shadow-sm',
        s.className,
        className,
      )}
    >
      {s.label}
    </span>
  );
}

/** ფოტო, რომელიც ვერ ჩატვირთვის შემთხვევაში ნაცრისფერ ფონს აჩვენებს */
export function SafeImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn('grid place-items-center bg-gradient-to-br from-slate-100 to-slate-200', className)}>
        <House className="text-slate-300" size={40} />
      </div>
    );
  }
  return <img src={src} alt={alt} className={cn('object-cover', className)} onError={() => setFailed(true)} />;
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;

  // 1 ... 4 5 [6] 7 8 ... 20
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }

  const base = 'grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold transition';

  return (
    <div className="mt-8 flex items-center justify-center gap-1.5">
      <button
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={cn(base, 'border border-line bg-surface disabled:opacity-40')}
        aria-label={tr('წინა')}
      >
        <ChevronLeft size={18} />
      </button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`dots-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={cn(
              base,
              n === page ? 'bg-brand-600 text-white' : 'border border-line bg-surface hover:border-brand-600',
            )}
          >
            {n}
          </button>
        ),
      )}
      <button
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        className={cn(base, 'border border-line bg-surface disabled:opacity-40')}
        aria-label={tr('შემდეგი')}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/** ჩამოსაშლელი სია ობიექტიდან: { sale: 'იყიდება', ... } */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  className,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string> | string[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  // მასივის მნიშვნელობები (ქალაქები, უბნები) ქართულად იგზავნება, ეკრანზე კი ითარგმნება
  const entries = Array.isArray(options) ? options.map((o) => [o, tr(o)]) : Object.entries(options);
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={cn('input cursor-pointer appearance-none bg-[length:16px] pr-9', className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 12px center',
      }}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {entries.map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}

/** დადასტურების ფანჯარა (მაგ. წაშლამდე) */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 text-lg font-bold">{title}</h3>
        {children}
      </div>
    </div>
  );
}
