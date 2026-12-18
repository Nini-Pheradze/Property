/**
 * ენები: ქართული (ძირითადი) და ინგლისური.
 *
 * ტექსტები კოდში ქართულადაა დაწერილი და თავადვე არის "გასაღები":
 *   tr('შესვლა')            -> "შესვლა" ან "Sign in"
 *   tr('{0} ოთახი', rooms)  -> "3 ოთახი" ან "3 rooms"
 * ინგლისური თარგმანები ინახება en.ts-ში. თუ თარგმანი არ არის, ქართული ჩანს.
 * სერვერის შეტყობინებებიც (შეცდომები, ჩამონათვალები) ამავე ლექსიკონით ითარგმნება.
 */
import en from './en';

export type Lang = 'ka' | 'en';
export const LANG_KEY = 'property_lang';

let current: Lang = 'ka';

export const getLang = () => current;
/** მხოლოდ LangProvider იძახებს */
export const setCurrentLang = (lang: Lang) => {
  current = lang;
};

export function tr(key: string, ...args: unknown[]): string {
  let text = current === 'en' ? (en[key] ?? key) : key;
  args.forEach((arg, i) => {
    text = text.split(`{${i}}`).join(String(arg));
  });
  return text;
}

// ლექსიკონის ჩანაწერები {0}-ით - სერვერის "ცვლადიანი" შეტყობინებების ამოსაცნობად
let patterns: { regex: RegExp; key: string }[] | null = null;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** სერვერის შეტყობინება (ქართულად) -> არჩეულ ენაზე. მაგ. "წერილი გაიგზავნა: a@b.ge" */
export function translateServerMessage(message: string): string {
  if (current === 'ka' || en[message]) return tr(message);
  patterns ??= Object.keys(en)
    .filter((k) => k.includes('{0}'))
    .map((key) => ({ key, regex: new RegExp('^' + escape(key).replace(/\\\{\d\\\}/g, '(.+?)') + '$') }));
  for (const { regex, key } of patterns) {
    const match = message.match(regex);
    if (match) return tr(key, ...match.slice(1));
  }
  return message;
}

/** თარიღებისა და რიცხვების ფორმატისთვის */
export const locale = () => (current === 'en' ? 'en-US' : 'ka-GE');
