// DIRMS Storebox v2.2.0 — Cloud Sync edition.
// DIRMS = DroneBug Inventory & Records Management System.
// Built on the complete v2.1.4 feature line: multi-business workspaces,
// trusted clock, installment ledger, service units, box-first sale lines,
// discounts, Day Book, Sales Journal, F-key navigation and offline packs.
// v2.2.0 adds optional annual cloud sync, tiered business limits,
// two trusted admin devices, mobile/PWA access and seasonal greetings.

export const EDITION = {
  appName: 'DIRMS Storebox',
  shortName: 'DIRMS Storebox',
  version: '2.2.0',
  editionLabel: 'Cloud Sync',
  isOpenSource: false,
  defaultThemeId: 'storebox-white' as const,
  openSourceThemeIds: [] as readonly string[],
  premiumPrice: '',
  premiumPriceEUR: '',
  premiumPriceNGN: '',
  premiumPriceNote: 'Annual cloud subscription',
  upgradeTarget: 'a DIRMS Storebox annual cloud plan',
  supportEmail: 'dronebugtechnologies@gmail.com',
  supportWhatsAppNumber: '2347035716349',
  supportWhatsAppDisplay: '+2347035716349',
  supportFacebook: 'https://web.facebook.com/azeez.yun',
} as const;

export const BRAND_EXPANSION = 'DroneBug Inventory & Records Management System';

/** One identity everywhere: app, backups, receipts, reports and ledger. */
export const BRANDED_DOCUMENT_NAME = 'DIRMS Storebox';
export const BRANDED_NAME_LINE = 'DIRMS Storebox';
export const BRANDED_NICKNAME_LINE = '';

/** Cloud sync is the only paid extra; every app feature stays available. */
export const UPGRADE_MESSAGE =
  'Cloud Sync keeps this business up to date on every device. Contact admin for an annual plan.';
export const UPGRADE_PRICE_LINE = 'Annual cloud subscription';

/** No license key is required; the annual plan is handled in Cloud Sync. */
export const LICENSED_APP_NAMES: readonly string[] = [];
export const requiresLicenseActivation: boolean = false;

/** All themes remain available. */
export function isThemeAvailable(_themeId: string): boolean {
  return true;
}

export const gmailComposeUrl = (subject: string, body: string) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    EDITION.supportEmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const whatsappDmUrl = (text: string) =>
  `https://wa.me/${EDITION.supportWhatsAppNumber}?text=${encodeURIComponent(text)}`;

export const premiumInquiryText = (feature: string) =>
  `Hello, I am using ${EDITION.shortName} v${EDITION.version} (${EDITION.editionLabel}) and need help with "${feature}". Please assist.`;
