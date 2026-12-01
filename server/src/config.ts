import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');

try {
  process.loadEnvFile(path.join(SERVER_ROOT, '.env'));
} catch {
  // No .env file — fall back to defaults below.
}

const DEV_SECRET = 'dev-only-secret-do-not-use-in-production';

export const config = {
  port: Number(process.env.PORT) || 4100,
  jwtSecret: process.env.JWT_SECRET || DEV_SECRET,
  dbPath: path.resolve(SERVER_ROOT, process.env.DB_PATH || './data/store.db'),
  clientDist: path.resolve(SERVER_ROOT, '../client/dist'),
  isProduction: process.env.NODE_ENV === 'production',
};

if (config.jwtSecret === DEV_SECRET && config.isProduction) {
  throw new Error('JWT_SECRET must be set in production.');
}
