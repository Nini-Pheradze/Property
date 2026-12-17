/**
 * Google-ის ტოკენის (credential) შემოწმება.
 * საიტზე Google-ის ღილაკი აძლევს "ID token"-ს, ჩვენ ვამოწმებთ, რომ ის ნამდვილად Google-მა
 * გასცა ჩვენი GOOGLE_CLIENT_ID-ისთვის, და ვიღებთ მომხმარებლის ელ-ფოსტას, სახელს, ფოტოს.
 */
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const client = new OAuth2Client();

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatar: string | null;
}

export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  if (!env.googleClientId) {
    throw new AppError('Google-ით შესვლა არ არის კონფიგურირებული (GOOGLE_CLIENT_ID)', 500);
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: env.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Google-ით შესვლა ვერ მოხერხდა, სცადე თავიდან', 401);
  }

  if (!payload?.email || !payload.email_verified) {
    throw new AppError('Google ანგარიშის ელ-ფოსტა დადასტურებული არ არის', 400);
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    avatar: payload.picture ?? null,
  };
}
