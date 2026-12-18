import { tr } from '@/i18n/core';
import type { Currency, Property } from './types';

const SYMBOL: Record<Currency, string> = { GEL: '₾', USD: '$' };

/** 185000 -> "185 000" */
export function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** ფასი არჩეულ ვალუტაში, მაგ. "$185 000" ან "499 500 ₾" */
export function formatPrice(property: Pick<Property, 'priceUsd' | 'priceGel'>, currency: Currency): string {
  return currency === 'USD'
    ? `$${formatNumber(property.priceUsd)}`
    : `${formatNumber(property.priceGel)} ${SYMBOL.GEL}`;
}

export function formatPerSqm(property: Pick<Property, 'pricePerSqm'>, currency: Currency): string {
  const value = currency === 'USD' ? property.pricePerSqm.usd : property.pricePerSqm.gel;
  return currency === 'USD' ? tr('${0} / მ²', formatNumber(value)) : tr('{0} ₾ / მ²', formatNumber(value));
}

/** ქირის ფასს ერთეული ემატება */
export function priceSuffix(dealType: Property['dealType']): string {
  if (dealType === 'rent') return tr(' / თვე');
  if (dealType === 'daily') return tr(' / დღე');
  return '';
}

/** "5 წუთის წინ", "2 დღის წინ" ... */
export function timeAgo(date: string | Date): string {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return tr('ახლახან');
  if (diff < 3600) return tr('{0} წუთის წინ', Math.floor(diff / 60));
  if (diff < 86400) return tr('{0} საათის წინ', Math.floor(diff / 3600));
  if (diff < 86400 * 30) return tr('{0} დღის წინ', Math.floor(diff / 86400));
  return formatDate(date);
}

const MONTHS = ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'];

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return `${d.getDate()} ${tr(MONTHS[d.getMonth()])} ${d.getFullYear()}`;
}

/** სერვერის ID-ის მოკლე ვერსია, მაგ. "#A1B2C3" */
export function shortId(id: string): string {
  return '#' + id.replace(/-/g, '').slice(0, 6).toUpperCase();
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
