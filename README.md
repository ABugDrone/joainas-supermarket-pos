# DIRMS Storebox — POS, Inventory and Cloud Sync

Version 2.2.0 is the Cloud Sync release of DIRMS Storebox. It keeps the complete v2.1.4 feature set, including multiple businesses, Day Book, Sales Journal, F-key navigation and offline business packs, and adds optional annual cloud sync for a phone or PWA.

The app remains fully usable offline. Records are saved on the device first, then shared with connected devices when internet is available. POS, Inventory, Inventory Transfer, Customer Ledger, Expenses, staff accounts, audit history, reports and Admin tools all work from the phone or PWA.

A straightforward Point of Sale and Inventory Management System built for supermarkets and coldstores. The unchanged app identifier and database file preserve stocks, sales, customers, users and audit history on upgrade.

![Version](https://img.shields.io/badge/version-2.2.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Android%20%7C%20PWA-lightgrey.svg)

## Cloud Sync in this release

- Admin has a new **Cloud Sync** page with connection status, business tier, device list, pairing barcode and manual update button.
- Every page with syncable records has an **Update now** button at the top right. The app also updates automatically every 30 seconds while online.
- Sync merges by record identity. A repeated send never duplicates a sale or reduces stock twice, and equal timestamps keep the record already on the device.
- If stock runs out before a sale syncs, the app records negative stock and marks the item for attention. A later restock clears it.
- Business tiers are **1**, **2 to 5** and **6 to 10**. Trying to add an eleventh business shows a plain message to contact admin for the right version.
- Only two admin devices can connect: the computer and the phone that scans the pairing code. A third device is refused.
- Activity history stays in full on the device. The shared copy keeps only the last 30 days.
- A thin seasonal greeting passes across the top from 8 December to 3 January, for three days before and after Ramadan/Eid, and for three days before and after Sallah. The greetings use green text and plain warm wording from Dronebug Technologies and Services.
- Islamic dates were confirmed from the Fiqh Council of North America calculated calendar and cross-checked for 2026 to 2030. `scripts/refresh-seasonal-dates.mjs` rechecks them each October; local moon sighting can move a date by one day.

Cloud settings are placeholders until the annual plan is configured. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the real project. Apply `supabase/schema.sql` to create the one-row-per-business table, device limit, merge function and 30-day activity cleanup. The PWA is hosted at the subdomain; no address is shown in the app or PWA. Anyone without access is redirected to the product page by the hosted site.

The Android Tauri bundle uses `src-tauri/tauri.mobile.conf.json`. Building it requires the Android SDK on the build machine; the PWA build is included in the normal web build.

## Features

### Point of Sale (POS)
- **Fast Barcode Scanning**: Quick product lookup and cart management
- **Multiple Price Types**: Retail and wholesale pricing support
- **Discounts & Seasonal Coupons**: per-product percentage, whole-bill percentage/coupon and fixed cash discount can be used alone or together; each deduction is shown live before checkout and on every receipt/export
- **Payment Methods**: Cash, POS/Transfer, Store Credit, Split Payment
- **Customer Management**: Account balances, loyalty points, advance payments
- **Real-time Inventory**: Automatic stock deduction on sales

### Inventory Management
- **Product Catalog**: Comprehensive product database with categories
- **Stock Tracking**: Real-time inventory levels and reorder alerts
- **Barcode System**: Generate and scan product barcodes
- **Multi-unit Support**: Track products by kg, pack, carton, bottle, piece, bag
- **Category Management**: Organize products with dynamic categories

### User Management & Security
- **Role-based Access**: System Admin, Store Manager, Cashier, Inventory Staff, Accountant
- **Secure Authentication**: Password-protected user accounts
- **Activity Audit Trail**: Complete logging of all user actions
- **Session Management**: Secure login/logout with user tracking

### Reports & Analytics
- **Two Report Tabs**: **Financial Record** (P&L statement, default) and **Sales Journal** (traditional account notebook)
- **Sales Reports**: Daily, weekly, monthly revenue tracking
- **Customer Analytics**: Purchase history and loyalty point management 
- **Inventory Reports**: Stock levels, reorder alerts, product performance
- **Financial Statements**: Revenue, expenses, profit/loss tracking
- **Sales Journal**: Daily / weekly / monthly / custom date-interval stock-and-sales book with `Date | Items | Debit | Credit` columns. Debit opens the day with the Maximum Stock Value and records each added-stock event; credit records Sales by Cash, POS/Card, Transfer and Credit. `Value of Stock − Total Sales = Balance c/d`, carried forward as the next day's `Balance b/d` until the next inventory addition. Restocks and sales update the page instantly; A4 print preview (PNG/PDF) and CSV export share the financial statement's letterhead and footer.
- **Export Capabilities**: Data export for external analysis

### Receipt & Printing
- **Thermal Printer Support**: 58mm and 80mm thermal receipt printers
- **Customizable Receipts**: Store branding, logos, custom messages
- **Print Settings**: Configurable paper width and auto-print options
- **Receipt Preview**: Screen preview before printing

### Modern User Interface
- **7 Beautiful Themes**: Light, dark and Storebox themes with professional color schemes
- **Responsive Design**: Works perfectly on different screen sizes
- **Accessibility**: WCAG compliant with excellent text contrast
- **Font Customization**: Multiple font families and sizes
- **Touch-friendly**: Optimized for touch screen POS terminals

### Data Management
- **Records saved on this device**: Fast, reliable local storage
- **Backup & Restore**: Complete system backup with guided folder setup
- **Data Import/Export**: JSON-based data migration
- **Automatic Backups**: Scheduled backup reminders


### Multiple businesses
- **Dashboard (F1)**: one page showing stock value, sales today, all-time sales and low-stock counts for every business, with an **Add Business** action and a short guided checklist.
- **Separate records**: each business has its own inventory, sales, customers, debts, expenses, Sales Journal, receipt details and optional default theme. Staff accounts and hardware settings stay shared.
- **Transfer Inventory (F4)**: move loose pieces, a full product's stock, or the entire inventory from the open business to another one. Destination products are created automatically with their prices and pack settings.
- **Transfer History and Audit Trail**: every transfer is recorded with date, source, destination, item, quantity, value and the person who made it. Transfers never post sales or money entries.
- **Selective reset**: in Admin, clear chosen record types for one business or all businesses, or perform a full factory reset. Every reset requires typed confirmation.

### Carton and pack valuation
- Whole cartons/packs are valued at **box price × number of boxes** (e.g. ₦10,000 × 1 = ₦10,000), never box price × total pieces.
- Loose pieces use the owner's maximum piece price when set (e.g. ₦1,000); when no piece price is set the app derives `box price ÷ pieces per box` (₦10,000 ÷ 12 = ₦833.3333), so 12 pieces value at exactly ₦10,000.
- The same rule is used in Inventory, stock adjustment, the Dashboard and the Sales Journal.

## Quick Start

### Prerequisites for building from source
- **Node.js** (v18 or higher)
- **Rust** (latest stable version)
- **Git**

### Installation

1. **Clone the repository**
 ```bash
 git clone https://github.com/ABugDrone/joainas-supermarket-pos.git
 cd joainas-supermarket-pos
 ```

2. **Install dependencies**
 ```bash
 npm install
 ```

3. **Run development server**
 ```bash
 npm run tauri:dev
 ```

4. **Build for production**
 ```bash
 npm run tauri:build
 ```

### First Time Setup
1. Launch the application
2. Complete the **two-step admin setup**:
 - Create your admin account
 - Configure backup folder location
3. Start managing your business!

## Technology Stack

### Frontend
- **React 19** - Modern UI framework
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Beautiful icon library
- **Vite** - Fast build tool

### Backend & Desktop
- **Tauri** - Secure desktop application framework
- **Rust** - High-performance backend
- **SQLite** - Embedded database
- **SQL Plugin** - Database integration

### Build & Development
- **Vitest** - Testing framework
- **ESLint** - Code linting
- **TypeScript** - Static type checking

## Project Structure

```
├── src/
│ ├── components/ # React components
│ │ ├── POSModule.tsx # Point of sale interface
│ │ ├── InventoryModule.tsx
│ │ ├── AdminModule.tsx
│ │ └── ...
│ ├── utils/ # Utility functions
│ │ ├── storage.ts # Data management
│ │ ├── theme.ts # Theme system
│ │ └── db.ts # Database operations
│ ├── types.ts # TypeScript definitions
│ └── data/ # Initial data
├── src-tauri/ # Tauri backend
│ ├── src/ # Rust source code
│ ├── Cargo.toml # Rust dependencies
│ └── tauri.conf.json # Tauri configuration
├── public/ # Static assets
└── dist/ # Build output
```

## Use Cases

### Perfect For:
- **Supermarkets & Grocery Stores**
- **Coldstores & Frozen Food Retailers** 
- **Convenience Stores**
- **Small to Medium Retail Businesses**
- **Wholesale Distribution Centers**

### Key Benefits:
- **Offline-First**: Works without internet connection
- **Fast Performance**: Native desktop application speed
- **Secure**: Local data storage, no cloud dependency
- **Customizable**: Adaptable to different business needs
- **Professional**: Enterprise-grade features at small business scale

## What's New in v1.2.0

### Fixed Issues
- **Light Theme Readability**: Resolved text contrast issues in all light themes
- **Backup Setup**: Added guided backup folder configuration during setup

### New Features
- **Two-Step Setup**: Enhanced first-time setup with backup configuration
- **Backup Management**: Visual backup folder management in admin panel
- **Better Accessibility**: WCAG AA compliant text contrast ratios

### Improvements
- Enhanced user experience with better visual feedback
- Improved backup and restore workflow
- Professional polish across all interface themes

## Contributing

We welcome contributions! Please read our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Setup
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and test thoroughly
4. Commit: `git commit -m 'Add amazing feature'`
5. Push: `git push origin feature/amazing-feature`
6. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## About

**Developed by**: Dronebug Technologies & Services
**For**: Dasault 360
**Head Office**: your own business address
**Phone / WhatsApp**: your own phone number
**Purpose**: Modern retail management solution

## Support

- **Issues**: [GitHub Issues](https://github.com/ABugDrone/Small-Business-Sales-and-Inventory-system-Desktop-APP/issues)
- **Discussions**: [GitHub Discussions](https://github.com/ABugDrone/Small-Business-Sales-and-Inventory-system-Desktop-APP/discussions)
- **Email**: dronebugtechnologies@gmail.com

## Show Your Support

If this project helps your business, please consider giving it a on GitHub!

---

**Built with for small business success**