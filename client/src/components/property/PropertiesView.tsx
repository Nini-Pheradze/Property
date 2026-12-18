'use client';

import { tr } from '@/i18n/core';
import { LayoutGrid, Map as MapIcon, SearchX, SlidersHorizontal } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState, Pagination, Select, Spinner } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { api, toQuery } from '@/lib/api';
import { cn } from '@/lib/format';
import type { Paginated, Property } from '@/lib/types';
import Filters, { countActive, filtersFromParams, type FilterValues } from './Filters';
import { PropertyGrid } from './PropertyCard';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div className="grid h-[560px] place-items-center rounded-2xl bg-slate-100">
      <Spinner />
    </div>
  ),
});

export default function PropertiesView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { meta, currency } = useApp();

  // პასუხი ინახება მოთხოვნის "გასაღებთან" ერთად: თუ გასაღები შეიცვალა, ახალი იტვირთება
  const [result, setResult] = useState<{ key: string; data: Paginated<Property> } | null>(null);
  const [mobileFilters, setMobileFilters] = useState(false);

  const queryString = params.toString();
  const filters = useMemo(() => filtersFromParams(new URLSearchParams(queryString)), [queryString]);
  const sort = params.get('sort') ?? 'newest';
  const page = Number(params.get('page')) || 1;
  const view = params.get('view') === 'map' ? 'map' : 'grid';

  const requestKey = `${queryString}|${currency}|${view}`;
  const loading = result?.key !== requestKey;
  const data = result?.data ?? null;

  // URL-ის ან ვალუტის შეცვლისას თავიდან ვტვირთავთ
  useEffect(() => {
    const qs = new URLSearchParams(queryString);
    qs.set('currency', currency);
    if (view === 'map') qs.set('limit', '50');
    qs.delete('view');

    let cancelled = false;
    api
      .get<Paginated<Property>>(`/properties?${qs.toString()}`)
      .then((res) => res.data)
      .catch(() => ({ items: [], total: 0, page: 1, pages: 1, limit: 12 }))
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, data });
      });
    return () => {
      cancelled = true;
    };
  }, [queryString, currency, view, requestKey]);

  /** URL-ის განახლება (ფილტრი, დალაგება, გვერდი) */
  const update = (changes: Record<string, unknown>) => {
    const current = Object.fromEntries(new URLSearchParams(queryString));
    router.push(`${pathname}?${toQuery({ ...current, ...changes })}`, { scroll: false });
  };

  const applyFilters = (values: FilterValues) => {
    setMobileFilters(false);
    update({ ...values, page: undefined });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const active = countActive(filters);
  const heading = filters.dealType && meta ? meta.dealTypes[filters.dealType as keyof typeof meta.dealTypes] : tr('ყველა განცხადება');

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* ფილტრები - დესკტოპი */}
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="card sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden">
            <Filters key={queryString} initial={filters} onApply={applyFilters} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold">
                {heading}
                {filters.city ? ` · ${tr(filters.city)}` : ''}
              </h1>
              <p className="text-sm text-muted">{data ? tr('ნაპოვნია {0} განცხადება', data.total) : tr('იტვირთება...')}</p>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setMobileFilters(true)} className="btn-outline lg:hidden">
                <SlidersHorizontal size={16} /> {tr('ფილტრი')}
                {active > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-xs text-white">
                    {active}
                  </span>
                )}
              </button>
              <Select
                value={sort}
                onChange={(v) => update({ sort: v, page: undefined })}
                options={meta?.sortOptions ?? { newest: tr('ახალი') }}
                className="w-auto py-2"
              />
              <div className="flex rounded-xl border border-line bg-surface p-1">
                {(
                  [
                    ['grid', <LayoutGrid key="g" size={18} />],
                    ['map', <MapIcon key="m" size={18} />],
                  ] as const
                ).map(([v, icon]) => (
                  <button
                    key={v}
                    onClick={() => update({ view: v === 'map' ? 'map' : undefined, page: undefined })}
                    className={cn(
                      'grid h-8 w-9 place-items-center rounded-lg transition',
                      view === v ? 'bg-brand-600 text-white' : 'text-slate-500 hover:text-ink',
                    )}
                    aria-label={v === 'map' ? tr('რუკა') : tr('ბადე')}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!loading && data?.items.length === 0 ? (
            <EmptyState
              icon={<SearchX size={30} />}
              title={tr('განცხადება ვერ მოიძებნა')}
              text={tr('სცადე ფილტრების შეცვლა ან გასუფთავება')}
              action={
                <button onClick={() => router.push(pathname)} className="btn-outline">
                  {tr('ფილტრების გასუფთავება')}
                </button>
              }
            />
          ) : view === 'map' ? (
            <MapView items={data?.items ?? []} />
          ) : (
            <>
              <PropertyGrid items={data?.items ?? []} loading={loading && !data} cols={3} />
              {data && <Pagination page={page} pages={data.pages} onChange={(p) => update({ page: p })} />}
            </>
          )}
        </div>
      </div>

      {/* ფილტრები - მობილური */}
      {mobileFilters && (
        <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setMobileFilters(false)}>
          <div
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Filters initial={filters} onApply={applyFilters} onClose={() => setMobileFilters(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
