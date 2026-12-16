import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  BRAND_EXPANSION,
  BRANDED_DOCUMENT_NAME,
  BRANDED_NAME_LINE,
  BRANDED_NICKNAME_LINE,
  EDITION,
  UPGRADE_PRICE_LINE,
  isThemeAvailable,
  requiresLicenseActivation,
} from '../config/edition';
import { DEVELOPER_INFO, INITIAL_PRINTER_CONFIG } from '../data/initialData';
import { MANDATORY_RECEIPT_FOOTER } from '../types';
import { APP_THEMES } from '../utils/theme';

const NEW_NAME = 'Babaji Enterprise Storebox';
const NEW_ADDRESS = 'Shop No. 5 Near Zone A Pallujia Market, Jimeta';
const NEW_PHONE = '08136292223';
const NEW_TAGLINE = 'Dealers in all kinds of Phone and Phone Accessories, MP Etc.';

describe(`${NEW_NAME} 2.3.0 Cloud Sync build`, () => {
  test('release is 2.3.0 everywhere', () => {
    expect(EDITION.version).toBe('2.3.0');
    expect(DEVELOPER_INFO.appVersion).toContain('2.3.0');
    expect(DEVELOPER_INFO.appVersion).toContain('Cloud Sync');
  });

  test('one identity, no nickname and no old name in the UI', () => {
    expect(EDITION.appName).toBe(NEW_NAME);
    expect(EDITION.shortName).toBe(NEW_NAME);
    expect(EDITION.editionLabel).toBe('Cloud Sync');
    expect(BRANDED_NAME_LINE).toBe(NEW_NAME);
    expect(BRANDED_DOCUMENT_NAME).toBe(NEW_NAME);
    expect(BRANDED_NICKNAME_LINE).toBe('');
    expect(BRAND_EXPANSION).toBe(NEW_TAGLINE);
    const uiText = [
      EDITION.appName,
      EDITION.shortName,
      BRANDED_NAME_LINE,
      BRANDED_DOCUMENT_NAME,
      INITIAL_PRINTER_CONFIG.storeName,
      INITIAL_PRINTER_CONFIG.businessName,
      INITIAL_PRINTER_CONFIG.receiptHeaderNote,
    ].join(' ');
    expect(uiText).not.toContain(['Dasault', '360'].join(' '));
    expect(uiText).not.toContain('EmmyLinks95');
    expect(uiText).not.toContain('NerryLinks');
    expect(uiText).not.toContain('Alhaji Rabiu Global Entreprises');
    expect(uiText).not.toContain('FKA Rabiu Entreprises');
    expect(uiText).not.toContain('Rabiu Entreprises');
  });

  test('everything is unlocked with no license activation', () => {
    expect(EDITION.isOpenSource).toBe(false);
    expect(requiresLicenseActivation).toBe(false);
    expect(UPGRADE_PRICE_LINE).toBe('Annual cloud plan');
    expect(APP_THEMES).toHaveLength(7);
    expect(isThemeAvailable('storebox-white')).toBe(true);
    expect(isThemeAvailable('midnight-black')).toBe(true);
    expect(isThemeAvailable('emerald-fresh')).toBe(true);
    expect(isThemeAvailable('SENIOR_CITIZEN-dark')).toBe(true);
  });

  test('receipt defaults use the new business identity and contact', () => {
    expect(INITIAL_PRINTER_CONFIG.storeName).toBe(NEW_NAME);
    expect(INITIAL_PRINTER_CONFIG.businessName).toBe(NEW_NAME);
    expect(INITIAL_PRINTER_CONFIG.tagline).toBe(BRAND_EXPANSION);
    expect(INITIAL_PRINTER_CONFIG.address).toBe(NEW_ADDRESS);
    expect(INITIAL_PRINTER_CONFIG.phone).toBe(NEW_PHONE);
    expect(INITIAL_PRINTER_CONFIG.receiptHeaderNote).toBe(`WELCOME TO ${NEW_NAME}`);
    expect(INITIAL_PRINTER_CONFIG.showLogo).toBe(true);
  });

  test('developer support stays with Dronebug Technologies', () => {
    expect(DEVELOPER_INFO.company).toBe('Dronebug Technologies & Services');
    expect(DEVELOPER_INFO.phone).toBe('+2347035716349');
    expect(EDITION.supportWhatsAppNumber).toBe('2347035716349');
    expect(MANDATORY_RECEIPT_FOOTER).toMatch(/DroneBug Technologies/i);
    expect(MANDATORY_RECEIPT_FOOTER).toMatch(/All rights reserved/i);
  });

  test('first launch shows the plain-language license agreement', () => {
    const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(app).toContain("if (!licenseAccepted && !licenseAction)");
    expect(app).toContain('<LicenseAgreement');

    const eula = readFileSync(
      resolve(process.cwd(), 'src/components/LicenseAgreement.tsx'),
      'utf8'
    );
    expect(eula).toContain('Software and Cloud Agreement');
    expect(eula).toContain('You own your data');
    expect(eula).toContain('Cloud plan request');
    expect(eula).toContain('Shop details are editable');
  });

  test('customer-facing screens hide implementation details and old brands', () => {
    const uiFiles = [
      'src/components/AdminModule.tsx',
      'src/components/LoginModal.tsx',
      'src/components/AdminRecoveryModal.tsx',
      'src/components/ThemeSelectorModal.tsx',
      'src/components/ThermalPrinterSettings.tsx',
      'src/utils/storage.ts',
      'src/db/sqlite_schema.sql',
    ].map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');

    const oldBrandOne = ['King', 'zzy'].join('');
    const oldBrandTwo = ['Ak', 'elu'].join('');
    const removedBrand = ['DIR', 'MS'].join('');
    expect(uiFiles).not.toContain(removedBrand);
    expect(uiFiles).not.toContain('STOREBOX WHITE');
    expect(uiFiles).not.toContain(oldBrandOne);
    expect(uiFiles).not.toContain(oldBrandTwo);
    expect(uiFiles).not.toContain('Tauri bundle');
    expect(uiFiles).not.toContain('Vite');
    expect(uiFiles).not.toContain('SQL code');
    expect(uiFiles).not.toContain('Developer shortcut');
    expect(uiFiles).not.toContain('SENIOR CITIZEN-DEV-2026-DRONEBUG');
    expect(uiFiles).not.toContain('Storage key:');

    const exporter = readFileSync(
      resolve(process.cwd(), 'src/utils/exporters/index.ts'),
      'utf8'
    );
    expect(exporter).toContain('dasault_360_');
  });

  test('external addresses are hidden from the app and tracked source', () => {
    const files = [
      'src/config/cloudSync.ts',
      'src/config/edition.ts',
      'src/config/hiddenLinks.ts',
      'src/utils/cloudSync.ts',
      'src/components/CloudSyncPanel.tsx',
      'src/components/DeveloperModal.tsx',
      'src/components/PremiumLock.tsx',
      'src/components/ThemeSelectorModal.tsx',
      'src/components/ThermalPrinterSettings.tsx',
      'scripts/refresh-seasonal-dates.mjs',
      'src-tauri/tauri.conf.json',
      'src-tauri/tauri.mobile.conf.json',
    ].map((file) => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n');

    const readableAddressPrefix = ['http', 's://'].join('');
    const providerName = ['Super', 'base'].join('');
    expect(files).not.toContain(readableAddressPrefix);
    expect(files).not.toContain(providerName);
    expect(files).not.toContain(providerName.toLowerCase());
  });

  test('Reports uses the Sales Journal name and F1 opens the Dashboard', () => {
    const reports = readFileSync(resolve(process.cwd(), 'src/components/ReportsSection.tsx'), 'utf8');
    expect(reports).toContain('Sales Journal');
    expect(reports).not.toContain("'Ledger'");

    const journal = readFileSync(resolve(process.cwd(), 'src/components/LedgerReport.tsx'), 'utf8');
    expect(journal).toContain('Sales Journal — Stock &amp; Sales Account');
    expect(journal).toContain('Sales_Journal_');
    expect(journal).toContain("label: 'Today'");
    expect(journal).toContain("label: 'Yesterday'");
    expect(journal).toContain("label: 'Last 7 Days'");
    expect(journal).toContain("label: 'This Month'");
    expect(journal).toContain("label: 'Custom'");

    const shell = readFileSync(resolve(process.cwd(), 'src/components/DesktopShell.tsx'), 'utf8');
    expect(shell).toContain("F1: 'dashboard'");
    expect(shell).toContain("F4: 'transfer'");
    expect(shell).toContain("F11: 'analytics'");
    expect(shell).toContain("F12: 'admin'");
    expect(shell).not.toContain('MoreHorizontal');
    expect(shell).not.toContain('More pages');
    expect(shell).not.toContain('SQLite Synced');
  });

  test('multi-business records remain additive', () => {
    const types = readFileSync(resolve(process.cwd(), 'src/types.ts'), 'utf8');
    expect(types).toContain('export interface Business {');
    expect(types).toContain('export interface BusinessPayload {');
    expect(types).toContain('export interface InventoryTransfer {');
    const schema = readFileSync(resolve(process.cwd(), 'src/utils/db.ts'), 'utf8');
    expect(schema).toContain('CREATE TABLE IF NOT EXISTS business_workspaces');
    expect(schema).toContain('CREATE TABLE IF NOT EXISTS inventory_transfers');
  });

  test('old Rabiu installs keep the same app identifier and database file', () => {
    const rust = readFileSync(resolve(process.cwd(), 'src-tauri/src/lib.rs'), 'utf8');
    expect(rust).toContain('const APP_IDENTIFIER: &str = "com.dronebug.dirms.desktop";');
    expect(rust).toContain('const DB_FILE_NAME: &str = "senior_citizen_accessories.db";');
  });
});
