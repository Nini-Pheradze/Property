/**
 * ქართული დასახელებები და ქალაქები/უბნები.
 * კლიენტი და მობილური აპი ამას იღებს GET /api/meta-დან, რომ სამივეგან ერთნაირი იყოს.
 */
import type { AccountType, Amenity, BuildStatus, Condition, DealType, PropertyType, VipLevel } from '../data';

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  buyer: 'მყიდველი / მქირავებელი',
  owner: 'მესაკუთრე',
  agent: 'აგენტი / ბროკერი',
};

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  sale: 'იყიდება',
  rent: 'ქირავდება',
  daily: 'ქირავდება დღიურად',
  pledge: 'გირავდება',
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'ბინა',
  house: 'სახლი',
  cottage: 'აგარაკი',
  land: 'მიწის ნაკვეთი',
  commercial: 'კომერციული ფართი',
  hotel: 'სასტუმრო',
};

export const BUILD_STATUS_LABELS: Record<BuildStatus, string> = {
  new_building: 'ახალი აშენებული',
  old_building: 'ძველი აშენებული',
  under_construction: 'მშენებარე',
};

export const CONDITION_LABELS: Record<Condition, string> = {
  newly_renovated: 'ახალი გარემონტებული',
  renovated: 'გარემონტებული',
  old_renovated: 'ძველი რემონტით',
  white_frame: 'თეთრი კარკასი',
  black_frame: 'შავი კარკასი',
  green_frame: 'მწვანე კარკასი',
};

export const VIP_LABELS: Record<VipLevel, string> = {
  none: 'ჩვეულებრივი',
  vip: 'VIP',
  vip_plus: 'VIP+',
  super_vip: 'SUPER VIP',
};

export const AMENITY_LABELS: Record<Amenity, string> = {
  balcony: 'აივანი',
  elevator: 'ლიფტი',
  parking: 'პარკინგი',
  heating: 'გათბობა',
  furniture: 'ავეჯი',
  air_conditioner: 'კონდიციონერი',
  internet: 'ინტერნეტი',
  storage: 'სათავსო',
  pool: 'აუზი',
  garden: 'ეზო',
};

export const SORT_LABELS = {
  newest: 'ახალი',
  price_asc: 'ფასი: ზრდადობით',
  price_desc: 'ფასი: კლებადობით',
  area_asc: 'ფართი: ზრდადობით',
  area_desc: 'ფართი: კლებადობით',
};

export const CITIES: Record<string, string[]> = {
  თბილისი: [
    'ვაკე',
    'საბურთალო',
    'ვერა',
    'მთაწმინდა',
    'სოლოლაკი',
    'დიდუბე',
    'ჩუღურეთი',
    'ნაძალადევი',
    'გლდანი',
    'ისანი',
    'სამგორი',
    'კრწანისი',
    'დიღომი',
    'ლისი',
    'ბაგები',
    'წყნეთი',
  ],
  ბათუმი: ['ძველი ბათუმი', 'ახალი ბულვარი', 'აღმაშენებლის ქუჩა', 'რუსთაველის ქუჩა', 'ბონი-გოროდოკი'],
  ქუთაისი: ['ცენტრი', 'ავტოქარხანა', 'ნიკეა', 'ბალახვანი'],
  რუსთავი: ['ძველი რუსთავი', 'ახალი რუსთავი'],
  გუდაური: [],
  ბაკურიანი: [],
  ბორჯომი: [],
  თელავი: [],
  ზუგდიდი: [],
};

/** VIP-ის ფასები დღეში (ლარში) - რეალური გადახდა არ ხდება, მხოლოდ საჩვენებლად */
export const VIP_PRICES_PER_DAY: Record<Exclude<VipLevel, 'none'>, number> = {
  vip: 1,
  vip_plus: 2,
  super_vip: 5,
};
