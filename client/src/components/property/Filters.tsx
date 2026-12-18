'use client';

import { tr } from '@/i18n/core';
import { RotateCcw, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Select } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/format';

/** ფილტრის მნიშვნელობები - ყველა სტრიქონია, რადგან URL-დან მოდის */
export interface FilterValues {
  q: string;
  dealType: string;
  propertyType: string;
  city: string;
  district: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  rooms: string[];
  status: string;
  condition: string;
  amenities: string[];
}

export const FILTER_KEYS: (keyof FilterValues)[] = [
  'q',
  'dealType',
  'propertyType',
  'city',
  'district',
  'minPrice',
  'maxPrice',
  'minArea',
  'maxArea',
  'rooms',
  'status',
  'condition',
  'amenities',
];

export function filtersFromParams(params: URLSearchParams): FilterValues {
  const list = (k: string) => (params.get(k) ? params.get(k)!.split(',') : []);
  return {
    q: params.get('q') ?? '',
    dealType: params.get('dealType') ?? '',
    propertyType: params.get('propertyType') ?? '',
    city: params.get('city') ?? '',
    district: params.get('district') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    minArea: params.get('minArea') ?? '',
    maxArea: params.get('maxArea') ?? '',
    rooms: list('rooms'),
    status: params.get('status') ?? '',
    condition: params.get('condition') ?? '',
    amenities: list('amenities'),
  };
}

export function countActive(f: FilterValues): number {
  return FILTER_KEYS.filter((k) => (Array.isArray(f[k]) ? f[k].length > 0 : f[k] !== '')).length;
}

const EMPTY: FilterValues = filtersFromParams(new URLSearchParams());
const ROOMS = ['1', '2', '3', '4', '5'];

function NumberInput(props: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      className="input"
      inputMode="numeric"
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value.replace(/\D/g, ''))}
    />
  );
}

export default function Filters({
  initial,
  onApply,
  onClose,
}: {
  initial: FilterValues;
  onApply: (values: FilterValues) => void;
  /** მობილურზე: ფანჯრის დახურვა */
  onClose?: () => void;
}) {
  const { meta, currency } = useApp();
  const [f, setF] = useState<FilterValues>(initial);

  const set = <K extends keyof FilterValues>(key: K, value: FilterValues[K]) => setF((prev) => ({ ...prev, [key]: value }));
  const toggleIn = (key: 'rooms' | 'amenities', value: string) =>
    set(key, f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value]);

  const districts = f.city ? (meta?.cities[f.city] ?? []) : [];
  const symbol = currency === 'USD' ? '$' : '₾';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(f);
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-lg font-bold">{tr('ფილტრი')}</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setF(EMPTY)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted hover:text-brand-600"
          >
            <RotateCcw size={14} /> {tr('გასუფთავება')}
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100">
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder={tr('ძებნა: ქუჩა, უბანი, სიტყვა...')}
            value={f.q}
            onChange={(e) => set('q', e.target.value)}
          />
        </div>

        <div>
          <span className="label">{tr('გარიგების ტიპი')}</span>
          <div className="flex flex-wrap gap-2">
            {[['', tr('ყველა')], ...Object.entries(meta?.dealTypes ?? {})].map(([k, v]) => (
              <button
                type="button"
                key={k}
                onClick={() => set('dealType', k)}
                className={cn('chip py-1.5', f.dealType === k && 'chip-active')}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">{tr('ქონების ტიპი')}</span>
          <Select
            value={f.propertyType}
            onChange={(v) => set('propertyType', v)}
            options={meta?.propertyTypes ?? {}}
            placeholder={tr('ყველა')}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">{tr('ქალაქი')}</span>
            <Select
              value={f.city}
              onChange={(v) => setF((prev) => ({ ...prev, city: v, district: '' }))}
              options={Object.keys(meta?.cities ?? {})}
              placeholder={tr('ყველა')}
            />
          </div>
          <div>
            <span className="label">{tr('უბანი')}</span>
            <Select
              value={f.district}
              onChange={(v) => set('district', v)}
              options={districts}
              placeholder={tr('ყველა')}
              disabled={districts.length === 0}
            />
          </div>
        </div>

        <div>
          <span className="label">{tr('ფასი ({0})', symbol)}</span>
          <div className="flex items-center gap-2">
            <NumberInput value={f.minPrice} onChange={(v) => set('minPrice', v)} placeholder={tr('დან')} />
            <span className="text-slate-300">–</span>
            <NumberInput value={f.maxPrice} onChange={(v) => set('maxPrice', v)} placeholder={tr('მდე')} />
          </div>
        </div>

        <div>
          <span className="label">{tr('ფართი (მ²)')}</span>
          <div className="flex items-center gap-2">
            <NumberInput value={f.minArea} onChange={(v) => set('minArea', v)} placeholder={tr('დან')} />
            <span className="text-slate-300">–</span>
            <NumberInput value={f.maxArea} onChange={(v) => set('maxArea', v)} placeholder={tr('მდე')} />
          </div>
        </div>

        <div>
          <span className="label">{tr('ოთახები')}</span>
          <div className="flex gap-2">
            {ROOMS.map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => toggleIn('rooms', r)}
                className={cn('chip h-10 w-12 justify-center px-0', f.rooms.includes(r) && 'chip-active')}
              >
                {r === '5' ? '5+' : r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">{tr('სტატუსი')}</span>
            <Select value={f.status} onChange={(v) => set('status', v)} options={meta?.statuses ?? {}} placeholder={tr('ყველა')} />
          </div>
          <div>
            <span className="label">{tr('მდგომარეობა')}</span>
            <Select
              value={f.condition}
              onChange={(v) => set('condition', v)}
              options={meta?.conditions ?? {}}
              placeholder={tr('ყველა')}
            />
          </div>
        </div>

        <div>
          <span className="label">{tr('კეთილმოწყობა')}</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(meta?.amenities ?? {}).map(([k, v]) => (
              <button
                type="button"
                key={k}
                onClick={() => toggleIn('amenities', k)}
                className={cn('chip py-1.5', f.amenities.includes(k) && 'chip-active')}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-line p-4">
        <button type="submit" className="btn-primary w-full py-3">
          <Search size={18} /> {tr('ძებნა')}
        </button>
      </div>
    </form>
  );
}
