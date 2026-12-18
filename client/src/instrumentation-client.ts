/**
 * Sentry - შეცდომების აღრიცხვა ბრაუზერში.
 * Next.js ამ ფაილს ავტომატურად უშვებს საიტის ჩატვირთვამდე.
 * თუ NEXT_PUBLIC_SENTRY_DSN ცარიელია - Sentry გამორთულია.
 */
import * as Sentry from '@sentry/react';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.2,
  });
}
