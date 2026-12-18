'use client';

import { getLang, tr } from '@/i18n/core';
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Hotel,
  House,
  LandPlot,
  Sparkles,
  Store,
  TreePine,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Select, Spinner } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/format';
import type { Property, PropertyInput, PropertyType } from '@/lib/types';
import ImageUploader from './ImageUploader';
import { startListingPayment } from '@/lib/payments';

const LocationPicker = dynamic(() => import('./LocationPicker'), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-2xl bg-slate-100" />,
});

const STEPS = ['ტიპი', 'მდებარეობა', 'პარამეტრები', 'ფოტოები', 'ფასი და კონტაქტი'];

const TYPE_ICONS: Record<PropertyType, React.ReactNode> = {
  apartment: <Building2 size={22} />,
  house: <House size={22} />,
  cottage: <TreePine size={22} />,
  land: <LandPlot size={22} />,
  commercial: <Store size={22} />,
  hotel: <Hotel size={22} />,
};

/** სერვერიდან მოსული განცხადება -> ფორმის მონაცემები (რედაქტირებისთვის) */
export function toInput(p: Property): PropertyInput {
  const { title, description, dealType, propertyType, status, condition, price, currency, city, district, street } = p;
  const { lat, lng, area, rooms, bedrooms, bathrooms, floor, totalFloors, amenities, images, contactName, contactPhone } = p;
  return {
    title, description, dealType, propertyType, status, condition, price, currency, city, district, street,
    lat, lng, area, rooms, bedrooms, bathrooms, floor, totalFloors, amenities, images, contactName, contactPhone,
  };
}

function emptyInput(name = '', phone = ''): PropertyInput {
  return {
    title: '',
    description: '',
    dealType: '',
    propertyType: '',
    status: null,
    condition: null,
    price: '',
    currency: 'USD',
    city: '',
    district: null,
    street: '',
    lat: null,
    lng: null,
    area: '',
    rooms: null,
    bedrooms: null,
    bathrooms: null,
    floor: null,
    totalFloors: null,
    amenities: [],
    images: [],
    contactName: name,
    contactPhone: phone,
  };
}

/** ქართული "-ში": თბილისი -> თბილისში, ვაკე -> ვაკეში, ძველი ბათუმი -> ძველ ბათუმში */
function locative(place: string): string {
  // ბოლო "ი" იკვეცება (ძველი ბათუმი -> ძველ ბათუმში)
  const words = place.trim().split(' ').map((w) => (w.endsWith('ი') ? w.slice(0, -1) : w));
  words[words.length - 1] += 'ში';
  return words.join(' ');
}

