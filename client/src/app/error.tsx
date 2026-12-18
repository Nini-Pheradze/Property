'use client';

/** გვერდის შეცდომა: Sentry-ში იგზავნება და მომხმარებელს ლამაზი შეტყობინება ეჩვენება */
import { tr } from '@/i18n/core';
import * as Sentry from '@sentry/react';
import { RotateCcw, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-rose-600">
          <TriangleAlert size={30} />
        </div>
        <h1 className="text-2xl font-bold">{tr('რაღაც შეცდომა მოხდა')}</h1>
        <p className="mt-2 text-muted">{tr('შეცდომა უკვე აღვრიცხეთ. სცადე თავიდან.')}</p>
        <button onClick={reset} className="btn-primary mt-6">
          <RotateCcw size={18} /> {tr('თავიდან ცდა')}
        </button>
      </div>
    </div>
  );
}
