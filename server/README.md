# Property API (server)

Express 5 + TypeScript + MongoDB (Mongoose).
`MONGO_URI`-ის გარეშე მონაცემები ინახება `data/db.json`-ში - ასე ლოკალურად ბაზის გარეშეც მუშაობს.

## გაშვება

```bash
npm install
copy .env.example .env      # Mac/Linux: cp .env.example .env
# .env-ში ჩასვი MONGO_URI (MongoDB Atlas)
npm run seed                # სატესტო მონაცემები
npm run dev                 # http://localhost:5000/api/health
```

## სტრუქტურა (`src/data`)
```
data/
├── types.ts          ტიპები (User, Property, ...)
├── repositories.ts   ინტერფეისები (findMany, create, ...)
├── index.ts          ირჩევს: MONGO_URI ? MongoDB : JSON
├── mongo/            models.ts (Mongoose სქემები), index.ts (მოთხოვნები)
└── json/             დროებითი JSON ბაზა
```

| ანგარიში | ელ-ფოსტა | პაროლი |
|---|---|---|
| ადმინი | admin@example.com | admin123 |
| მესაკუთრე | user@example.com | user123 |
| აგენტი | agent@example.com | agent123 |
| მყიდველი | buyer@example.com | buyer123 |

## რა ჩაირთვება `.env`-ით (ყველა არასავალდებულოა)

| ცვლადი | რას რთავს | ცარიელის შემთხვევაში |
|---|---|---|
| `MONGO_URI` | MongoDB | `data/db.json` |
| `GOOGLE_CLIENT_ID` | Google-ით შესვლა | ღილაკი არ ჩანს |
| `SMTP_*` | წერილები (დადასტურება, პაროლის აღდგენა, მოთხოვნები) | წერილი ტერმინალში იბეჭდება |
| `BREVO_API_KEY` | წერილები HTTP API-ით (Render-ისთვის, სადაც SMTP დაბლოკილია) | SMTP / ტერმინალი |
| `STRIPE_SECRET_KEY` | გადახდები (გამოქვეყნება + VIP) | ყველაფერი უფასოა |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook (Render-ზე) | გადახდა მოწმდება redirect-ის შემდეგ |
| `LISTING_FEE` | გამოქვეყნების ფასი ლარში | 5 |
| `SENTRY_DSN` | შეცდომების აღრიცხვა | გამორთულია |
| `CLOUDINARY_*` | ფოტოები Cloudinary-ზე | `uploads/` საქაღალდე |

## Stripe (test რეჟიმი)
1. dashboard.stripe.com → ჩართე **Test mode** → Developers → API keys → `sk_test_...` → `STRIPE_SECRET_KEY`
2. ტესტური ბარათი: `4242 4242 4242 4242`, ნებისმიერი მომავალი თარიღი და CVC
3. Webhook (Render-ზე ატვირთვის შემდეგ): Developers → Webhooks → Add endpoint →
   `https://შენი-api.onrender.com/api/payments/webhook`, მოვლენა `checkout.session.completed` → Signing secret → `STRIPE_WEBHOOK_SECRET`

## როლები
- `role`: `user` | `admin`
- `accountType`: `buyer` (ვეძებ) | `owner` (მესაკუთრე) | `agent` (აგენტი - ადმინი ადასტურებს)
- განცხადების დამატება: მხოლოდ `owner`/`agent`/ადმინი, დადასტურებული ელ-ფოსტით

## API (მოკლედ)

**ავტორიზაცია:** `POST /api/auth/register`, `/login`, `/google`, `/2fa/login` · `GET/PATCH /api/auth/me` · `PATCH /api/auth/password`
· `POST /api/auth/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password` · `POST /api/auth/2fa/setup`, `/2fa/enable`, `/2fa/disable`

**განცხადებები:** `GET /api/properties` (ფილტრები), `/featured`, `/mine`, `/:id`, `/:id/similar` · `POST /api/properties` · `PATCH/DELETE /:id` · `PATCH /:id/bump`, `/:id/vip`

**მოთხოვნები:** `POST /api/properties/:id/inquiries` · `GET /api/inquiries/received`, `/sent` · `PATCH /api/inquiries/:id`

**გადახდები:** `POST /api/payments/listing/:propertyId`, `/vip/:propertyId` · `GET /api/payments`, `/payments/verify` · `POST /api/payments/webhook`

**სხვა:** `GET /api/meta`, `/dashboard`, `/agents`, `/agents/:id`, `/favorites`, `/favorites/ids` · `POST /api/favorites/:id`, `/uploads`

**ადმინი:** `GET /api/admin/stats`, `/admin/users`, `/admin/payments` · `PATCH /api/admin/users/:id` · `GET /api/debug-sentry`

ავტორიზაცია: ჰედერი `Authorization: Bearer <token>`.
