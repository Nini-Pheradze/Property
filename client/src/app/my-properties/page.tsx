'use client';

import { tr } from '@/i18n/core';
import { CreditCard, Crown, Eye, LayoutGrid, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { EmptyState, Modal, PageLoader, SafeImage, Spinner, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { api, getErrorMessage } from '@/lib/api';
import { cn, formatDate, formatPrice, priceSuffix, timeAgo } from '@/lib/format';
import type { Paginated, Property, VipLevel } from '@/lib/types';
import { startListingPayment, startVipPayment } from '@/lib/payments';
import { useAuth } from '@/context/AuthContext';

const VIP_OPTIONS: Exclude<VipLevel, 'none'>[] = ['vip', 'vip_plus', 'super_vip'];
const VIP_COLORS = { vip: 'border-vip', vip_plus: 'border-vip-plus', super_vip: 'border-super-vip' };

function VipModal({ property, onClose, onSaved }: { property: Property; onClose: () => void; onSaved: (p: Property) => void }) {
  const { meta } = useApp();
  const { user } = useAuth();
  // გადახდები ჩართულია -> Stripe; გამორთულია (ან ადმინია) -> პირდაპირ ირთვება
  const paid = Boolean(meta?.payments.enabled) && user?.role !== 'admin';
  const [level, setLevel] = useState<Exclude<VipLevel, 'none'>>('vip');
  const [days, setDays] = useState(7);
  const [saving, setSaving] = useState(false);

  const save = async (lvl: VipLevel) => {
    setSaving(true);
    try {
      if (paid && lvl !== 'none') {
        await startVipPayment(property.id, lvl, days);
        return;
      }
      const res = await api.patch<{ property: Property }>(`/properties/${property.id}/vip`, { level: lvl, days });
      onSaved(res.data.property);
      toast.success(lvl === 'none' ? tr('VIP გაითიშა') : tr('{0} ჩაირთო {1} დღით', meta?.vipLevels[lvl], days));
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const price = (meta?.vipPricesPerDay[level] ?? 0) * days;

  return (
    <Modal open onClose={onClose} title={tr('VIP სტატუსი')}>
      <div className="space-y-2">
        {VIP_OPTIONS.map((v) => (
          <button
            key={v}
            onClick={() => setLevel(v)}
            className={cn(
              'flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition',
              level === v ? VIP_COLORS[v] : 'border-line',
            )}
          >
            <span className="flex items-center gap-3">
              <VipBadge level={v} />
              <span className="text-sm text-muted">
                {v === 'super_vip' ? tr('მთავარ გვერდზე + სიის თავში') : v === 'vip_plus' ? tr('სიის თავში, მაღალი პრიორიტეტი') : tr('სიის თავში')}
              </span>
            </span>
            <span className="text-sm font-semibold">{meta?.vipPricesPerDay[v]} {tr('₾/დღე')}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        {[1, 3, 7, 14, 30].map((d) => (
          <button key={d} onClick={() => setDays(d)} className={cn('chip flex-1 justify-center px-0', days === d && 'chip-active')}>
            {d} {tr('დღე')}
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
        <span className="text-sm text-muted">{paid ? tr('გადასახდელი') : tr('ჯამი (სადემონსტრაციო)')}</span>
        <span className="text-lg font-extrabold">{price} ₾</span>
      </div>

      <div className="mt-5 flex gap-2">
        {property.vipLevel !== 'none' && !paid && (
          <button onClick={() => save('none')} disabled={saving} className="btn-outline">
            {tr('გათიშვა')}
          </button>
        )}
        <button onClick={() => save(level)} disabled={saving} className="btn-primary flex-1">
          {saving ? <Spinner className="h-5 w-5 text-white" /> : <Crown size={18} />}{' '}
          {paid ? tr('გადახდა {0} ₾', price) : tr('ჩართვა')}
        </button>
      </div>
    </Modal>
  );
}

function MyPropertiesList() {
  const { currency } = useApp();
  const [items, setItems] = useState<Property[] | null>(null);
  const [vipFor, setVipFor] = useState<Property | null>(null);
  const [deleteFor, setDeleteFor] = useState<Property | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const pay = async (p: Property) => {
    setBusy(p.id);
    try {
      await startListingPayment(p.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(null);
    }
  };

  const load = useCallback(() => {
    api
      .get<Paginated<Property>>('/properties/mine?limit=50')
      .then((res) => setItems(res.data.items))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  useEffect(load, [load]);

  const replace = (p: Property) => setItems((list) => list?.map((x) => (x.id === p.id ? p : x)) ?? null);

  const bump = async (p: Property) => {
    setBusy(p.id);
    try {
      const res = await api.patch<{ property: Property }>(`/properties/${p.id}/bump`);
      replace(res.data.property);
      toast.success(tr('განცხადება ავიდა სიის თავში'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!deleteFor) return;
    setBusy(deleteFor.id);
    try {
      await api.delete(`/properties/${deleteFor.id}`);
      setItems((list) => list?.filter((x) => x.id !== deleteFor.id) ?? null);
      toast.success(tr('განცხადება წაიშალა'));
      setDeleteFor(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  if (!items) return <PageLoader />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{tr('ჩემი განცხადებები')}</h1>
          <p className="text-sm text-muted">{tr('სულ')} {items.length} {tr('განცხადება')}</p>
        </div>
        <Link href="/add" className="btn-primary">
          <Plus size={18} /> {tr('ახალი განცხადება')}
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid size={30} />}
          title={tr('ჯერ არ გაქვს განცხადება')}
          text={tr('დაამატე პირველი განცხადება რამდენიმე წუთში')}
          action={
            <Link href="/add" className="btn-primary">
              <Plus size={18} /> {tr('დამატება')}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((p) => (
            <div key={p.id} className="card flex flex-col gap-4 p-3 sm:flex-row sm:items-center">
              <Link href={`/properties/${p.id}`} className="relative shrink-0">
                <SafeImage src={p.images[0]} alt={p.title} className="aspect-[4/3] w-full rounded-xl sm:h-24 sm:w-32" />
                <VipBadge level={p.vipLevel} className="absolute left-2 top-2" />
                {p.listingStatus === 'pending_payment' && (
                  <span className="absolute inset-x-2 bottom-2 rounded-md bg-amber-500 py-0.5 text-center text-[11px] font-bold text-white">
                    {tr('გადასახდელი')}
                  </span>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <Link href={`/properties/${p.id}`} className="line-clamp-1 font-semibold hover:text-brand-600">
                  {p.title}
                </Link>
                <p className="mt-0.5 font-extrabold">
                  {formatPrice(p, currency)}
                  <span className="text-sm font-medium text-muted">{priceSuffix(p.dealType)}</span>
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <Eye size={13} /> {p.views} {tr('ნახვა')}
                  </span>
                  <span>{tr('განახლდა')} {timeAgo(p.bumpedAt)}</span>
                  {p.vipUntil && <span className="font-medium text-brand-700">{tr('VIP {0}-მდე', formatDate(p.vipUntil))}</span>}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {p.listingStatus === 'pending_payment' ? (
                  <button onClick={() => pay(p)} disabled={busy === p.id} className="btn-primary px-3">
                    <CreditCard size={16} /> {tr('გადახდა და გამოქვეყნება')}
                  </button>
                ) : (
                  <>
                    <button onClick={() => bump(p)} disabled={busy === p.id} className="btn-outline px-3" title={tr('სიის თავში აწევა')}>
                      <RefreshCw size={16} className={busy === p.id ? 'animate-spin' : ''} /> {tr('განახლება')}
                    </button>
                    <button onClick={() => setVipFor(p)} className="btn-outline px-3 text-amber-600">
                      <Crown size={16} /> VIP
                    </button>
                  </>
                )}
                <Link href={`/my-properties/${p.id}/edit`} className="btn-outline px-3" title={tr('რედაქტირება')}>
                  <Pencil size={16} />
                </Link>
                <button
                  onClick={() => setDeleteFor(p)}
                  className="btn-outline px-3 hover:border-rose-500 hover:text-rose-600"
                  title={tr('წაშლა')}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {vipFor && <VipModal property={vipFor} onClose={() => setVipFor(null)} onSaved={replace} />}

      <Modal open={Boolean(deleteFor)} onClose={() => setDeleteFor(null)} title={tr('განცხადების წაშლა')}>
        <p className="text-sm text-muted">
          {tr('ნამდვილად გინდა წაშალო „{0}“? ამ მოქმედების გაუქმება შეუძლებელია.', deleteFor?.title)}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={() => setDeleteFor(null)} className="btn-outline">
            {tr('გაუქმება')}
          </button>
          <button onClick={remove} disabled={busy === deleteFor?.id} className="btn-danger">
            <Trash2 size={16} /> {tr('წაშლა')}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function MyPropertiesPage() {
  return (
    <DashboardShell>
      <MyPropertiesList />
    </DashboardShell>
  );
}
