// Hidden cloud settings for DIRMS Storebox v2.2.1.
// Addresses and the access key are encoded in the ignored .env file. The app
// decodes them only while syncing; no address is shown in the app or the PWA.

import { HIDDEN_LINKS } from './hiddenLinks';

export const CLOUD_CONFIG = {
  ownerEmail: HIDDEN_LINKS.ownerEmail,
  cloudBase: HIDDEN_LINKS.cloudBase,
  cloudKey: HIDDEN_LINKS.cloudKey,
  pairingHome: HIDDEN_LINKS.pairingHome,
  productHome: HIDDEN_LINKS.productHome,
  syncIntervalMs: 30_000,
  auditRetentionDays: 30,
  maxAdminDevices: 2,
} as const;

export const isCloudConfigured = (): boolean =>
  Boolean(CLOUD_CONFIG.cloudBase && CLOUD_CONFIG.cloudKey);
