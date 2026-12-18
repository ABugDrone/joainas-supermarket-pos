# Senior Citizen Storebox — offline POS and inventory

Senior Citizen Storebox is a complete offline Point of Sale and inventory app for phone and phone accessory shops. It keeps the full v2.1.4 feature set, including multiple businesses, Day Book, Sales Journal, F-key navigation and offline business packs.

All records are saved on this computer. The app works without internet and does not send business records anywhere in this bundle.

## Cloud Sync in this bundle

Cloud Sync is coming soon. The Cloud Sync page is now a pre-order page:

- **Professional** — ₦50,000 per year for one business.
- **Ultimate** — ₦75,000 per year for two to five business branches.
- **Royal Elite** — ₦100,000 per year for six to ten business branches.

Each plan has a WhatsApp pre-order button and a Gmail request button. The message is prepared with the selected plan and price. No payment is taken inside the app.

The default shop details are Jummat Mosque Gate, Palluja Market Jimeta and 09060398994. In **Hardware Config → Receipt Printer**, each installation can change the shop name, address, phone, tagline, receipt notes and logo for its own shop.

## Sales and Day Book in this bundle

- A Day Book sale can contain as many inventory items as needed. The written note is a numbered list in receipt order, with quantity, price and line total.
- A Day Book sale can be backdated. The date and time fields are optional; leaving them blank records the current time. Once approved, the written date and time no longer change.
- Choosing credit in Sales or Day Book opens a customer contract form. It records the full sale value, part payment and settlement date.
- Credit sales remain clearly marked UNPAID on the receipt until settled.
- When a contract is fully settled in the Customer tab, a final PAID IN FULL receipt is created in Sales Records. The earlier unpaid receipt is crossed off but kept for evidence. Stock is not reduced a second time and reports count the sale once.
- Settlement logs with date and time appear in the Customer tab.
- The Sales Journal shows stock on the Credit side and sales or approved expenses on the Debit side, including closing and brought-down balances.

A thin seasonal greeting passes across the top from 8 December to 3 January, for three days before and after Ramadan/Eid, and for three days before and after Sallah. The greetings use green text and plain warm wording from Dronebug Technologies and Services.

Islamic dates were confirmed from the Fiqh Council of North America calculated calendar and cross-checked for 2026 to 2030. `scripts/refresh-seasonal-dates.mjs` rechecks them each October; local moon sighting can move a date by one day.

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
- **Sales Journal**: Daily / weekly / monthly / custom date-interval stock-and-sales book with `Date | Items | Debit | Credit` columns. Credit opens the day with the Maximum Stock Value and records each added-stock event; Debit records Sales by Cash, POS/Card, Transfer, Credit and approved expenses. `Value of Stock − Total Sales = Balance c/d`, carried forward as the next day's `Balance b/d` until the next inventory addition. Closing and brought-down balances follow the same reversed rule, and totals still balance. Restocks and sales update the page instantly; A4 print preview (PNG/PDF) and CSV export share the financial statement's letterhead and footer.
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
- **Secure**: Records stay on this device. Cloud Sync is coming soon.
- **Customizable**: Adaptable to different business needs
- **Professional**: Enterprise-grade features at small business scale

## Windows installer

The release installer is `bundle/Senior Citizen Storebox_2.3.0_x64-setup.exe`.

- Size: 7,420,116 bytes
- MD5: `0251320f1af81bc59a3f28a03b8faa9e`
- SHA-256: `9f58702307fadaf0fc6d31fec57085580ba32c67341b30b7172e68ab0e1babbb`

## Version History

- **2.3.0 — Senior Citizen Storebox bundle** — Offline-only custom bundle. Rebranded the app name, icons, splash, receipts, reports, backups and installer to Senior Citizen Storebox. The Cloud Sync page shows a coming-soon pre-order promotion with Professional, Ultimate and Royal Elite plans. Jummat Mosque Gate, Palluja Market Jimeta and 09060398994 are the editable shop defaults. Day Book sales support unlimited items, a serial item note and optional backdating. Credit sales open a customer contract form, show unpaid status on the receipt, create a final paid receipt on settlement, keep the old receipt for evidence and count the sale once in reports. The Sales Journal places stock on Credit and sales or expenses on Debit.
- **2.3.0 — base release** — Added QR phone connection, hidden install links, device lock across branches, branch identity, hard tier business limits, regenerated icons and a shared desktop/mobile/PWA identity build step.
- **2.2.1** — Corrected the product identity everywhere, moved external addresses into an ignored encoded configuration file, and made sync carry the full record history from oldest to newest.
- **2.2.0** — Added annual Cloud Sync, phone/PWA access, pairing code, two-device limit, business tiers, negative-stock handling, 30-day activity history and seasonal greetings.
- **2.1.4** — Added Day Book with draft and Admin approval, plus offline daily, weekly, monthly, quarterly, yearly and full business packs.
- **2.1.3** — Added piece-based carton valuation, F11 Analytics and F12 Admin navigation, and clickable POS rows.
- **2.1.2** — Added multi-business workspaces, inventory transfers, Sales Journal and the trusted clock.
- **2.1.0** — Added stacked discounts and box-first sale lines.
- **1.2.0** — Added two-step setup, guided backup folder selection and light-theme readability fixes.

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
**For**: Senior Citizen Storebox
**Main shop address**: Jummat Mosque Gate, Palluja Market Jimeta.
**Main phone / WhatsApp**: 09060398994
**Purpose**: Offline point of sale, inventory and records for phone and phone accessory shops

## Support

- Email: dronebugtechnologies@gmail.com
- Phone / WhatsApp: +2347035716349

---

**Built for small business success**