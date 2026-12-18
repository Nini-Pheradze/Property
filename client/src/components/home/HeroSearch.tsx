'use client';

import { tr } from '@/i18n/core';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Select } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { toQuery } from '@/lib/api';
import { cn } from '@/lib/format';
import type { DealType } from '@/lib/types';

const TABS: { value: DealType; label: string }[] = [
  { value: 'sale', label: 'იყიდება' },
  { value: 'rent', label: 'ქირავდება' },
  { value: 'daily', label: 'დღიურად' },
];

const POPULAR = ['ვაკე', 'საბურთალო', 'ვერა', 'დიდუბე', 'ძველი ბათუმი'];

export default function HeroSearch() {
  const router = useRouter();
  const { meta, currency } = useApp();
  const [dealType, setDealType] = useState<DealType>('sale');
  const [propertyType, setPropertyType] = useState('');
  const [city, setCity] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const search = (e?: React.FormEvent) => {
    e?.preventDefault();
    router.push(`/properties?${toQuery({ dealType, propertyType, city, minPrice, maxPrice, currency })}`);
  };

  return (
    <section className="relative overflow-hidden bg-brand-900">
      {/* ფონის ფორმები */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />

      <div className="container-page relative py-14 sm:py-20">
        <h1 className="max-w-2xl text-3xl font-extrabold text-white sm:text-5xl">
          {tr('იპოვე შენი')} <span className="text-sky-300">{tr('ახალი სახლი')}</span>
        </h1>
        <p className="mt-3 max-w-xl text-base text-white/75 sm:text-lg">
          {tr('ათასობით ბინა, სახლი და კომერციული ფართი მთელ საქართველოში')}
        </p>

        <form onSubmit={search} className="mt-8 rounded-2xl bg-surface p-3 shadow-2xl shadow-black/20 sm:p-4">
          <div className="mb-3 flex gap-1 border-b border-line">
            {TABS.map((t) => (
              <button
                type="button"
                key={t.value}
                onClick={() => setDealType(t.value)}
                className={cn(
                  '-mb-px border-b-2 px-4 pb-3 pt-1 text-sm font-semibold transition',
                  dealType === t.value
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-slate-500 hover:text-ink',
                )}
              >
                {tr(t.label)}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_1fr_1.3fr_auto]">
            <Select
              value={propertyType}
              onChange={setPropertyType}
              options={meta?.propertyTypes ?? {}}
              placeholder={tr('ქონების ტიპი')}
            />
            <Select value={city} onChange={setCity} options={Object.keys(meta?.cities ?? {})} placeholder={tr('ქალაქი')} />
            <div className="flex items-center gap-2">
              <input
                className="input"
                inputMode="numeric"
                placeholder={tr('ფასი დან {0}', currency === 'USD' ? '$' : '₾')}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))}
              />
              <span className="text-slate-300">–</span>
              <input
                className="input"
                inputMode="numeric"
                placeholder={tr('მდე')}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <button type="submit" className="btn-primary h-11 px-6">
              <Search size={18} /> {tr('ძებნა')}
            </button>
          </div>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-white/60">{tr('პოპულარული:')}</span>
          {POPULAR.map((d) => (
            <button
              key={d}
              onClick={() =>
                router.push(`/properties?${toQuery({ dealType, district: d, city: d.includes('ბათუმი') ? 'ბათუმი' : 'თბილისი' })}`)
              }
              className="rounded-full border border-white/20 px-3 py-1 text-white/85 transition hover:border-white hover:text-white"
            >
              {tr(d)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
