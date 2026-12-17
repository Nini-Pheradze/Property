/**
 * აქ ირჩევა, სად ინახება მონაცემები:
 *   - .env-ში MONGO_URI არის  -> MongoDB (data/mongo, Mongoose)
 *   - MONGO_URI ცარიელია     -> JSON ფაილი (data/db.json) - ლოკალური ტესტისთვის
 *
 * დანარჩენი კოდი (controllers, routes) ორივე შემთხვევაში ერთნაირად მუშაობს.
 */
import 'dotenv/config';
import type { Repositories } from './repositories';

export const databaseMode: 'mongo' | 'json' = process.env.MONGO_URI ? 'mongo' : 'json';

/* eslint-disable @typescript-eslint/no-require-imports */
// require: ჩაიტვირთოს მხოლოდ ის, რაც საჭიროა (JSON რეჟიმში MongoDB-ს არ უკავშირდება)
const impl =
  databaseMode === 'mongo' ? (require('./mongo') as typeof import('./mongo')) : (require('./json') as typeof import('./json'));

export const db: Repositories = 'createMongoRepositories' in impl ? impl.createMongoRepositories() : impl.createJsonRepositories();

/** ყველა მონაცემის წაშლა (მხოლოდ seed-ისთვის) */
export async function resetDatabase() {
  if ('resetMongo' in impl) await impl.resetMongo();
  else impl.resetJson();
}

/** კავშირის დახურვა / ფაილში ჩაწერა (სკრიპტების ბოლოს) */
export async function closeDatabase() {
  if ('closeMongo' in impl) await impl.closeMongo();
  else impl.flushJson();
}

export * from './types';
export type * from './repositories';
