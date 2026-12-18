'use client';

import { tr } from '@/i18n/core';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PropertyGrid } from '@/components/property/PropertyCard';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { EmptyState } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { api } from '@/lib/api';
import type { Paginated, Property } from '@/lib/types';

function FavoritesList() {
  const { favoriteIds } = useApp();
  const [items, setItems] = useState<Property[] | null>(null);

  useEffect(() => {
    api
      .get<Paginated<Property>>('/favorites?limit=50')
      .then((res) => setItems(res.data.items))
      .catch(() => setItems([]));
  }, []);

  // გულზე დაჭერით წაშლილი განცხადება სიიდანაც ქრება
  const visible = items?.filter((p) => favoriteIds.has(p.id)) ?? [];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold sm:text-3xl">{tr('რჩეულები')}</h1>
      {items && visible.length === 0 ? (
        <EmptyState
          icon={<Heart size={30} />}
          title={tr('რჩეულები ცარიელია')}
          text={tr('მოწონებულ განცხადებებს გულის ღილაკით შეინახავ და აქ ნახავ')}
          action={
            <Link href="/properties" className="btn-primary">
              {tr('განცხადებების ნახვა')}
            </Link>
          }
        />
      ) : (
        <PropertyGrid items={visible} loading={!items} cols={3} />
      )}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <DashboardShell>
      <FavoritesList />
    </DashboardShell>
  );
}
