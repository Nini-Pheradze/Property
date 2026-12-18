/** სერვერის მისამართი: .env -> EXPO_PUBLIC_API_URL, თუ არა - Render-ზე დაჰოსტილი სერვერი */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://property-api-hitf.onrender.com/api').replace(/\/+$/, '');

/** ვებსაიტი - პაროლის აღდგენა და სხვა გვერდები, რომლებიც აპში არ არის */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://property-jade-five.vercel.app').replace(/\/+$/, '');
