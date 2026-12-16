// Babaji Enterprise Storebox v2.3.0 — offline-first business bundle.
// Cloud Sync is shown as a pre-order promotion until the paid plan is released.
// Built on the complete v2.1.4 feature line: multi-business workspaces,
// trusted clock, installment ledger, service units, box-first sale lines,
// discounts, Day Book, Sales Journal, F-key navigation and offline packs.
// v2.3.0 keeps optional annual cloud sync, tiered business limits,
// two trusted admin devices, mobile/PWA access and seasonal greetings.

import { HIDDEN_LINKS } from './hiddenLinks';

export const EDITION = {
  appName: 'Babaji Enterprise Storebox',
  shortName: 'Babaji Enterprise Storebox',
  version: '2.3.0',
  editionLabel: 'Cloud Sync',
  isOpenSource: false,
  defaultThemeId: 'storebox-white' as const,
  openSourceThemeIds: [] as readonly string[],
  premiumPrice: '',
  premiumPriceEUR: '',
  premiumPriceNGN: '',
  premiumPriceNote: 'Annual cloud subscription',
  upgradeTarget: 'a Babaji Enterprise Storebox annual cloud plan',
  supportEmail: 'dronebugtechnologies@gmail.com',
  supportWhatsAppNumber: '2347035716349',
  supportWhatsAppDisplay: '+2347035716349',
  supportFacebook: HIDDEN_LINKS.supportPage,
} as const;

export const BRAND_EXPANSION = 'Dealers in all kinds of Phone and Phone Accessories, MP Etc.';

/** One identity everywhere: app, backups, receipts, reports and ledger. */
export const BRANDED_DOCUMENT_NAME = 'Babaji Enterprise Storebox';
export const BRANDED_NAME_LINE = 'Babaji Enterprise Storebox';
export const BRANDED_NICKNAME_LINE = '';

/** Cloud sync is the only paid extra; every app feature stays available. */
export const UPGRADE_MESSAGE =
  'Cloud Sync is coming soon. Choose a plan on the Cloud Sync page to request a pre-order.';
export const UPGRADE_PRICE_LINE = 'Annual cloud plan';

/** No license key is required; the annual plan is handled in Cloud Sync. */
export const LICENSED_APP_NAMES: readonly string[] = [];
export const requiresLicenseActivation: boolean = false;

/** All themes remain available. */
export function isThemeAvailable(_themeId: string): boolean {
  return true;
}

export const gmailComposeUrl = (subject: string, body: string) => {
  const base = HIDDEN_LINKS.mailCompose;
  if (!base) return `mailto:${EDITION.supportEmail}`;
  const params = new URLSearchParams({
    to: EDITION.supportEmail,
    su: subject,
    body,
  });
  return `${base}${base.includes('?') ? '&' : '?'}${params.toString()}`;
};

export const whatsappDmUrl = (text: string) => {
  const base = HIDDEN_LINKS.whatsappCompose;
  if (!base) return `sms:${EDITION.supportWhatsAppNumber}`;
  return `${base}${base.includes('?') ? '&' : '?'}text=${encodeURIComponent(text)}`;
};

export const premiumInquiryText = (feature: string) =>
  `Hello, I am using ${EDITION.shortName} v${EDITION.version} (${EDITION.editionLabel}) and need help with "${feature}". Please assist.`;
