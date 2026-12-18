'use client';

import { tr } from '@/i18n/core';
import { BadgeCheck, Ban, Building2, CircleCheck, Crown, Eye, Inbox, Search, Shield, Trash2, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import RequireAuth from '@/components/RequireAuth';
import { Modal, Pagination, SafeImage, Select, Spinner, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage, toQuery } from '@/lib/api';
import { cn, formatDate, formatPrice } from '@/lib/format';
import type { DealType, Paginated, Payment, Property, User, VipLevel } from '@/lib/types';
import { formatAmount } from '@/lib/payments';
import { PAYMENT_STATUS, paymentTitle } from '@/app/dashboard/payments/PaymentsView';

interface Stats {
  users: number;
  accountTypes: Record<'buyer' | 'owner' | 'agent', number>;
  inquiries: number;
  pendingAgents: number;
  favorites: number;
  properties: {
    total: number;
    totalViews: number;
    byDealType: Record<DealType, number>;
    byVipLevel: Record<VipLevel, number>;
  };
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={cn('grid h-12 w-12 place-items-center rounded-xl text-white', color)}>{icon}</span>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="text-2xl font-extrabold">{value.toLocaleString('ka-GE')}</p>
      </div>
    </div>
  );
}

function PropertiesTab() {
  const { meta, currency } = useApp();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState({ q: '', page: 1 });
  const [data, setData] = useState<Paginated<Property> | null>(null);
  const [deleteFor, setDeleteFor] = useState<Property | null>(null);

  const load = useCallback(() => {
    api
      .get<Paginated<Property>>(`/properties?${toQuery({ ...query, limit: 15 })}`)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [query]);

  useEffect(load, [load]);

  const setVip = async (p: Property, level: string) => {
    try {
      await api.patch(`/properties/${p.id}/vip`, { level, days: 30 });
      toast.success(tr('VIP განახლდა'));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleteFor) return;
    try {
      await api.delete(`/properties/${deleteFor.id}`);
      toast.success(tr('განცხადება წაიშალა'));
      setDeleteFor(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ q, page: 1 });
        }}
        className="relative mb-4 max-w-md"
      >
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder={tr('ძებნა სათაურით, მისამართით...')} value={q} onChange={(e) => setQ(e.target.value)} />
      </form>

      {!data ? (
        <div className="grid h-40 place-items-center">
          <Spinner />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-line bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">{tr('განცხადება')}</th>
                <th className="px-4 py-3">{tr('ფასი')}</th>
                <th className="px-4 py-3">{tr('ნახვები')}</th>
                <th className="px-4 py-3">VIP</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <Link href={`/properties/${p.id}`} className="flex items-center gap-3">
                      <SafeImage src={p.images[0]} alt="" className="h-12 w-16 shrink-0 rounded-lg" />
                      <span className="min-w-0">
                        <span className="line-clamp-1 font-semibold hover:text-brand-600">{p.title}</span>
                        <span className="text-xs text-muted">
                          {tr(p.city)} · {formatDate(p.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{formatPrice(p, currency)}</td>
                  <td className="px-4 py-3">{p.views}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={p.vipLevel}
                      onChange={(v) => setVip(p, v)}
                      options={meta?.vipLevels ?? {}}
                      className="w-36 py-1.5"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setDeleteFor(p)}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title={tr('წაშლა')}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={query.page} pages={data.pages} onChange={(page) => setQuery((q) => ({ ...q, page }))} />}

      <Modal open={Boolean(deleteFor)} onClose={() => setDeleteFor(null)} title={tr('განცხადების წაშლა')}>
        <p className="text-sm text-muted">{tr('წავშალოთ „{0}“?', deleteFor?.title)}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => setDeleteFor(null)} className="btn-outline">
            {tr('გაუქმება')}
          </button>
          <button onClick={remove} className="btn-danger">
            <Trash2 size={16} /> {tr('წაშლა')}
          </button>
        </div>
      </Modal>
    </div>
  );
}

const USER_FILTERS = [
  { key: 'all', label: 'ყველა', params: {} },
  { key: 'owner', label: 'მესაკუთრეები', params: { accountType: 'owner' } },
  { key: 'agent', label: 'აგენტები', params: { accountType: 'agent' } },
  { key: 'pending', label: 'დასადასტურებელი აგენტები', params: { accountType: 'agent', pending: '1' } },
  { key: 'buyer', label: 'მყიდველები', params: { accountType: 'buyer' } },
] as const;

