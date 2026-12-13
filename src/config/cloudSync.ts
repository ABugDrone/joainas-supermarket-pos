// Placeholder cloud settings for DIRMS Storebox v2.2.0.
// Real values are supplied by the annual cloud plan; no address is shown in
// the app or the PWA. Nothing here is written into the shop database.

const env = (import.meta.env as Record<string, string | undefined> | undefined) || {};

export const CLOUD_CONFIG = {
  ownerEmail: 'azeez.y2024@gmail.com',
  supabaseUrl: (env.VITE_SUPABASE_URL || '').trim(),
  supabaseKey: (env.VITE_SUPABASE_ANON_KEY || '').trim(),
  pwaHome: 'https://syncdirms.dronebugtech.shop',
  productHome: 'https://dronebugtech.shop/products/dirms',
  syncIntervalMs: 30_000,
  auditRetentionDays: 30,
  maxAdminDevices: 2,
} as const;

export const isCloudConfigured = (): boolean =>
  Boolean(CLOUD_CONFIG.supabaseUrl && CLOUD_CONFIG.supabaseKey);
