'use client';

import { translateServerMessage, tr } from '@/i18n/core';
import { CircleCheck, CircleX, Clock, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { EmptyState, PageLoader, Pagination } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { api, getErrorMessage } from '@/lib/api';
import { cn, formatDate } from '@/lib/format';
import { formatAmount } from '@/lib/payments';
import type { Paginated, Payment } from '@/lib/types';

export const PAYMENT_STATUS = {
  paid: { label: 'გადახდილი', icon: <CircleCheck size={14} />, className: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'მოლოდინში', icon: <Clock size={14} />, className: 'bg-amber-50 text-amber-700' },
  failed: { label: 'ვერ შესრულდა', icon: <CircleX size={14} />, className: 'bg-rose-50 text-rose-700' },
};

export function paymentTitle(p: Payment, vipLabels?: Record<string, string>) {
  if (p.type === 'listing') return tr('განცხადების გამოქვეყნება');
  return tr('{0} · {1} დღე', vipLabels?.[p.vipLevel ?? ''] ?? 'VIP', p.days);
}

function Payments() {
  const { meta } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get('session_id');
  const canceled = params.get('canceled');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ page: number; result: Paginated<Payment> } | null>(null);
  const [verifying, setVerifying] = useState(Boolean(sessionId));
  const handled = useRef(false);

  // Stripe-დან დაბრუნებისას: გადახდის შემოწმება
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    if (canceled) {
      toast(tr('გადახდა გაუქმდა'));
      router.replace('/dashboard/payments');
      return;
    }
    if (!sessionId) return;
    api
      .get<{ message: string; payment: Payment }>(`/payments/verify?session_id=${sessionId}`)
      .then((res) =>
        res.data.payment.status === 'paid' ? toast.success(translateServerMessage(res.data.message)) : toast(translateServerMessage(res.data.message)),
      )
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        setVerifying(false);
        router.replace('/dashboard/payments');
      });
  }, [sessionId, canceled, router]);

  useEffect(() => {
    if (verifying) return;
    api.get<Paginated<Payment>>(`/payments?page=${page}`).then((res) => setData({ page, result: res.data }));
  }, [page, verifying]);

  if (verifying) {
    return (
      <div className="card grid place-items-center gap-3 p-16 text-center">
        <PageLoader />
        <p className="text-muted">{tr('გადახდა მოწმდება...')}</p>
      </div>
    );
  }
  if (!data) return <PageLoader />;

  const { result } = data;
  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">{tr('გადახდები')}</h1>

      {!meta?.payments.enabled && (
        <div className="mb-4 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          {tr('გადახდები ამჟამად გამორთულია - განცხადებები და VIP უფასოა.')}
        </div>
      )}

      {result.items.length === 0 ? (
        <EmptyState
          icon={<CreditCard size={30} />}
          title={tr('გადახდები ჯერ არ გაქვს')}
          text={tr('აქ გამოჩნდება განცხადების გამოქვეყნებისა და VIP-ის გადახდები')}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">{tr('სერვისი')}</th>
                <th className="px-4 py-3">{tr('განცხადება')}</th>
                <th className="px-4 py-3">{tr('თანხა')}</th>
                <th className="px-4 py-3">{tr('სტატუსი')}</th>
                <th className="px-4 py-3">{tr('თარიღი')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.items.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{paymentTitle(p, meta?.vipLevels)}</td>
                  <td className="px-4 py-3">
                    {p.property ? (
                      <Link href={`/properties/${p.property.id}`} className="line-clamp-1 text-brand-600 hover:underline">
                        {p.property.title}
                      </Link>
                    ) : (
                      <span className="text-muted">{tr('წაშლილია')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatAmount(p.amount, p.currency)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold',
                        PAYMENT_STATUS[p.status].className,
                      )}
                    >
                      {PAYMENT_STATUS[p.status].icon} {tr(PAYMENT_STATUS[p.status].label)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDate(p.paidAt ?? p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={result.pages} onChange={setPage} />
    </div>
  );
}

export default function PaymentsView() {
  return (
    <DashboardShell>
      <Payments />
    </DashboardShell>
  );
}