function UsersTab({ initialFilter = 'all' }: { initialFilter?: (typeof USER_FILTERS)[number]['key'] }) {
  const { user: me } = useAuth();
  const { meta } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState({ q: '', page: 1 });
  const [data, setData] = useState<Paginated<User> | null>(null);

  const load = useCallback(() => {
    api
      .get<Paginated<User>>(
        `/admin/users?${toQuery({ ...query, ...USER_FILTERS.find((f) => f.key === filter)!.params })}`,
      )
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [query, filter]);

  useEffect(load, [load]);

  const update = async (u: User, changes: Partial<Pick<User, 'isBlocked' | 'role' | 'agentVerified'>>) => {
    try {
      await api.patch(`/admin/users/${u.id}`, changes);
      toast.success(tr('მომხმარებელი განახლდა'));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ q, page: 1 });
        }}
        className="relative mb-4 max-w-md"
      >
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder={tr('სახელი, ელ-ფოსტა, ტელეფონი...')} value={q} onChange={(e) => setQ(e.target.value)} />
      </form>

      <div className="mb-4 flex flex-wrap gap-2">
        {USER_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => {
              setFilter(f.key);
              setQuery((prev) => ({ ...prev, page: 1 }));
            }}
            className={cn('chip py-1.5', filter === f.key && 'chip-active')}
          >
            {tr(f.label)}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="grid h-40 place-items-center">
          <Spinner />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">{tr('მომხმარებელი')}</th>
                <th className="px-4 py-3">{tr('ტელეფონი')}</th>
                <th className="px-4 py-3">{tr('ტიპი / როლი')}</th>
                <th className="px-4 py-3">{tr('სტატუსი')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">{u.phone}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-xs font-semibold',
                        u.role === 'admin' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {u.role === 'admin' ? tr('ადმინი') : meta?.accountTypes[u.accountType] ?? u.accountType}
                    </span>
                    {u.accountType === 'agent' && (
                      <p className="mt-1 text-xs text-muted">
                        {u.agencyName || '—'} · {u.licenseNumber || tr('ლიცენზიის გარეშე')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.isBlocked ? (
                      <span className="flex items-center gap-1 text-rose-600">
                        <Ban size={14} /> {tr('დაბლოკილი')}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <CircleCheck size={14} /> {tr('აქტიური')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== me?.id && (
                      <div className="flex justify-end gap-2">
                        {u.accountType === 'agent' && (
                          <button
                            onClick={() => update(u, { agentVerified: !u.agentVerified })}
                            className={cn(
                              'btn px-3 py-1.5 text-xs',
                              u.agentVerified ? 'bg-slate-100 text-slate-600' : 'bg-brand-600 text-white hover:bg-brand-700',
                            )}
                          >
                            <BadgeCheck size={14} /> {u.agentVerified ? tr('დადასტურების გაუქმება') : tr('აგენტის დადასტურება')}
                          </button>
                        )}
                        <button
                          onClick={() => update(u, { role: u.role === 'admin' ? 'user' : 'admin' })}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          <Shield size={14} /> {u.role === 'admin' ? tr('ადმინის მოხსნა') : tr('ადმინად')}
                        </button>
                        <button
                          onClick={() => update(u, { isBlocked: !u.isBlocked })}
                          className={cn('btn px-3 py-1.5 text-xs', u.isBlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}
                        >
                          {u.isBlocked ? tr('განბლოკვა') : tr('დაბლოკვა')}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={query.page} pages={data.pages} onChange={(page) => setQuery((q) => ({ ...q, page }))} />}
    </div>
  );
}

function PaymentsTab() {
  const { meta } = useApp();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<
    (Paginated<Payment> & { stats: { paidCount: number; revenue: number; byType: { listing: number; vip: number } } }) | null
  >(null);

  useEffect(() => {
    api.get(`/admin/payments?page=${page}`).then((res) => setData(res.data));
  }, [page]);

  if (!data) {
    return (
      <div className="grid h-40 place-items-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-muted">{tr('შემოსავალი სულ')}</p>
          <p className="text-2xl font-extrabold">{formatAmount(data.stats.revenue)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">{tr('გამოქვეყნების საფასური')}</p>
          <p className="text-2xl font-extrabold">{formatAmount(data.stats.byType.listing)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">VIP</p>
          <p className="text-2xl font-extrabold">{formatAmount(data.stats.byType.vip)}</p>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line bg-slate-50 text-left text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">{tr('მომხმარებელი')}</th>
              <th className="px-4 py-3">{tr('სერვისი')}</th>
              <th className="px-4 py-3">{tr('თანხა')}</th>
              <th className="px-4 py-3">{tr('სტატუსი')}</th>
              <th className="px-4 py-3">{tr('თარიღი')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{p.user?.name ?? '—'}</p>
                  <p className="text-xs text-muted">{p.user?.email}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{paymentTitle(p, meta?.vipLevels)}</p>
                  <p className="line-clamp-1 text-xs text-muted">{p.property?.title ?? tr('წაშლილი განცხადება')}</p>
                </td>
                <td className="px-4 py-3 font-semibold">{formatAmount(p.amount, p.currency)}</td>
                <td className="px-4 py-3">
                  <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold', PAYMENT_STATUS[p.status].className)}>
                    {tr(PAYMENT_STATUS[p.status].label)}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">{formatDate(p.paidAt ?? p.createdAt)}</td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  {tr('გადახდები ჯერ არ არის')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}

function AdminDashboard() {
  const { meta } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<'properties' | 'users' | 'payments'>('properties');
  const [userFilter, setUserFilter] = useState<'all' | 'pending'>('all');

  useEffect(() => {
    api
      .get<Stats>('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [tab]);

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
        <Shield className="text-brand-600" /> {tr('ადმინ-პანელი')}
      </h1>

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={<Building2 size={22} />} label={tr('განცხადებები')} value={stats.properties.total} color="bg-brand-600" />
            <StatCard
              icon={<Users size={22} />}
              label={tr('მომხმარებლები ({0} მეს. · {1} აგ.)', stats.accountTypes.owner, stats.accountTypes.agent)}
              value={stats.users}
              color="bg-emerald-500"
            />
            <StatCard icon={<Eye size={22} />} label={tr('ნახვები')} value={stats.properties.totalViews} color="bg-amber-500" />
            <StatCard icon={<Inbox size={22} />} label={tr('მოთხოვნები')} value={stats.inquiries} color="bg-rose-500" />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-3 font-semibold">{tr('გარიგების ტიპის მიხედვით')}</h3>
              {Object.entries(stats.properties.byDealType).map(([k, v]) => (
                <div key={k} className="mb-2">
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{meta?.dealTypes[k as DealType]}</span>
                    <span className="font-semibold">{v}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-brand-600"
                      style={{ width: `${stats.properties.total ? (v / stats.properties.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <Crown size={16} className="text-amber-500" /> {tr('VIP განცხადებები')}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {(['super_vip', 'vip_plus', 'vip', 'none'] as VipLevel[]).map((v) => (
                  <div key={v} className="rounded-xl bg-slate-50 p-3">
                    <div className="mb-1">{v === 'none' ? <span className="text-xs text-muted">{tr('ჩვეულებრივი')}</span> : <VipBadge level={v} />}</div>
                    <p className="text-xl font-extrabold">{stats.properties.byVipLevel[v]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {stats && stats.pendingAgents > 0 && (
        <button
          onClick={() => {
            setUserFilter('pending');
            setTab('users');
          }}
          className="mt-4 flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-left text-amber-900"
        >
          <span className="flex items-center gap-2 font-semibold">
            <BadgeCheck size={18} /> {stats.pendingAgents} {tr('აგენტი ელოდება დადასტურებას')}
          </span>
          <span className="text-sm underline">{tr('ნახვა')}</span>
        </button>
      )}

      <div className="mb-4 mt-8 flex gap-1 border-b border-line">
        {(
          [
            ['properties', tr('განცხადებები')],
            ['users', tr('მომხმარებლები')],
            ['payments', tr('გადახდები')],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => {
              setTab(k);
              setUserFilter('all');
            }}
            className={cn(
              '-mb-px border-b-2 px-4 pb-3 text-sm font-semibold',
              tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'properties' && <PropertiesTab />}
      {tab === 'users' && <UsersTab key={userFilter} initialFilter={userFilter} />}
      {tab === 'payments' && <PaymentsTab />}
    </div>
  );
}

export default function AdminPage() {
  return (
    <RequireAuth admin>
      <AdminDashboard />
    </RequireAuth>
  );
}
