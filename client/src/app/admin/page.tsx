'use client';

import { Ban, Building2, CircleCheck, Crown, Eye, Heart, Search, Shield, Trash2, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import RequireAuth from '@/components/RequireAuth';
import { Modal, Pagination, SafeImage, Select, Spinner, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage, toQuery } from '@/lib/api';
import { cn, formatDate, formatPrice } from '@/lib/format';
import type { DealType, Paginated, Property, User, VipLevel } from '@/lib/types';

interface Stats {
  users: number;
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
      toast.success('VIP განახლდა');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleteFor) return;
    try {
      await api.delete(`/properties/${deleteFor.id}`);
      toast.success('განცხადება წაიშალა');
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
        <input className="input pl-10" placeholder="ძებნა სათაურით, მისამართით..." value={q} onChange={(e) => setQ(e.target.value)} />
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
                <th className="px-4 py-3">განცხადება</th>
                <th className="px-4 py-3">ფასი</th>
                <th className="px-4 py-3">ნახვები</th>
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
                          {p.city} · {formatDate(p.createdAt)}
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
                      title="წაშლა"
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

      <Modal open={Boolean(deleteFor)} onClose={() => setDeleteFor(null)} title="განცხადების წაშლა">
        <p className="text-sm text-muted">წავშალოთ „{deleteFor?.title}“?</p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => setDeleteFor(null)} className="btn-outline">
            გაუქმება
          </button>
          <button onClick={remove} className="btn-danger">
            <Trash2 size={16} /> წაშლა
          </button>
        </div>
      </Modal>
    </div>
  );
}

function UsersTab() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState({ q: '', page: 1 });
  const [data, setData] = useState<Paginated<User> | null>(null);

  const load = useCallback(() => {
    api
      .get<Paginated<User>>(`/admin/users?${toQuery(query)}`)
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [query]);

  useEffect(load, [load]);

  const update = async (u: User, changes: Partial<Pick<User, 'isBlocked' | 'role'>>) => {
    try {
      await api.patch(`/admin/users/${u.id}`, changes);
      toast.success('მომხმარებელი განახლდა');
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
        <input className="input pl-10" placeholder="სახელი, ელ-ფოსტა, ტელეფონი..." value={q} onChange={(e) => setQ(e.target.value)} />
      </form>

      {!data ? (
        <div className="grid h-40 place-items-center">
          <Spinner />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">მომხმარებელი</th>
                <th className="px-4 py-3">ტელეფონი</th>
                <th className="px-4 py-3">როლი</th>
                <th className="px-4 py-3">სტატუსი</th>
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
                      {u.role === 'admin' ? 'ადმინი' : 'მომხმარებელი'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.isBlocked ? (
                      <span className="flex items-center gap-1 text-rose-600">
                        <Ban size={14} /> დაბლოკილი
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <CircleCheck size={14} /> აქტიური
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== me?.id && (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => update(u, { role: u.role === 'admin' ? 'user' : 'admin' })}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          <Shield size={14} /> {u.role === 'admin' ? 'ადმინის მოხსნა' : 'ადმინად'}
                        </button>
                        <button
                          onClick={() => update(u, { isBlocked: !u.isBlocked })}
                          className={cn('btn px-3 py-1.5 text-xs', u.isBlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}
                        >
                          {u.isBlocked ? 'განბლოკვა' : 'დაბლოკვა'}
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

function AdminDashboard() {
  const { meta } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<'properties' | 'users'>('properties');

  useEffect(() => {
    api
      .get<Stats>('/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [tab]);

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
        <Shield className="text-brand-600" /> ადმინ-პანელი
      </h1>

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={<Building2 size={22} />} label="განცხადებები" value={stats.properties.total} color="bg-brand-600" />
            <StatCard icon={<Users size={22} />} label="მომხმარებლები" value={stats.users} color="bg-emerald-500" />
            <StatCard icon={<Eye size={22} />} label="ნახვები" value={stats.properties.totalViews} color="bg-amber-500" />
            <StatCard icon={<Heart size={22} />} label="რჩეულებში" value={stats.favorites} color="bg-rose-500" />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-3 font-semibold">გარიგების ტიპის მიხედვით</h3>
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
                <Crown size={16} className="text-amber-500" /> VIP განცხადებები
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {(['super_vip', 'vip_plus', 'vip', 'none'] as VipLevel[]).map((v) => (
                  <div key={v} className="rounded-xl bg-slate-50 p-3">
                    <div className="mb-1">{v === 'none' ? <span className="text-xs text-muted">ჩვეულებრივი</span> : <VipBadge level={v} />}</div>
                    <p className="text-xl font-extrabold">{stats.properties.byVipLevel[v]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <div className="mb-4 mt-8 flex gap-1 border-b border-line">
        {(
          [
            ['properties', 'განცხადებები'],
            ['users', 'მომხმარებლები'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              '-mb-px border-b-2 px-4 pb-3 text-sm font-semibold',
              tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'properties' ? <PropertiesTab /> : <UsersTab />}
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
