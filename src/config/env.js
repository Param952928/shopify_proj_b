import dotenv from 'dotenv';
dotenv.config();

export function requireEnv(name) {
  const val = process.env[name];
  if (!val) throw new Error(`Missing env var ${name}`);
  return val;
}

export const config = {
  apiVersion: process.env.SHOPIFY_API_VERSION || '2024-10',
  storeDomain: process.env.SHOPIFY_STORE_DOMAIN,
  adminToken: process.env.SHOPIFY_ADMIN_ACCESS_TOKEN,
};
