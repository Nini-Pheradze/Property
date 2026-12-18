'use client';

import { tr } from '@/i18n/core';
import Link from 'next/link';
import Logo from './Logo';

const COLUMNS = [
  {
    title: 'ძებნა',
    links: [
      { href: '/properties?dealType=sale', label: 'იყიდება' },
      { href: '/properties?dealType=rent', label: 'ქირავდება' },
      { href: '/properties?dealType=daily', label: 'ქირავდება დღიურად' },
      { href: '/properties?propertyType=house', label: 'სახლები' },
    ],
  },
  {
    title: 'ქალაქები',
    links: [
      { href: '/properties?city=თბილისი', label: 'თბილისი' },
      { href: '/properties?city=ბათუმი', label: 'ბათუმი' },
      { href: '/properties?city=ქუთაისი', label: 'ქუთაისი' },
      { href: '/properties?city=გუდაური', label: 'გუდაური' },
    ],
  },
  {
    title: 'ანგარიში',
    links: [
      { href: '/add', label: 'განცხადების დამატება' },
      { href: '/my-properties', label: 'ჩემი განცხადებები' },
      { href: '/favorites', label: 'რჩეულები' },
      { href: '/profile', label: 'პროფილი' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand-900 text-white/75">
      <div className="container-page grid gap-10 py-12 md:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            {tr('იყიდე, გაყიდე და იქირავე უძრავი ქონება მთელ საქართველოში - მარტივად და სწრაფად.')}
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="mb-3 text-sm font-semibold text-white">{tr(col.title)}</h3>
            <ul className="space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white">
                    {tr(l.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page py-5 text-xs text-white/50">
          {tr('© Property - სასწავლო პროექტი.')}
        </div>
      </div>
    </footer>
  );
}
