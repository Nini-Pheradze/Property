'use client';

import { tr } from '@/i18n/core';
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  DoorOpen,
  Eye,
  Hash,
  Heart,
  Layers,
  MapPin,
  Maximize,
  Pencil,
  Phone,
  SearchX,
  Share2,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { EmptyState, PageLoader, Spinner, VipBadge } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { cn, formatDate, formatPerSqm, formatPrice, priceSuffix, shortId, timeAgo } from '@/lib/format';
import type { Property } from '@/lib/types';
import Gallery from './Gallery';
import InquiryForm from './InquiryForm';
import { PropertyGrid } from './PropertyCard';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div className="grid h-80 place-items-center rounded-2xl bg-slate-100">
      <Spinner />
    </div>
  ),
});

function Spec({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface text-brand-600 shadow-sm">{icon}</span>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

export default function PropertyDetail() {
  const { id } = useParams<{ id: string }>();
  const { meta, currency, setCurrency, isFavorite, toggleFavorite } = useApp();
  const { user } = useAuth();

  // მონაცემები ინახება id-სთან ერთად - სხვა განცხადებაზე გადასვლისას ავტომატურად "loading" ხდება
  const [state, setState] = useState<{ id: string; property: Property | null } | null>(null);
  const [similar, setSimilar] = useState<{ id: string; items: Property[] } | null>(null);
  const [phoneShownFor, setPhoneShownFor] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ property: Property }>(`/properties/${id}`)
      .then((res) => setState({ id, property: res.data.property }))
      .catch(() => setState({ id, property: null }));
    api
      .get<{ items: Property[] }>(`/properties/${id}/similar`)
      .then((res) => setSimilar({ id, items: res.data.items }))
      .catch(() => setSimilar({ id, items: [] }));
  }, [id]);

  const status = state?.id !== id ? 'loading' : state.property ? 'ok' : 'notfound';
  const property = state?.id === id ? state.property : null;
  const similarItems = similar?.id === id ? similar.items : [];
  const showPhone = phoneShownFor === id;

  if (status === 'loading') return <PageLoader />;
  if (status === 'notfound' || !property) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={<SearchX size={30} />}
          title={tr('განცხადება ვერ მოიძებნა')}
          text={tr('შესაძლოა წაშლილია ან ბმული არასწორია')}
          action={
            <Link href="/properties" className="btn-primary">
              {tr('ყველა განცხადება')}
            </Link>
          }
        />
      </div>
    );
  }

  const p = property;
  const isOwner = user && (user.id === p.ownerId || user.role === 'admin');
  const fav = isFavorite(p.id);

  const params: [string, string | number | null | undefined][] = [
    [tr('გარიგების ტიპი'), meta?.dealTypes[p.dealType]],
    [tr('ქონების ტიპი'), meta?.propertyTypes[p.propertyType]],
    [tr('სტატუსი'), p.status ? meta?.statuses[p.status] : null],
    [tr('მდგომარეობა'), p.condition ? meta?.conditions[p.condition] : null],
    [tr('ფართი'), tr('{0} მ²', p.area)],
    [tr('ოთახები'), p.rooms],
    [tr('საძინებლები'), p.bedrooms],
    [tr('სველი წერტილი'), p.bathrooms],
    [tr('სართული'), p.floor !== null ? `${p.floor}${p.totalFloors ? ` / ${p.totalFloors}` : ''}` : null],
  ];

  const share = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success(tr('ბმული დაკოპირდა'));
  };

  return (
    <div className="container-page py-6 pb-24 lg:pb-6">
      {/* breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-brand-600">
          {tr('მთავარი')}
        </Link>
        <ChevronRight size={14} />
        <Link href={`/properties?dealType=${p.dealType}`} className="hover:text-brand-600">
          {meta?.dealTypes[p.dealType]}
        </Link>
        <ChevronRight size={14} />
        <Link href={`/properties?dealType=${p.dealType}&city=${p.city}`} className="hover:text-brand-600">
          {tr(p.city)}
        </Link>
        <ChevronRight size={14} />
        <span className="text-slate-700">{shortId(p.id)}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* მარცხენა სვეტი */}
        <div className="min-w-0 space-y-8">
          <Gallery images={p.images} title={p.title} />

          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <VipBadge level={p.vipLevel} />
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                {meta?.dealTypes[p.dealType]}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-muted">
              <MapPin size={16} /> {[p.street, p.district && tr(p.district), tr(p.city)].filter(Boolean).join(', ')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Spec icon={<Maximize size={20} />} label={tr('ფართი')} value={tr('{0} მ²', p.area)} />
            {p.rooms !== null && <Spec icon={<DoorOpen size={20} />} label={tr('ოთახი')} value={p.rooms} />}
            {p.bedrooms !== null && <Spec icon={<BedDouble size={20} />} label={tr('საძინებელი')} value={p.bedrooms} />}
            {p.floor !== null && (
              <Spec icon={<Layers size={20} />} label={tr('სართული')} value={`${p.floor}${p.totalFloors ? `/${p.totalFloors}` : ''}`} />
            )}
            {p.bathrooms !== null && <Spec icon={<Bath size={20} />} label={tr('სველი წერტ.')} value={p.bathrooms} />}
            {p.status && <Spec icon={<Building2 size={20} />} label={tr('სტატუსი')} value={meta?.statuses[p.status]} />}
          </div>

          {p.description && (
            <section>
              <h2 className="mb-3 text-xl font-bold">{tr('აღწერა')}</h2>
              <p className="whitespace-pre-line leading-relaxed text-slate-700">{p.description}</p>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-xl font-bold">{tr('პარამეტრები')}</h2>
            <dl className="card divide-y divide-line">
              {params
                .filter(([, v]) => v !== null && v !== undefined && v !== '')
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-5 py-3 text-sm">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          {p.amenities.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl font-bold">{tr('კეთილმოწყობა')}</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {p.amenities.map((a) => (
                  <span key={a} className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                      <Check size={14} strokeWidth={3} />
                    </span>
                    {meta?.amenities[a] ?? a}
                  </span>
                ))}
              </div>
            </section>
          )}

          {p.lat !== null && p.lng !== null && (
            <section>
              <h2 className="mb-3 text-xl font-bold">{tr('მდებარეობა')}</h2>
              <MapView items={[p]} single height={320} />
            </section>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <Hash size={15} /> ID: {shortId(p.id)}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar size={15} /> {tr('დამატებულია:')} {formatDate(p.createdAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <Eye size={15} /> {p.views} {tr('ნახვა')}
            </span>
          </div>
        </div>

        {/* მარჯვენა სვეტი: ფასი და კონტაქტი */}
        <aside>
          <div className="card sticky top-20 space-y-5 p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <p className="text-3xl font-extrabold">
                  {formatPrice(p, currency)}
                  <span className="text-base font-medium text-muted">{priceSuffix(p.dealType)}</span>
                </p>
                <div className="flex rounded-full border border-line bg-slate-50 p-0.5 text-sm font-semibold">
                  {(['GEL', 'USD'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setCurrency(c)}
                      className={cn(
                        'rounded-full px-2.5 py-0.5',
                        currency === c ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500',
                      )}
                    >
                      {c === 'GEL' ? '₾' : '$'}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1 text-sm text-muted">{formatPerSqm(p, currency)}</p>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              {p.owner?.avatar ? (
                <img src={p.owner.avatar} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                  {p.contactName.charAt(0)}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1 font-semibold">
                  {p.contactName}
                  {p.owner?.agentVerified && <BadgeCheck size={16} className="shrink-0 text-brand-600" />}
                </p>
                {p.owner?.accountType === 'agent' ? (
                  <Link href={`/agents/${p.owner.id}`} className="text-xs font-medium text-brand-600 hover:underline">
                    {tr('აგენტი')}{p.owner.agencyName ? ` · ${p.owner.agencyName}` : ''} →
                  </Link>
                ) : (
                  <p className="text-xs text-muted">{tr('მესაკუთრე · განახლდა')} {timeAgo(p.bumpedAt)}</p>
                )}
              </div>
            </div>

            {showPhone ? (
              <a href={`tel:${p.contactPhone.replace(/\s/g, '')}`} className="btn-primary w-full py-3 text-base">
                <Phone size={18} /> {p.contactPhone}
              </a>
            ) : (
              <button onClick={() => setPhoneShownFor(id)} className="btn-primary w-full py-3 text-base">
                <Phone size={18} /> {tr('ნომრის ჩვენება')}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => toggleFavorite(p.id)} className={cn('btn-outline', fav && 'border-rose-200 text-rose-600')}>
                <Heart size={17} className={fav ? 'fill-rose-500 text-rose-500' : ''} />
                {fav ? tr('შენახულია') : tr('შენახვა')}
              </button>
              <button onClick={share} className="btn-outline">
                <Share2 size={17} /> {tr('გაზიარება')}
              </button>
            </div>

            {isOwner ? (
              <Link href={`/my-properties/${p.id}/edit`} className="btn-ghost w-full border border-dashed border-line">
                <Pencil size={16} /> {tr('რედაქტირება')}
              </Link>
            ) : (
              <div className="border-t border-line pt-4">
                <InquiryForm propertyId={p.id} title={p.title} />
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* მობილური: ფასი და დარეკვა ეკრანის ქვედა ნაწილში */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] lg:hidden">
        <p className="text-lg font-extrabold">
          {formatPrice(p, currency)}
          <span className="text-xs font-medium text-muted">{priceSuffix(p.dealType)}</span>
        </p>
        <a href={`tel:${p.contactPhone.replace(/\s/g, '')}`} className="btn-primary">
          <Phone size={17} /> {tr('დარეკვა')}
        </a>
      </div>

      {similarItems.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-extrabold">{tr('მსგავსი განცხადებები')}</h2>
          <PropertyGrid items={similarItems} />
        </section>
      )}
    </div>
  );
}
