'use client';

import { tr } from '@/i18n/core';
import { BadgeCheck, Briefcase, FileBadge, Phone, UserX } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PropertyGrid } from '@/components/property/PropertyCard';
import { EmptyState, PageLoader } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Agent, Property } from '@/lib/types';

export default function AgentProfile() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ id: string; agent: Agent | null; listings: Property[] } | null>(null);

  useEffect(() => {
    api
      .get<{ agent: Agent; listings: Property[] }>(`/agents/${id}`)
      .then((res) => setData({ id, ...res.data }))
      .catch(() => setData({ id, agent: null, listings: [] }));
  }, [id]);

  if (!data || data.id !== id) return <PageLoader />;
  if (!data.agent) {
    return (
      <div className="container-page py-16">
        <EmptyState icon={<UserX size={30} />} title={tr('აგენტი ვერ მოიძებნა')} action={<Link href="/agents" className="btn-primary">{tr('ყველა აგენტი')}</Link>} />
      </div>
    );
  }

  const a = data.agent;
  return (
    <div className="container-page py-8">
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        {a.avatar ? (
          <img src={a.avatar} alt="" referrerPolicy="no-referrer" className="h-24 w-24 rounded-full object-cover" />
        ) : (
          <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-brand-100 text-4xl font-extrabold text-brand-700">
            {a.name.charAt(0)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold">
            {a.name} {a.agentVerified && <BadgeCheck className="text-brand-600" />}
          </h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {a.agencyName && (
              <span className="flex items-center gap-1">
                <Briefcase size={14} /> {a.agencyName}
              </span>
            )}
            {a.licenseNumber && (
              <span className="flex items-center gap-1">
                <FileBadge size={14} /> {tr('ლიცენზია:')} {a.licenseNumber}
              </span>
            )}
            <span>{tr('Property-ზე {0}-დან', formatDate(a.createdAt))}</span>
          </div>
          {a.bio && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">{a.bio}</p>}
        </div>
        {a.phone && (
          <a href={`tel:${a.phone.replace(/\s/g, '')}`} className="btn-primary shrink-0">
            <Phone size={18} /> {a.phone}
          </a>
        )}
      </div>

      <h2 className="mb-5 mt-10 text-xl font-extrabold">{tr('აგენტის განცხადებები ({0})', data.listings.length)}</h2>
      <PropertyGrid items={data.listings} />
    </div>
  );
}
