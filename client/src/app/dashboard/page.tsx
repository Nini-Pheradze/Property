'use client';

import { tr } from '@/i18n/core';
import { ArrowRight, Crown, Eye, Heart, Inbox, LayoutGrid, Plus, Search, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import DashboardShell, { panelTitle } from '@/components/dashboard/DashboardShell';
import { PageLoader, SafeImage, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { cn, formatPrice } from '@/lib/format';
import type { AccountType, Property } from '@/lib/types';

interface DashboardData {
  accountType: AccountType;
  favorites: number;
  sentInquiries: number;
  listings?: number;
  pendingPayment?: number;
  activeVip?: number;
  totalViews?: number;
  savedByOthers?: number;
  inquiriesTotal?: number;
  inquiriesNew?: number;
  topListings?: Property[];
}

function Stat({ icon, label, value, color, href }: { icon: React.ReactNode; label: string; value: number; color: string; href?: string }) {
  const body = (
    <div className="card flex items-center gap-4 p-5 transition hover:shadow-md">
      <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white', color)}>{icon}</span>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="text-2xl font-extrabold">{value.toLocaleString('ka-GE')}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function Overview() {
  const { user } = useAuth();
  const { currency } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.get<DashboardData>('/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data || !user) return <PageLoader />;
  const seller = data.listings !== undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-brand-700">{panelTitle(user)}</p>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{tr('გამარჯობა,')} {user.name.split(' ')[0]}!</h1>
        </div>
        {seller ? (
          <Link href="/add" className="btn-primary">
            <Plus size={18} /> {tr('ახალი განცხადება')}
          </Link>
        ) : (
          <Link href="/properties" className="btn-primary">
            <Search size={18} /> {tr('ძებნა')}
          </Link>
        )}
      </div>

      {seller ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon={<LayoutGrid size={22} />} label={tr('განცხადებები')} value={data.listings!} color="bg-brand-600" href="/my-properties" />
          <Stat icon={<Eye size={22} />} label={tr('ნახვები სულ')} value={data.totalViews!} color="bg-amber-500" />
          <Stat
            icon={<Inbox size={22} />}
            label={tr('მოთხოვნები ({0} ახალი)', data.inquiriesNew)}
            value={data.inquiriesTotal!}
            color="bg-emerald-500"
            href="/dashboard/inquiries"
          />
          <Stat icon={<Heart size={22} />} label={tr('შეინახეს რჩეულებში')} value={data.savedByOthers!} color="bg-rose-500" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Stat icon={<Heart size={22} />} label={tr('რჩეულები')} value={data.favorites} color="bg-rose-500" href="/favorites" />
          <Stat icon={<Send size={22} />} label={tr('გაგზავნილი მოთხოვნები')} value={data.sentInquiries} color="bg-brand-600" href="/dashboard/requests" />
        </div>
      )}

      {seller && data.pendingPayment! > 0 && (
        <Link
          href="/my-properties"
          className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-900"
        >
          <span className="font-semibold">{data.pendingPayment} {tr('განცხადება ელოდება გადახდას და ჯერ არ ჩანს საიტზე')}</span>
          <ArrowRight size={18} />
        </Link>
      )}

      {seller && data.inquiriesNew! > 0 && (
        <Link
          href="/dashboard/inquiries"
          className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800"
        >
          <span className="flex items-center gap-2 font-semibold">
            <Inbox size={18} /> {data.inquiriesNew} {tr('ახალი მოთხოვნა გელოდება')}
          </span>
          <ArrowRight size={18} />
        </Link>
      )}

      {seller && data.topListings!.length > 0 && (
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">{tr('ყველაზე ნანახი განცხადებები')}</h2>
            <span className="flex items-center gap-1 text-sm text-muted">
              <Crown size={15} className="text-amber-500" /> {tr('აქტიური VIP:')} {data.activeVip}
            </span>
          </div>
          <div className="divide-y divide-line">
            {data.topListings!.map((p) => (
              <Link key={p.id} href={`/properties/${p.id}`} className="flex items-center gap-3 py-3 hover:text-brand-700">
                <SafeImage src={p.images[0]} alt="" className="h-12 w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold">{p.title}</p>
                  <p className="text-xs text-muted">{formatPrice(p, currency)}</p>
                </div>
                <VipBadge level={p.vipLevel} />
                <span className="flex items-center gap-1 text-sm text-muted">
                  <Eye size={14} /> {p.views}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!seller && (
        <div className="card flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">{tr('გინდა ქონების გაყიდვა ან გაქირავება?')}</h2>
            <p className="text-sm text-muted">{tr('პროფილში შეცვალე ანგარიშის ტიპი „მესაკუთრე“ ან „აგენტი“.')}</p>
          </div>
          <Link href="/profile" className="btn-outline">
            {tr('პროფილის შეცვლა')}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell>
      <Overview />
    </DashboardShell>
  );
}
