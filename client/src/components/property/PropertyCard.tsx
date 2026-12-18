'use client';

import { tr } from '@/i18n/core';
import { BedDouble, Eye, Images, Layers, MapPin, Maximize } from 'lucide-react';
import Link from 'next/link';
import { SafeImage, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatPerSqm, formatPrice, priceSuffix, timeAgo } from '@/lib/format';
import type { Property } from '@/lib/types';
import FavoriteButton from './FavoriteButton';

export default function PropertyCard({ property: p }: { property: Property }) {
  const { currency, meta } = useApp();
  const location = [p.district, p.city].filter(Boolean).map((x) => tr(x as string)).join(', ');

  return (
    <Link
      href={`/properties/${p.id}`}
      className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/70"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <SafeImage
          src={p.images[0]}
          alt={p.title}
          className="h-full w-full transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <VipBadge level={p.vipLevel} />
          <span className="rounded-md bg-surface/95 px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm">
            {meta?.dealTypes[p.dealType] ?? ''}
          </span>
        </div>
        <FavoriteButton id={p.id} className="absolute right-3 top-3" />
        {p.images.length > 1 && (
          <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium text-white">
            <Images size={13} /> {p.images.length}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-extrabold text-ink">
            {formatPrice(p, currency)}
            <span className="text-sm font-medium text-muted">{priceSuffix(p.dealType)}</span>
          </p>
          {p.dealType === 'sale' && <p className="shrink-0 text-xs text-muted">{formatPerSqm(p, currency)}</p>}
        </div>

        <h3 className="mt-1.5 line-clamp-1 font-semibold text-slate-800 group-hover:text-brand-700">{p.title}</h3>

        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
          <MapPin size={14} className="shrink-0" />
          <span className="line-clamp-1">
            {location}
            {p.street ? ` · ${p.street}` : ''}
          </span>
        </p>

        <div className="mb-3 mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <Maximize size={15} className="text-slate-400" /> {p.area} {tr('მ²')}
          </span>
          {p.rooms !== null && (
            <span className="flex items-center gap-1.5">
              <BedDouble size={15} className="text-slate-400" /> {p.rooms} {tr('ოთ.')}
            </span>
          )}
          {p.floor !== null && (
            <span className="flex items-center gap-1.5">
              <Layers size={15} className="text-slate-400" /> {p.floor}
              {p.totalFloors ? `/${p.totalFloors}` : ''} {tr('სართ.')}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span>{timeAgo(p.bumpedAt)}</span>
          <span className="flex items-center gap-1">
            <Eye size={13} /> {p.views}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="aspect-[4/3] animate-pulse bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-6 w-1/2 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

export function PropertyGrid({ items, loading, cols = 4 }: { items: Property[]; loading?: boolean; cols?: 3 | 4 }) {
  const grid =
    cols === 4
      ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
      : 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3';
  if (loading) {
    return (
      <div className={grid}>
        {Array.from({ length: cols === 4 ? 8 : 6 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  return (
    <div className={grid}>
      {items.map((p) => (
        <PropertyCard key={p.id} property={p} />
      ))}
    </div>
  );
}
