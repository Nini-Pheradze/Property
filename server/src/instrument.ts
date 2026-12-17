/**
 * Sentry - შეცდომების აღრიცხვა სერვერზე.
 * ეს ფაილი server.ts-ში ყველაზე პირველი უნდა იყოს დაიმპორტებული.
 * თუ .env-ში SENTRY_DSN ცარიელია - Sentry გამორთულია.
 */
import 'dotenv/config';
import * as Sentry from '@sentry/node';

export const sentryEnabled = Boolean(process.env.SENTRY_DSN);

if (sentryEnabled) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    // რამდენი მოთხოვნის სიჩქარე ჩაიწეროს (0.2 = 20%)
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE) || 0.2,
  });
}

export { Sentry };
