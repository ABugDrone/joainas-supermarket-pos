// Hidden cloud settings. Addresses, tier and branch identity are encoded in the
// ignored .env file. The app decodes them only when needed; no address is shown
// in the app or the PWA.

import { HIDDEN_LINKS } from './hiddenLinks';

export const CLOUD_CONFIG = {
  ownerEmail: HIDDEN_LINKS.ownerEmail,
  cloudBase: HIDDEN_LINKS.cloudBase,
  cloudKey: HIDDEN_LINKS.cloudKey,
  pairingHome: HIDDEN_LINKS.pairingHome,
  androidDownload: HIDDEN_LINKS.androidDownload,
  pwaInstall: HIDDEN_LINKS.pwaInstall,
  bundleTier: HIDDEN_LINKS.bundleTier || 'one',
  branchId: HIDDEN_LINKS.branchId || 'main-branch',
  branchLabel: HIDDEN_LINKS.branchLabel || 'Main branch',
  mobileName: HIDDEN_LINKS.mobileName || 'Babaji Enterprise Storebox',
  mobileShortName: HIDDEN_LINKS.mobileShortName || 'Babaji Enterprise Storebox',
  splashTagline: HIDDEN_LINKS.splashTagline || 'Inventory and records, ready when you are',
  productHome: HIDDEN_LINKS.productHome,
  syncIntervalMs: 30_000,
  auditRetentionDays: 30,
  maxAdminDevices: 2,
} as const;

export const isCloudConfigured = (): boolean =>
  Boolean(CLOUD_CONFIG.cloudBase && CLOUD_CONFIG.cloudKey);

/** This bundle is offline-only until the paid cloud plan is released. */
export const CLOUD_SYNC_AVAILABLE = false;
