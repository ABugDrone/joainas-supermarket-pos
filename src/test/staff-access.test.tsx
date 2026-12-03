import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { AccessLockedModal } from '../components/AccessLockedModal';
import { Dashboard } from '../components/Dashboard';
import { Business, BusinessSummary, User } from '../types';
import {
  accessibleBusinessIds,
  can,
  defaultCapabilitiesFor,
  isAdmin,
} from '../utils/permissions';

const makeBusiness = (id: string, name: string): Business => ({
  id,
  name,
  address: '',
  phone: '',
  tagline: '',
  receiptHeaderNote: '',
  receiptFooterNote: '',
  createdAt: 1,
  createdBy: 'admin',
});

const makeSummary = (business: Business): BusinessSummary => ({
  id: business.id,
  name: business.name,
  productCount: 4,
  salesTodayTotal: 15000,
  salesTodayCount: 2,
  totalSales: 90000,
  receiptCount: 12,
  stockValue: 500000,
  lowStockCount: 1,
  customerCount: 3,
  lastActivity: 1,
  isActive: business.id === 'shop-a',
  setupCompletedCount: 0,
});

const staff = (assignedBusinessIds?: string[]): User => ({
  id: 'cashier-1',
  fullName: 'Test Cashier',
  username: 'cashier',
  role: 'Cashier',
  capabilities: ['sell', 'view_sales'],
  assignedBusinessIds,
  status: 'active',
  createdAt: '2026-01-01',
});

describe('v2.1.2 staff business access', () => {
  const businesses = [
    makeBusiness('shop-a', 'Shop A'),
    makeBusiness('shop-b', 'Shop B'),
    makeBusiness('shop-c', 'Shop C'),
  ];

  test('admins open every business; staff open only assigned businesses', () => {
    const admin: User = {
      ...staff(),
      role: 'System Admin',
      capabilities: ['admin'],
    };
    expect(accessibleBusinessIds(admin, businesses, 'shop-a')).toEqual([
      'shop-a',
      'shop-b',
      'shop-c',
    ]);
    expect(
      accessibleBusinessIds(staff(['shop-b', 'shop-c']), businesses, 'shop-a')
    ).toEqual(['shop-b', 'shop-c']);

    // Older accounts without an assignment keep only the current business.
    expect(accessibleBusinessIds(staff(), businesses, 'shop-a')).toEqual([
      'shop-a',
    ]);
    // Stale assignment ids must never expose another shop by accident.
    expect(
      accessibleBusinessIds(staff(['missing-shop']), businesses, 'shop-a')
    ).toEqual([]);
  });

  test('transfer, themes and admin are never granted by the cashier role', () => {
    const cashier = staff(['shop-a']);
    expect(isAdmin(cashier)).toBe(false);
    expect(can(cashier, 'sell')).toBe(true);
    expect(can(cashier, 'transfers')).toBe(false);
    expect(can(cashier, 'themes')).toBe(false);
    expect(can(cashier, 'admin')).toBe(false);

    const granted: User = {
      ...cashier,
      capabilities: ['sell', 'transfers', 'themes'],
    };
    expect(can(granted, 'transfers')).toBe(true);
    expect(can(granted, 'themes')).toBe(true);
    expect(can(granted, 'admin')).toBe(false);

    expect(defaultCapabilitiesFor('Cashier')).not.toContain('inventory');
    expect(defaultCapabilitiesFor('Cashier')).not.toContain('transfers');
    expect(defaultCapabilitiesFor('Inventory Staff')).toContain('inventory');
    expect(defaultCapabilitiesFor('Inventory Staff')).toContain('transfers');
    expect(defaultCapabilitiesFor('Inventory Staff')).not.toContain('admin');
  });

  test('the lock modal uses plain language and a prominent padlock', () => {
    const { container } = render(
      <AccessLockedModal feature="Inventory" onClose={() => {}} />
    );
    expect(screen.getByText(/Only Admin can access this feature/i)).toBeTruthy();
    expect(screen.getByText(/Inventory is locked for this account\./)).toBeTruthy();
    expect(
      screen.getByText(/Ask the Administrator to give your account access/i)
    ).toBeTruthy();
    expect(container.querySelector('svg.lucide-lock')).toBeTruthy();
  });

  test('staff dashboard hides stock valuation but keeps sales and low stock', () => {
    const active = businesses[0];
    render(
      <Dashboard
        businesses={businesses}
        summaries={businesses.map(makeSummary)}
        activeBusinessId={active.id}
        currentUser="cashier"
        currentUserRole="Cashier"
        showStockValues={false}
        onSwitchBusiness={() => {}}
        onAddBusiness={async () => {}}
        onSetBusinessTheme={async () => {}}
        onNavigate={() => {}}
        canNavigate={() => false}
        onMarkSetupStep={() => {}}
      />
    );

    expect(screen.queryByText(/Stock value/i)).toBeNull();
    expect(screen.queryByLabelText(/Default theme for/i)).toBeNull();
    expect(screen.queryByText(/Add Business/i)).toBeNull();
    expect(screen.getAllByText(/Sales today/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/All-time sales/i)).toBeTruthy();
    expect(screen.getByText(/Low stock items/i)).toBeTruthy();
  });

  test('navigation and theme controls are gated in the shell', () => {
    const shell = readFileSync(
      resolve(process.cwd(), 'src/components/DesktopShell.tsx'),
      'utf8'
    );
    const app = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    const admin = readFileSync(
      resolve(process.cwd(), 'src/components/AdminModule.tsx'),
      'utf8'
    );

    expect(shell).toContain("transfer: 'transfers'");
    expect(shell).toContain("id === 'dashboard' ||");
    expect(shell).toContain('const hasThemeAccess');
    expect(shell).toContain("setLockedFeature('Themes & Display')");
    expect(shell).toContain('{canManageBusinesses && (');

    expect(app).toContain("transfer: 'transfers'");
    expect(app).toContain("tab === 'dashboard' ||");
    expect(app).toContain("can(currentUser, 'transfers')");
    expect(app).toContain('showStockValues={adminSession}');
    expect(app).toContain('canNavigate={');

    expect(admin).toContain("['themes', 'Themes & Display']");
    expect(admin).toContain("['transfers', 'Transfer Inventory']");
    expect(admin).toContain('assignedBusinessIds');
  });
});
