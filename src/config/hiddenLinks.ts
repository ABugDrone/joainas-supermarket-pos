// Hidden external settings. Values are encoded in the ignored .env file so
// addresses are not readable in the app, the PWA or the tracked source code.
// The app decodes them only when it needs to open a page or contact the cloud.

const env = (import.meta.env as Record<string, string | undefined> | undefined) || {};

export function decodeHidden(value: string | undefined): string {
  const encoded = (value || '').trim();
  if (!encoded) return '';
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

const hidden = (key: string): string => decodeHidden(env[key]);

/** Opens a hidden address in the desktop shell or the browser, never in UI text. */
export async function openHiddenAddress(address: string): Promise<void> {
  if (!address) return;
  try {
    const { isTauriRuntime } = await import('../utils/db');
    if (isTauriRuntime()) {
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(address);
      return;
    }
  } catch {
    // Browser fallback below.
  }
  window.open(address, '_blank', 'noopener,noreferrer');
}

export const HIDDEN_LINKS = {
  ownerEmail: hidden('VITE_HIDDEN_OWNER_EMAIL'),
  cloudBase: hidden('VITE_HIDDEN_CLOUD_BASE'),
  cloudKey: hidden('VITE_HIDDEN_CLOUD_KEY'),
  pairingHome: hidden('VITE_HIDDEN_PAIRING_HOME'),
  androidDownload: hidden('VITE_HIDDEN_ANDROID_DOWNLOAD'),
  pwaInstall: hidden('VITE_HIDDEN_PWA_INSTALL'),
  bundleTier: hidden('VITE_HIDDEN_BUNDLE_TIER'),
  branchId: hidden('VITE_HIDDEN_BRANCH_ID'),
  branchLabel: hidden('VITE_HIDDEN_BRANCH_LABEL'),
  mobileName: hidden('VITE_HIDDEN_MOBILE_NAME'),
  mobileShortName: hidden('VITE_HIDDEN_MOBILE_SHORT_NAME'),
  splashTagline: hidden('VITE_HIDDEN_SPLASH_TAGLINE'),
  productHome: hidden('VITE_HIDDEN_PRODUCT_HOME'),
  supportPage: hidden('VITE_HIDDEN_SUPPORT_PAGE'),
  mailCompose: hidden('VITE_HIDDEN_MAIL_COMPOSE'),
  whatsappCompose: hidden('VITE_HIDDEN_WHATSAPP_COMPOSE'),
  printerDriver: hidden('VITE_HIDDEN_PRINTER_DRIVER'),
  printerVideo: hidden('VITE_HIDDEN_PRINTER_VIDEO'),
  printerManual: hidden('VITE_HIDDEN_PRINTER_MANUAL'),
  scannerSetup: hidden('VITE_HIDDEN_SCANNER_SETUP'),
  scannerSupport: hidden('VITE_HIDDEN_SCANNER_SUPPORT'),
} as const;
