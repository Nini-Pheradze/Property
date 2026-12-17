/**
 * Stripe გადახდები (Checkout).
 *
 * როგორ მუშაობს:
 *  1. კლიენტი ითხოვს გადახდას -> ჩვენ ვქმნით Payment-ს (pending) და Stripe Checkout Session-ს
 *  2. მომხმარებელი გადადის Stripe-ის გვერდზე და იხდის (ტესტ ბარათი: 4242 4242 4242 4242)
 *  3. Stripe აბრუნებს საიტზე -> კლიენტი იძახებს /payments/verify-ს (ან Stripe აგზავნის webhook-ს)
 *  4. fulfillPayment: Payment = paid, განცხადება ქვეყნდება / VIP ირთვება
 *
 * verify + webhook ორივე იძახებს fulfillPayment-ს - ის "იდემპოტენტურია" (ორჯერ გამოძახებაც უსაფრთხოა).
 */
import Stripe from 'stripe';
import { env } from '../config/env';
import { db, type Payment, type User, type VipLevel } from '../data';
import { VIP_LABELS, VIP_PRICES_PER_DAY } from '../config/labels';
import { AppError } from '../utils/AppError';

export const paymentsEnabled = Boolean(env.stripe.secretKey);
const stripe = paymentsEnabled ? new Stripe(env.stripe.secretKey) : null;

/** განცხადების გამოქვეყნება ფასიანია? */
export const listingFeeRequired = () => paymentsEnabled && env.stripe.listingFee > 0;

export function vipPrice(level: Exclude<VipLevel, 'none'>, days: number): number {
  return VIP_PRICES_PER_DAY[level] * days;
}

function requireStripe(): Stripe {
  if (!stripe) throw new AppError('გადახდები გამორთულია (STRIPE_SECRET_KEY)', 400);
  return stripe;
}

/** ქმნის Payment-ს და Stripe Checkout-ს, აბრუნებს Stripe-ის გვერდის ბმულს */
export async function createCheckout(
  user: User,
  input: { propertyId: string; propertyTitle: string } & (
    | { type: 'listing' }
    | { type: 'vip'; level: Exclude<VipLevel, 'none'>; days: number }
  ),
): Promise<string> {
  const client = requireStripe();
  const isVip = input.type === 'vip';
  const amountGel = isVip ? vipPrice(input.level, input.days) : env.stripe.listingFee;

  const payment = await db.payments.create({
    userId: user.id,
    propertyId: input.propertyId,
    type: input.type,
    vipLevel: isVip ? input.level : null,
    days: isVip ? input.days : null,
    amount: Math.round(amountGel * 100),
    currency: env.stripe.currency,
  });

  const name = isVip
    ? `${VIP_LABELS[input.level]} - ${input.days} დღე`
    : 'განცხადების გამოქვეყნება';

  const session = await client.checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: env.stripe.currency,
          unit_amount: payment.amount,
          product_data: { name, description: input.propertyTitle.slice(0, 200) },
        },
      },
    ],
    metadata: { paymentId: payment.id },
    success_url: `${env.clientUrl}/dashboard/payments?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientUrl}/dashboard/payments?canceled=1`,
  });

  await db.payments.update(payment.id, { stripeSessionId: session.id });
  if (!session.url) throw new AppError('Stripe-მა ბმული არ დააბრუნა', 502);
  return session.url;
}

/** გადახდის შედეგის გატარება (იდემპოტენტური) */
export async function fulfillPayment(payment: Payment): Promise<Payment> {
  if (payment.status === 'paid') return payment;

  const now = new Date();
  if (payment.type === 'listing') {
    const property = await db.properties.findById(payment.propertyId);
    if (property) await db.properties.update(property.id, { listingStatus: 'active', bumpedAt: now });
  } else if (payment.vipLevel && payment.vipLevel !== 'none' && payment.days) {
    const property = await db.properties.findById(payment.propertyId);
    if (property) {
      // თუ იგივე VIP უკვე აქტიურია - ვადა ემატება არსებულს
      const base =
        property.vipLevel === payment.vipLevel && property.vipUntil && property.vipUntil > now ? property.vipUntil : now;
      await db.properties.update(property.id, {
        vipLevel: payment.vipLevel,
        vipUntil: new Date(base.getTime() + payment.days * 24 * 60 * 60 * 1000),
        bumpedAt: now,
      });
    }
  }
  return db.payments.update(payment.id, { status: 'paid', paidAt: now });
}

/** Stripe-ისგან სესიის სტატუსის შემოწმება (redirect-ის შემდეგ) */
export async function verifySession(sessionId: string): Promise<Payment> {
  const client = requireStripe();
  const payment = await db.payments.findBySessionId(sessionId);
  if (!payment) throw new AppError('გადახდა ვერ მოიძებნა', 404);

  const session = await client.checkout.sessions.retrieve(sessionId);
  if (session.payment_status === 'paid') return fulfillPayment(payment);
  return payment;
}

/** Stripe webhook - ხელმოწერის შემოწმება და დამუშავება */
export async function handleWebhook(rawBody: Buffer, signature: string | undefined) {
  const client = requireStripe();
  if (!env.stripe.webhookSecret) throw new AppError('STRIPE_WEBHOOK_SECRET არ არის მითითებული', 400);

  let event: Stripe.Event;
  try {
    event = client.webhooks.constructEvent(rawBody, signature ?? '', env.stripe.webhookSecret);
  } catch {
    throw new AppError('Webhook-ის ხელმოწერა არასწორია', 400);
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object as Stripe.Checkout.Session;
    const payment = await db.payments.findBySessionId(session.id);
    if (payment && session.payment_status === 'paid') await fulfillPayment(payment);
  }
  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session;
    const payment = await db.payments.findBySessionId(session.id);
    if (payment && payment.status === 'pending') await db.payments.update(payment.id, { status: 'failed' });
  }
}
