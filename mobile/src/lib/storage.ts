/**
 * მცირე მონაცემების შენახვა: ტოკენი, ენა, თემა, ვალუტა.
 * ტელეფონზე - SecureStore (დაშიფრული), ბრაუზერში (expo start --web) - localStorage.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const isWeb = Platform.OS === 'web';

export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      return isWeb ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string) {
    try {
      if (isWeb) localStorage.setItem(key, value);
      else await SecureStore.setItemAsync(key, value);
    } catch {
      /* შენახვა ვერ მოხერხდა - აპი მაინც იმუშავებს */
    }
  },
  async remove(key: string) {
    try {
      if (isWeb) localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } catch {
      /* იგნორი */
    }
  },
};
