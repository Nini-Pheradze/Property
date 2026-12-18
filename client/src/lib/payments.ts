import { api } from './api';

/** Stripe Checkout-ის გახსნა: სერვერი აბრუნებს Stripe-ის გვერდის ბმულს და იქ გადავდივართ */
export async function startListingPayment(propertyId: string) {
  const res = await api.post<{ url: string }>(`/payments/listing/${propertyId}`);
  window.location.href = res.data.url;
}

export async function startVipPayment(propertyId: string, level: string, days: number) {
  const res = await api.post<{ url: string }>(`/payments/vip/${propertyId}`, { level, days });
  window.location.href = res.data.url;
}

/** თეთრი -> "5.00 ₾" */
export function formatAmount(amount: number, currency = 'GEL') {
  const value = (amount / 100).toFixed(2);
  return currency.toUpperCase() === 'GEL' ? `${value} ₾` : `${value} ${currency.toUpperCase()}`;
}
