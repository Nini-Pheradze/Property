import { tr } from '@/i18n/core';
import type { Currency, Property } from './types';

export const SYMBOL: Record<Currency, string> = { USD: '$', GEL: '₾' };

export const formatNumber = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function formatPrice(p: Pick<Property, 'priceUsd' | 'priceGel'>, currency: Currency): string {
  return currency === 'USD' ? `$${formatNumber(p.priceUsd)}` : `${formatNumber(p.priceGel)} ₾`;
}

export function formatPerSqm(p: Pick<Property, 'pricePerSqm'>, currency: Currency): string {
  const value = currency === 'USD' ? p.pricePerSqm.usd : p.pricePerSqm.gel;
  return currency === 'USD' ? tr('${0} / მ²', formatNumber(value)) : tr('{0} ₾ / მ²', formatNumber(value));
}

export function priceSuffix(dealType: Property['dealType']): string {
  if (dealType === 'rent') return tr(' / თვე');
  if (dealType === 'daily') return tr(' / დღე');
  return '';
}

const MONTHS = ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'];

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return `${d.getDate()} ${tr(MONTHS[d.getMonth()])} ${d.getFullYear()}`;
}

export function timeAgo(date: string | Date): string {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return tr('ახლახან');
  if (diff < 3600) return tr('{0} წუთის წინ', Math.floor(diff / 60));
  if (diff < 86400) return tr('{0} საათის წინ', Math.floor(diff / 3600));
  if (diff < 86400 * 30) return tr('{0} დღის წინ', Math.floor(diff / 86400));
  return formatDate(date);
}

/** ქალაქი/უბანი ითარგმნება, ქუჩა - არა */
export const placeLabel = (p: Pick<Property, 'city' | 'district'>) =>
  [p.district && tr(p.district), tr(p.city)].filter(Boolean).join(', ');
