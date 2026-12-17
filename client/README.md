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
│   ├── my-properties/    ჩემი განცხადებები (+ [id]/edit)
│   ├── favorites/        რჩეულები
│   ├── profile/          პროფილი
│   ├── admin/            ადმინ-პანელი
│   └── login/, register/
├── components/
│   ├── layout/           Header, Footer, Logo
│   ├── home/             მთავარი გვერდის სექციები
│   ├── property/         ბარათი, ფილტრები, გალერეა, ფორმა, რუკა
│   ├── auth/             შესვლა/რეგისტრაცია
│   └── ui/               ღილაკები, Select, Modal, Pagination...
├── context/              AuthContext (მომხმარებელი), AppContext (ვალუტა, რჩეულები, meta)
└── lib/                  api.ts (axios), types.ts, format.ts
```

## ფერები
`src/app/globals.css` → `@theme` ბლოკი. მთავარი ფერის შესაცვლელად შეცვალე `--color-brand-*`.

## Vercel
Root Directory: `client` · Environment Variable: `NEXT_PUBLIC_API_URL=https://შენი-api.onrender.com/api`
