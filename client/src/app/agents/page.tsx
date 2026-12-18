'use client';

import { tr } from '@/i18n/core';
import { BadgeCheck, Briefcase, Search, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmptyState, PageLoader } from '@/components/ui';
import { api, toQuery } from '@/lib/api';
import type { Agent, Paginated } from '@/lib/types';

export default function AgentsPage() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<Paginated<Agent> | null>(null);

  useEffect(() => {
    api.get<Paginated<Agent>>(`/agents?${toQuery({ q: query })}`).then((res) => setData(res.data));
  }, [query]);

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{tr('აგენტები და სააგენტოები')}</h1>
          <p className="text-sm text-muted">{tr('დადასტურებული უძრავი ქონების აგენტები')}</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q);
          }}
          className="relative w-full max-w-sm"
        >
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder={tr('სახელი ან სააგენტო...')} value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.items.length === 0 ? (
        <EmptyState icon={<Users size={30} />} title={tr('აგენტები ვერ მოიძებნა')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((a) => (
            <Link key={a.id} href={`/agents/${a.id}`} className="card flex gap-4 p-5 transition hover:border-brand-600 hover:shadow-lg">
              {a.avatar ? (
                <img src={a.avatar} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-100 text-xl font-bold text-brand-700">
                  {a.name.charAt(0)}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1 font-semibold">
                  {a.name} <BadgeCheck size={16} className="text-brand-600" />
                </p>
                {a.agencyName && (
                  <p className="flex items-center gap-1 text-sm text-muted">
                    <Briefcase size={14} /> {a.agencyName}
                  </p>
                )}
                <p className="mt-2 text-xs font-semibold text-brand-700">{a.listings ?? 0} {tr('განცხადება')}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
