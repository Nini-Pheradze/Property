import 'dotenv/config';

const port = Number(process.env.PORT) || 5000;

export const env = {
  port,
  isProduction: process.env.NODE_ENV === 'production',
  serverUrl: (process.env.SERVER_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  /** დამატებითი დაშვებული მისამართები, მძიმით. * ნებისმიერ ნაწილს ნიშნავს: https://property-*.vercel.app */
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  usdToGel: Number(process.env.USD_TO_GEL) || 2.7,
  /** Google Cloud Console -> Credentials -> OAuth Client ID (Web application) */
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  /** ელ-ფოსტის გაგზავნა (Gmail: smtp.gmail.com, 465, App Password). ცარიელი - წერილი ტერმინალში დაიბეჭდება */
  /** Brevo HTTP API (Render-ის უფასო გეგმა SMTP პორტებს ბლოკავს). თუ მითითებულია, SMTP-ს ჯობია */
  brevoApiKey: process.env.BREVO_API_KEY || '',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || 'Property <no-reply@property.ge>',
  },
  /** Stripe (test რეჟიმი: sk_test_...). ცარიელი - გადახდა გამორთულია, ყველაფერი უფასოა */
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    currency: (process.env.STRIPE_CURRENCY || 'gel').toLowerCase(),
    /** განცხადების გამოქვეყნების საფასური (ლარში). 0 - უფასო */
    listingFee: process.env.LISTING_FEE === undefined ? 5 : Number(process.env.LISTING_FEE),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

if (env.isProduction && env.jwtSecret === 'dev-secret-change-me') {
  throw new Error('JWT_SECRET არ არის მითითებული .env-ში');
}
