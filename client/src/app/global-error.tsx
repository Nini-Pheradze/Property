'use client';

/** layout-ის დონის შეცდომა (როცა მთელი საიტი ვერ ჩაიტვირთა) */
import { tr } from '@/i18n/core';
import * as Sentry from '@sentry/react';
import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ka">
      <body style={{ fontFamily: 'sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <div style={{ textAlign: 'center' }}>
          <h1>{tr('რაღაც შეცდომა მოხდა')}</h1>
          <button onClick={reset} style={{ padding: '10px 20px', borderRadius: 10, border: 0, background: '#2563eb', color: '#fff' }}>
            {tr('თავიდან ცდა')}
          </button>
        </div>
      </body>
    </html>
  );
}
