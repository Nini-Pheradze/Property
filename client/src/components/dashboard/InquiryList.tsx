'use client';

import { tr } from '@/i18n/core';
import { Check, Inbox, Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { EmptyState, PageLoader, Pagination, SafeImage } from '@/components/ui';
import { api, getErrorMessage, toQuery } from '@/lib/api';
import { cn, timeAgo } from '@/lib/format';
import type { Inquiry, InquiryStatus, Paginated } from '@/lib/types';

const STATUS: Record<InquiryStatus, { label: string; className: string }> = {
  new: { label: 'ახალი', className: 'bg-emerald-50 text-emerald-700' },
  read: { label: 'წაკითხული', className: 'bg-slate-100 text-slate-600' },
  closed: { label: 'დახურული', className: 'bg-slate-100 text-slate-400' },
};

/** შემოსული (received) ან გაგზავნილი (sent) მოთხოვნები */
export default function InquiryList({ mode }: { mode: 'received' | 'sent' }) {
  const [filter, setFilter] = useState<InquiryStatus | ''>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Inquiry> | null>(null);

  const load = useCallback(() => {
    api
      .get<Paginated<Inquiry>>(`/inquiries/${mode}?${toQuery({ status: filter, page })}`)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [mode, filter, page]);

  useEffect(load, [load]);

  const setStatus = async (inquiry: Inquiry, status: InquiryStatus) => {
    try {
      await api.patch(`/inquiries/${inquiry.id}`, { status });
      setData((d) => d && { ...d, items: d.items.map((i) => (i.id === inquiry.id ? { ...i, status } : i)) });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const received = mode === 'received';

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{received ? tr('შემოსული მოთხოვნები') : tr('ჩემი მოთხოვნები')}</h1>
        {received && (
          <div className="flex gap-1 rounded-xl border border-line bg-surface p-1 text-sm">
            {(['', 'new', 'read', 'closed'] as const).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setFilter(s);
                  setPage(1);
                }}
                className={cn('rounded-lg px-3 py-1.5 font-medium', filter === s ? 'bg-brand-600 text-white' : 'text-slate-600')}
              >
                {s ? tr(STATUS[s].label) : tr('ყველა')}
              </button>
            ))}
          </div>
        )}
      </div>

      {!data ? (
        <PageLoader />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<Inbox size={30} />}
          title={received ? tr('მოთხოვნები ჯერ არ არის') : tr('ჯერ არავისთვის მოგიწერია')}
          text={
            received
              ? tr('როცა ვინმე შენს განცხადებაზე შეტყობინებას გამოგიგზავნის, აქ გამოჩნდება')
              : tr('განცხადების გვერდზე „შეტყობინების გაგზავნით“ დაუკავშირდები მესაკუთრეს ან აგენტს')
          }
          action={
            !received && (
              <Link href="/properties" className="btn-primary">
                {tr('განცხადებების ნახვა')}
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((i) => (
            <div
              key={i.id}
              className={cn('card p-4', received && i.status === 'new' && 'border-emerald-300 ring-2 ring-emerald-100')}
              onMouseEnter={() => received && i.status === 'new' && setStatus(i, 'read')}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                {i.property ? (
                  <Link href={`/properties/${i.property.id}`} className="flex min-w-0 items-center gap-3 hover:text-brand-700">
                    <SafeImage src={i.property.image ?? undefined} alt="" className="h-12 w-16 shrink-0 rounded-lg" />
                    <span className="min-w-0">
                      <span className="line-clamp-1 text-sm font-semibold">{i.property.title}</span>
                      <span className="text-xs text-muted">{tr(i.property.city)}</span>
                    </span>
                  </Link>
                ) : (
                  <span className="text-sm text-muted">{tr('განცხადება წაშლილია')}</span>
                )}
                <div className="flex items-center gap-2">
                  <span className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', STATUS[i.status].className)}>
                    {tr(STATUS[i.status].label)}
                  </span>
                  <span className="text-xs text-muted">{timeAgo(i.createdAt)}</span>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">{i.message}</p>

              {received && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span className="font-semibold">{i.name}</span>
                    <a href={`tel:${i.phone.replace(/\s/g, '')}`} className="flex items-center gap-1 text-brand-600 hover:underline">
                      <Phone size={14} /> {i.phone}
                    </a>
                    <a href={`mailto:${i.email}`} className="flex items-center gap-1 text-brand-600 hover:underline">
                      <Mail size={14} /> {i.email}
                    </a>
                  </div>
                  {i.status !== 'closed' && (
                    <button onClick={() => setStatus(i, 'closed')} className="btn-outline px-3 py-1.5 text-xs">
                      <Check size={14} /> {tr('დახურვა')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {data && <Pagination page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