/** რიცხვის ველი: ცარიელი -> null */
function NumField({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: number | null | '';
  onChange: (v: number | null) => void;
  suffix?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="relative">
        <input
          className="input"
          inputMode="numeric"
          value={value ?? ''}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^\d.-]/g, '');
            onChange(raw === '' ? null : Number(raw));
          }}
        />
        {suffix && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

export default function PropertyForm({ initial, propertyId }: { initial?: PropertyInput; propertyId?: string }) {
  const router = useRouter();
  const { meta } = useApp();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PropertyInput>(initial ?? emptyInput(user?.name, user?.phone));

  const set = <K extends keyof PropertyInput>(key: K, value: PropertyInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const isEdit = Boolean(propertyId);
  const districts = form.city ? (meta?.cities[form.city] ?? []) : [];
  const showRooms = form.propertyType !== 'land';
  const showFloors = form.propertyType === 'apartment' || form.propertyType === 'commercial' || form.propertyType === 'hotel';

  /** ყოველი ნაბიჯის შემოწმება შემდეგზე გადასვლამდე */
  const validateStep = (): string | null => {
    if (step === 0 && (!form.dealType || !form.propertyType)) return tr('აირჩიე გარიგების და ქონების ტიპი');
    if (step === 1 && (!form.city || form.street.trim().length < 2)) return tr('მიუთითე ქალაქი და მისამართი');
    if (step === 2) {
      if (!form.area) return tr('მიუთითე ფართი');
      if (form.title.trim().length < 5) return tr('სათაური მინიმუმ 5 სიმბოლო');
    }
    if (step === 4) {
      if (!form.price) return tr('მიუთითე ფასი');
      if (form.contactName.trim().length < 2 || form.contactPhone.trim().length < 9) return tr('მიუთითე საკონტაქტო ინფორმაცია');
    }
    return null;
  };

  const next = () => {
    const error = validateStep();
    if (error) return toast.error(error);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const autoTitle = () => {
    if (!meta || !form.dealType || !form.propertyType) return;
    const place = form.district || form.city;
    // meta უკვე არჩეულ ენაზეა: "იყიდება 3 ოთახიანი ბინა ვაკეში" / "For sale 3-room apartment in Vake"
    const parts =
      getLang() === 'en'
        ? [
            meta.dealTypes[form.dealType],
            form.rooms && showRooms ? `${form.rooms}-room` : '',
            meta.propertyTypes[form.propertyType].toLowerCase(),
            place ? `in ${tr(place)}` : '',
          ]
        : [
            meta.dealTypes[form.dealType],
            form.rooms && showRooms ? `${form.rooms} ოთახიანი` : '',
            meta.propertyTypes[form.propertyType].toLowerCase(),
            place ? locative(place) : '',
          ];
    set('title', parts.filter(Boolean).join(' '));
  };

  const submit = async () => {
    const error = validateStep();
    if (error) return toast.error(error);
    setSaving(true);
    try {
      const body = { ...form, district: form.district || null };
      const res = isEdit
        ? await api.patch<{ property: Property }>(`/properties/${propertyId}`, body)
        : await api.post<{ property: Property }>('/properties', body);
      const created = res.data.property;

      // გამოქვეყნება ფასიანია -> Stripe-ის გადახდის გვერდზე გადავდივართ
      if (!isEdit && created.listingStatus === 'pending_payment') {
        toast.success(tr('განცხადება შენახულია - გადადიხარ გადახდის გვერდზე...'));
        try {
          await startListingPayment(created.id);
        } catch (err) {
          toast.error(getErrorMessage(err));
          router.push('/my-properties');
        }
        return;
      }

      toast.success(isEdit ? tr('ცვლილებები შენახულია') : tr('განცხადება დაემატა!'));
      router.push(`/properties/${created.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{isEdit ? tr('განცხადების რედაქტირება') : tr('განცხადების დამატება')}</h1>

      {/* ნაბიჯები */}
      <ol className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <li key={s} className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              className={cn(
                'flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition',
                i === step && 'bg-brand-600 text-white',
                i < step && 'bg-brand-50 text-brand-700 hover:bg-brand-100',
                i > step && 'bg-surface text-slate-400',
              )}
            >
              <span
                className={cn(
                  'grid h-6 w-6 place-items-center rounded-full text-xs',
                  i === step ? 'bg-surface text-brand-700' : i < step ? 'bg-brand-600 text-white' : 'bg-slate-100',
                )}
              >
                {i < step ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              {tr(s)}
            </button>
            {i < STEPS.length - 1 && <span className="h-px w-4 bg-line" />}
          </li>
        ))}
      </ol>

      <div className="card mt-6 p-5 sm:p-8">
        {/* 1. ტიპი */}
        {step === 0 && (
          <div className="space-y-7">
            <div>
              <span className="label">{tr('გარიგების ტიპი')}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(meta?.dealTypes ?? {}).map(([k, v]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => set('dealType', k as PropertyInput['dealType'])}
                    className={cn(
                      'rounded-xl border-2 px-3 py-3.5 text-sm font-semibold transition',
                      form.dealType === k ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line hover:border-slate-300',
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">{tr('ქონების ტიპი')}</span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Object.entries(meta?.propertyTypes ?? {}).map(([k, v]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => set('propertyType', k as PropertyType)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition',
                      form.propertyType === k
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-line hover:border-slate-300',
                    )}
                  >
                    <span className={form.propertyType === k ? 'text-brand-600' : 'text-slate-400'}>
                      {TYPE_ICONS[k as PropertyType]}
                    </span>
                    {v}
                  </button>
                ))}
              </div>
            </div>
            {form.propertyType !== 'land' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="label">{tr('სტატუსი')}</span>
                  <Select
                    value={form.status ?? ''}
                    onChange={(v) => set('status', (v || null) as PropertyInput['status'])}
                    options={meta?.statuses ?? {}}
                    placeholder={tr('არ არის მითითებული')}
                  />
                </div>
                <div>
                  <span className="label">{tr('მდგომარეობა')}</span>
                  <Select
                    value={form.condition ?? ''}
                    onChange={(v) => set('condition', (v || null) as PropertyInput['condition'])}
                    options={meta?.conditions ?? {}}
                    placeholder={tr('არ არის მითითებული')}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. მდებარეობა */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="label">{tr('ქალაქი *')}</span>
                <Select
                  value={form.city}
                  onChange={(v) => setForm((f) => ({ ...f, city: v, district: null }))}
                  options={Object.keys(meta?.cities ?? {})}
                  placeholder={tr('აირჩიე ქალაქი')}
                />
              </div>
              <div>
                <span className="label">{tr('უბანი')}</span>
                <Select
                  value={form.district ?? ''}
                  onChange={(v) => set('district', v || null)}
                  options={districts}
                  placeholder={districts.length ? tr('აირჩიე უბანი') : '—'}
                  disabled={!districts.length}
                />
              </div>
            </div>
            <label className="block">
              <span className="label">{tr('მისამართი *')}</span>
              <input
                className="input"
                placeholder={tr('მაგ. ჭავჭავაძის გამზ. 45')}
                value={form.street}
                onChange={(e) => set('street', e.target.value)}
              />
            </label>
            <div>
              <span className="label">{tr('მონიშნე რუკაზე (არასავალდებულო)')}</span>
              <LocationPicker lat={form.lat} lng={form.lng} onChange={(lat, lng) => setForm((f) => ({ ...f, lat, lng }))} />
              {form.lat !== null && (
                <p className="mt-2 text-xs text-muted">
                  {form.lat}, {form.lng}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 3. პარამეტრები */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <NumField label={tr('ფართი *')} value={form.area} onChange={(v) => set('area', v ?? '')} suffix={tr('მ²')} />
              {showRooms && (
                <>
                  <NumField label={tr('ოთახები')} value={form.rooms} onChange={(v) => set('rooms', v)} />
                  <NumField label={tr('საძინებლები')} value={form.bedrooms} onChange={(v) => set('bedrooms', v)} />
                  <NumField label={tr('სველი წერტილები')} value={form.bathrooms} onChange={(v) => set('bathrooms', v)} />
                </>
              )}
              {showFloors && (
                <>
                  <NumField label={tr('სართული')} value={form.floor} onChange={(v) => set('floor', v)} />
                  <NumField label={tr('სართულიანობა')} value={form.totalFloors} onChange={(v) => set('totalFloors', v)} />
                </>
              )}
            </div>

            {form.propertyType !== 'land' && (
              <div>
                <span className="label">{tr('კეთილმოწყობა')}</span>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(meta?.amenities ?? {}).map(([k, v]) => {
                    const on = form.amenities.includes(k);
                    return (
                      <button
                        type="button"
                        key={k}
                        onClick={() =>
                          set('amenities', on ? form.amenities.filter((a) => a !== k) : [...form.amenities, k])
                        }
                        className={cn('chip', on && 'chip-active')}
                      >
                        {on && <Check size={14} strokeWidth={3} />}
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label mb-0">{tr('სათაური *')}</span>
                <button
                  type="button"
                  onClick={autoTitle}
                  className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Sparkles size={14} /> {tr('ავტომატურად შევსება')}
                </button>
              </div>
              <input
                className="input"
                maxLength={120}
                placeholder={tr('მაგ. იყიდება 3 ოთახიანი ბინა ვაკეში')}
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
              />
            </div>
            <label className="block">
              <span className="label">{tr('აღწერა')}</span>
              <textarea
                className="input min-h-36 resize-y"
                maxLength={5000}
                placeholder={tr('აღწერე ქონება: ხედი, რემონტი, ინფრასტრუქტურა...')}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </label>
          </div>
        )}

        {/* 4. ფოტოები */}
        {step === 3 && (
          <div>
            <p className="mb-4 text-sm text-muted">
              {tr('ფოტოებიანი განცხადება გაცილებით მეტ ნახვას იღებს. პირველი ფოტო იქნება მთავარი.')}
            </p>
            <ImageUploader images={form.images} onChange={(images) => set('images', images)} />
          </div>
        )}

        {/* 5. ფასი და კონტაქტი */}
        {step === 4 && (
          <div className="space-y-6">
            {!isEdit && meta?.payments.enabled && meta.payments.listingFee > 0 && user?.role !== 'admin' && (
              <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
                {tr('განცხადების გამოქვეყნების საფასური:')} <b>{meta.payments.listingFee} ₾</b>{tr('. „გამოქვეყნებაზე“ დაჭერის შემდეგ გადახვალ Stripe-ის უსაფრთხო გადახდის გვერდზე.')}
              </div>
            )}
            <div>
              <span className="label">{tr('ფასი *')}</span>
              <div className="flex gap-2">
                <input
                  className="input text-lg font-semibold"
                  inputMode="numeric"
                  placeholder="0"
                  value={form.price}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    set('price', raw ? Number(raw) : '');
                  }}
                />
                <div className="flex shrink-0 rounded-xl border border-line bg-slate-50 p-1">
                  {(['USD', 'GEL'] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => set('currency', c)}
                      className={cn(
                        'rounded-lg px-4 font-bold transition',
                        form.currency === c ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500',
                      )}
                    >
                      {c === 'USD' ? '$' : '₾'}
                    </button>
                  ))}
                </div>
              </div>
              {form.dealType === 'rent' && <p className="mt-1.5 text-xs text-muted">{tr('თვიური ქირა')}</p>}
              {form.dealType === 'daily' && <p className="mt-1.5 text-xs text-muted">{tr('ფასი ერთ დღეზე')}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">{tr('საკონტაქტო სახელი *')}</span>
                <input className="input" value={form.contactName} onChange={(e) => set('contactName', e.target.value)} />
              </label>
              <label className="block">
                <span className="label">{tr('ტელეფონი *')}</span>
                <input
                  className="input"
                  placeholder="555 12 34 56"
                  value={form.contactPhone}
                  onChange={(e) => set('contactPhone', e.target.value)}
                />
              </label>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className={cn('btn-outline', step === 0 && 'invisible')}
          >
            <ChevronLeft size={18} /> {tr('უკან')}
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={next} className="btn-primary px-6">
              {tr('შემდეგი')} <ChevronRight size={18} />
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={saving} className="btn-primary px-6">
              {saving ? <Spinner className="h-5 w-5 text-white" /> : <Check size={18} />}
              {isEdit
                ? tr('შენახვა')
                : meta?.payments.enabled && meta.payments.listingFee > 0 && user?.role !== 'admin'
                  ? tr('გადახდა ({0} ₾) და გამოქვეყნება', meta.payments.listingFee)
                  : tr('გამოქვეყნება')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
