'use client';

import { tr } from '@/i18n/core';
import { House } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="text-7xl font-extrabold text-brand-600">404</p>
        <h1 className="mt-3 text-2xl font-bold">{tr('გვერდი ვერ მოიძებნა')}</h1>
        <p className="mt-2 text-muted">{tr('შესაძლოა ბმული არასწორია ან გვერდი წაშლილია')}</p>
        <Link href="/" className="btn-primary mt-6">
          <House size={18} /> {tr('მთავარზე დაბრუნება')}
        </Link>
      </div>
    </div>
  );
}
