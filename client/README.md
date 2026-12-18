# Property - საიტი (Next.js)

## გაშვება
```bash
npm install
copy .env.local.example .env.local   # Mac/Linux: cp .env.local.example .env.local
npm run dev                           # http://localhost:3000
```
სერვერი (`server`) პარალელურად უნდა იყოს გაშვებული: `http://localhost:5000`.

## სტრუქტურა
```
src/
├── app/                  გვერდები (Next.js App Router)
│   ├── page.tsx          მთავარი
│   ├── properties/       სია + ფილტრები, [id] - დეტალური
│   ├── add/              განცხადების დამატება (5 ნაბიჯი)
│   ├── dashboard/        პანელი: მიმოხილვა, inquiries, requests, payments
│   ├── my-properties/    ჩემი განცხადებები (+ [id]/edit)
│   ├── favorites/        რჩეულები
│   ├── profile/          პროფილი, აგენტის პროფილი, უსაფრთხოება (2FA)
│   ├── agents/           აგენტების სია და საჯარო პროფილი
│   ├── admin/            ადმინ-პანელი (განცხადებები, მომხმარებლები, აგენტები, გადახდები)
│   ├── login/, register/, verify-email/, forgot-password/, reset-password/
│   └── error.tsx, global-error.tsx   შეცდომები -> Sentry
├── instrumentation-client.ts   Sentry (ბრაუზერი)
├── components/
│   ├── dashboard/        DashboardShell (პანელის მენიუ), InquiryList
│   ├── layout/           Header, Footer, Logo
│   ├── home/             მთავარი გვერდის სექციები
│   ├── property/         ბარათი, ფილტრები, გალერეა, ფორმა, რუკა
│   ├── auth/             შესვლა/რეგისტრაცია, Google, 2FA, ელ-ფოსტის დადასტურება
│   └── ui/               ღილაკები, Select, Modal, Pagination...
├── context/              AuthContext (მომხმარებელი), AppContext (ვალუტა, რჩეულები, meta)
└── lib/                  api.ts (axios), types.ts, format.ts, payments.ts (Stripe)
```

## ფერები
`src/app/globals.css` → `@theme` ბლოკი. მთავარი ფერის შესაცვლელად შეცვალე `--color-brand-*`.

## `.env.local`
| ცვლადი | რისთვის |
|---|---|
| `NEXT_PUBLIC_API_URL` | სერვერის მისამართი |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google-ით შესვლა (ცარიელი - ღილაკი არ ჩანს) |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry (ცარიელი - გამორთულია) |

`.env.local`-ის შეცვლის შემდეგ `npm run dev` თავიდან გაუშვი.

## Vercel
Root Directory: `client` · Environment Variable: `NEXT_PUBLIC_API_URL=https://შენი-api.onrender.com/api`
