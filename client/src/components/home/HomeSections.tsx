'use client';

import { tr } from '@/i18n/core';
import { ArrowRight, Building2, Crown, Hotel, House, LandPlot, Plus, Store, TreePine } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PropertyGrid } from '@/components/property/PropertyCard';
import { api } from '@/lib/api';
import type { Paginated, Property, PropertyType } from '@/lib/types';

function SectionHeader({ title, href, icon }: { title: string; href: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="flex items-center gap-2 text-2xl font-extrabold">
        {icon}
        {title}
      </h2>
      <Link href={href} className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
        {tr('ყველას ნახვა')} <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function FeaturedSection() {
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ items: Property[] }>('/properties/featured?limit=8')
      .then((res) => setItems(res.data.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (!loading && items.length === 0) return null;

  return (
    <section className="container-page mt-12">
      <SectionHeader
        title="SUPER VIP"
        href="/properties?vip=super_vip"
        icon={
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-super-vip text-white">
            <Crown size={18} />
          </span>
        }
      />
      <PropertyGrid items={items} loading={loading} />
    </section>
  );
}

export function LatestSection() {
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Paginated<Property>>('/properties?vip=none&limit=8')
      .then((res) => setItems(res.data.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="container-page mt-14">
      <SectionHeader title={tr('ბოლოს დამატებული')} href="/properties" />
      <PropertyGrid items={items} loading={loading} />
    </section>
  );
}

const CATEGORIES: { type: PropertyType; label: string; icon: React.ReactNode }[] = [
  { type: 'apartment', label: 'ბინები', icon: <Building2 size={26} /> },
  { type: 'house', label: 'სახლები', icon: <House size={26} /> },
  { type: 'cottage', label: 'აგარაკები', icon: <TreePine size={26} /> },
  { type: 'commercial', label: 'კომერციული', icon: <Store size={26} /> },
  { type: 'land', label: 'მიწის ნაკვეთები', icon: <LandPlot size={26} /> },
  { type: 'hotel', label: 'სასტუმროები', icon: <Hotel size={26} /> },
];

export function CategoriesSection() {
  return (
    <section className="container-page mt-12">
      <h2 className="mb-5 text-2xl font-extrabold">{tr('რას ეძებ?')}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORIES.map((c) => (
          <Link
            key={c.type}
            href={`/properties?propertyType=${c.type}`}
            className="card group flex flex-col items-center gap-3 px-3 py-6 text-center transition hover:border-brand-600 hover:shadow-lg hover:shadow-brand-100"
          >
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
              {c.icon}
            </span>
            <span className="text-sm font-semibold">{tr(c.label)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="container-page mt-16">
      <div className="relative overflow-hidden rounded-3xl bg-brand-600 px-6 py-10 sm:px-12">
        <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-20 right-40 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{tr('გაყიდე ან გააქირავე სწრაფად')}</h2>
            <p className="mt-2 max-w-lg text-brand-100">
              {tr('განათავსე განცხადება რამდენიმე წუთში და ჩართე VIP, რომ ის ყველაზე მეტმა ნახოს.')}
            </p>
          </div>
          <Link href="/add" className="btn bg-surface px-6 py-3 text-brand-700 hover:bg-brand-50">
            <Plus size={18} /> {tr('განცხადების დამატება')}
          </Link>
        </div>
      </div>
    </section>
  );
}
