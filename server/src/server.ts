// Sentry ყველაზე პირველი უნდა ჩაიტვირთოს, რომ დანარჩენ მოდულებს "დააკვირდეს"
import { Sentry, sentryEnabled } from './instrument';
import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { stripeWebhook } from './controllers/payment.controller';
import { errorHandler, notFoundHandler } from './middleware/error';
import routes from './routes';
import { emailMode } from './services/email';
import { paymentsEnabled } from './services/payments';
import { databaseMode } from './data';
import { storageMode, UPLOAD_DIR } from './services/storage';

const app = express();

// Render/Vercel proxy-ის უკან რეალური IP-სთვის (rate limit-ს სჭირდება)
app.set('trust proxy', 1);

// CORS: საიტს (CLIENT_URL) და მობილურ აპს (Origin-ის გარეშე) უშვებს
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin.replace(/\/+$/, '') === env.clientUrl) return callback(null, true);
      callback(null, false);
    },
  }),
);
// Stripe webhook - ხელმოწერის შესამოწმებლად "raw" body სჭირდება, ამიტომ express.json()-მდეა
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json({ limit: '1mb' }));

// ლოკალურად ატვირთული ფოტოები
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.use('/api', routes);

app.use(notFoundHandler);

// Sentry აღრიცხავს 500-იან შეცდომებს (AppError-ები 4xx არ იგზავნება), მერე ჩვენი handler პასუხობს
if (sentryEnabled) Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`🏠 Server running on ${env.serverUrl}`);
  console.log(`   ფოტოები: ${storageMode === 'cloudinary' ? 'Cloudinary' : 'ლოკალური (uploads/)'}`);
  console.log(`   ელ-ფოსტა: ${emailMode === 'brevo' ? 'Brevo API' : emailMode === 'smtp' ? 'SMTP' : 'ტერმინალში (SMTP არ არის დაყენებული)'}`);
  console.log(`   გადახდები: ${paymentsEnabled ? 'Stripe' : 'გამორთული (უფასო)'}`);
  console.log(`   Sentry: ${sentryEnabled ? 'ჩართული' : 'გამორთული'}`);
  console.log(`   ბაზა: ${databaseMode === 'mongo' ? 'MongoDB' : 'JSON ფაილი (data/db.json)'}`);
});
