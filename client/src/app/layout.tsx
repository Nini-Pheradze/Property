import type { Metadata } from 'next';
import { Suspense } from 'react';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/noto-sans-georgian/400.css';
import '@fontsource/noto-sans-georgian/500.css';
import '@fontsource/noto-sans-georgian/600.css';
import '@fontsource/noto-sans-georgian/700.css';
import '@fontsource/noto-sans-georgian/800.css';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import VerifyBanner from '@/components/auth/VerifyBanner';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import Providers from '@/components/Providers';
import { THEME_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: {
    default: 'Property - უძრავი ქონება საქართველოში',
    template: '%s | Property',
  },
  description: 'იყიდება, ქირავდება და ქირავდება დღიურად - ბინები, სახლები და კომერციული ფართები მთელ საქართველოში.',
};

function HeaderFallback() {
  return <div className="h-16 border-b border-line bg-surface" />;
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ka" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <Providers>
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <VerifyBanner />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
