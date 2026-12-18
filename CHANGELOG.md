# Senior Citizen Storebox — Changelog

## Version 2.3.0 — Senior Citizen Storebox custom bundle (2026-12-18)

### Identity and shop details
- The app name, window title, splash, icons, receipts, reports, ledger, backups and installer metadata now use Senior Citizen Storebox only.
- App icons come from the Senior Citizen artwork. The full artwork is shown on the promotional page.
- Default receipt details are Jummat Mosque Gate, Palluja Market Jimeta and 09060398994. Address, phone, tagline, receipt notes and logo remain editable in Hardware Config so other shop installations can use their own details.

### Sales and Day Book
- A Day Book sale can contain any number of inventory items.
- The written note is a numbered item list in receipt order, with quantity, price and line total.
- Sale date and time are optional fields. Leaving them blank records the current time; entering them records a missed sale at its original time. Written date and time stay fixed after approval.
- Choosing Credit in Sales or Day Book opens a customer contract form for the full sale value, part payment and settlement date.

### Credit settlement and reports
- Credit receipts show the contract number, due date, part payment, unpaid balance and credit status until settled.
- Full settlement in the Customer tab creates a final PAID IN FULL receipt in Sales Records.
- The original unpaid receipt is crossed off but kept for evidence. Stock is never reduced twice and reports count the sale once.
- Settlement records with date and time are shown in the Customer tab.
- Sales Journal stock and opening balances are on the Credit side. Sales and approved expenses are on the Debit side. Closing and brought-down balances follow the same reversed rule and totals still balance.

### Cloud Sync page
- Cloud Sync remains the page name, but the page shows a coming-soon pre-order promotion instead of sync controls.
- The three plans are Professional at 50,000 naira per year, Ultimate at 75,000 naira per year and Royal Elite at 100,000 naira per year.
- Each plan offers a WhatsApp pre-order request and a Gmail request with the plan and price already filled in. No payment is taken in the app.
- No sync activation, phone pairing, device list or manual sync is available in this bundle.

### Verification
- The bundle is offline-only. No cloud sync attempt is made in the background.
- Type checking passed and all 203 tests passed.
- Windows NSIS installer `Senior Citizen Storebox_2.3.0_x64-setup.exe` is bundled in `bundle/`: 7,420,116 bytes, MD5 `0251320f1af81bc59a3f28a03b8faa9e`.
- The installer reports product name Senior Citizen Storebox, version 2.3.0 and the correct Dronebug Technologies and Services copyright.

## Version 2.3.0 — Base connected-branches release (2026-12-14)

### Phone connection
- The connection code is now a QR code. It carries the hidden install address for either the Android app or the web app shortcut, so the phone saves the app directly.
- Added an Android app / web app choice and a plain-language link fallback with open and copy buttons. No address is printed in the app.
- Once an Admin has verified sync and a phone is connected, the QR code and link controls disappear from every branch. Tech Support can request a device change when a phone is lost, which brings the controls back.

### Branches and plan limits
- Each bundle has a hidden branch identity and focuses on one business in its area. An Admin can still open every business dashboard from any branch console.
- Business rows are now hard-limited by the bundle tier in both the app and the cloud row. A 2 to 5 bundle stops at five businesses, a 1-business bundle stops at one, and a 6 to 10 bundle stops at ten. Stock transfer cannot create a row beyond the tier.
- Connected-device records are now synced, so a new install cannot connect another phone until an Admin requests a device change.

### Identity
- Regenerated the Windows, Android and iOS icons from the Senior Citizen Storebox logo. The previous Windows icon was still the old custom-build logo.
- Added a hidden mobile identity configuration and a build step that keeps the desktop name, mobile app name, PWA name, icon and splash screen identical for each bundle.
- The PWA can now install directly from the hidden shortcut link and offers a home-screen install prompt when opened that way.
- Removed the old custom-build name from the recovery guide, installation guide, app metadata, receipt print job name and Windows startup message.

### Verification
- Added regression tests for the tier hard limit, device lock and QR connection flow.
- Type-check clean and 22 test files with 202 tests passing.
- The Senior Citizen custom bundle installer is built only after the localhost preview is approved. Size and checksum are recorded after that build.
- The Android release workflow now installs the Android NDK, builds a universal APK with the Tauri CLI directly, and publishes it under the same asset name used by the hidden phone download link. The first two tagged runs failed before compilation; the corrected workflow is pushed on the same release line.
- Existing app identifier and database filename are unchanged, so shop data is preserved.

## Version 2.2.1 — Senior Citizen Storebox Cloud Sync correction (2026-12-13)

### Corrected identity
- Removed the incorrect legacy business name from saved defaults, printer presets, the local schema header and the boot screen. The application identity is Senior Citizen Storebox everywhere.

### Full-history sync
- Sync now sends every record type from the oldest entry to the newest, and merged records are stored in the same date order. No record type is left behind.
- Only the cloud copy of the activity history is trimmed to 30 days. The device keeps the full activity history and every other record indefinitely.

### Hidden connections
- All external addresses and the cloud access key are now stored encoded in an ignored configuration file. They are decoded only when the app opens a help page or sends a sync request.
- No address, connection name or request address is shown anywhere in the desktop app, phone app or PWA.
- Pairing still uses the hidden connection address, so scanning the code continues to open the correct phone app.
- Sync request methods, record names and payloads are unchanged, so the cloud service still understands every update.

### Verification
- Type-check clean and 22 test files with 200 tests passing.
- Added regression checks that fail if a readable address, provider name or old brand returns to the tracked app files.
- Windows NSIS installer `Senior Citizen Storebox_2.2.1_x64-setup.exe` is bundled in `bundle/`: 5,693,796 bytes, MD5 `6524b9def3335219900a8f4b95e3dc9e`.
- Existing app identifier and database filename are unchanged, so shop data is preserved.

## Version 2.2.0 — Senior Citizen Storebox Cloud Sync (2026-12-13)

### Cloud Sync
- Admin has a new Cloud Sync page showing connection status, business tier, connected devices, pending changes, the yearly agreement and a pairing code for the phone.
- The phone app and PWA use the same workspace as the computer. Sales, inventory, inventory transfers, customer ledger, expenses, staff accounts, audit history, reports and Admin tools can be used from the phone.
- Every page with syncable records has an Update now button at the top right. While online, the app also updates every 30 seconds.
- Records are saved on the device first and merged by identity. Repeated sends cannot duplicate sales or reduce stock twice; equal timestamps keep the local record.
- If stock runs out before a sale syncs, stock is allowed to go below zero and the item is marked for attention instead of being silently reset.
- Only two admin devices are allowed: the original computer and the phone that scans the pairing code. A third attempt shows a plain contact-admin message.
- The admin cloud row stores the tier as one business, two to five businesses or six to ten businesses. An eleventh business is blocked with the same plain message.
- Staff can only change businesses assigned to them. Admin can work in every business from either device.
- Activity history stays in full on the device; the shared copy keeps the last 30 days.
- Cloud settings are placeholders until the annual plan is configured. `cloud/schema.sql` contains the one-row-per-business table, device limit, merge function and 30-day cleanup.

### Mobile, PWA and wording
- Added a web app manifest, service worker, mobile layout rules, Senior Citizen Storebox splash identity and regenerated icons. Android bundle settings use `src-tauri/tauri.mobile.conf.json`; the PWA is hosted on the cloud subdomain.
- No address is printed anywhere in the app or PWA. The hosted page redirects people without access to the product page.
- A new plain-English Software and Cloud Agreement covers the optional annual cloud subscription, two devices, phone security and audit retention. Acceptance is versioned, so existing users see it once on upgrade.
- Phone access uses the device unlock or face/fingerprint check first, then the normal admin sign-in.

### Seasonal greetings
- Added a thin passing greeting from 8 December to 3 January with snowman, snowflake and tree marks at both ends and green text.
- Added Ramadan and Sallah greetings with moon, star and mosque marks at both ends. The Ramadan window starts three days before Ramadan and ends three days after Eid; Sallah runs three days either side of Eid al-Adha.
- Dates for the next ten years were confirmed from the Fiqh Council of North America calculated calendar and cross-checked for 2026 to 2030. `scripts/refresh-seasonal-dates.mjs` rechecks them each October.

### Verification
- Type-check clean and 22 test files with 197 tests passing.
- Windows NSIS installer `Senior Citizen Storebox_2.2.0_x64-setup.exe` is bundled in `bundle/`: 5,694,235 bytes, MD5 `ca43733dbeab30b1b471046121e324a2`.
- Existing app identifier and database filename are unchanged, so shop data is preserved.

## Version 2.1.4 — Dasault 360 Full Build (2026-12-05)

### Offline daily business packs
- Each shop can export one Excel **Business Pack** bearing the business name, the chosen period and an exact date/time stamp, then send it by WhatsApp or email. Nothing in this flow needs an internet connection.
- The period selector offers **Daily (today), Weekly (last 7 days), Monthly (this month), Quarterly (this quarter), Yearly (this year)** and **All records**. Sales, expenses, stock effects and notebook lines are all limited to the chosen span; the span is written into the workbook.
- The pack contains flat sales lines (every receipt repeated on each line, with full bill totals), expenses, exact pieces sold for stock deduction, and the shop's Day Book.
- Importing a pack writes **real sales and real expenses**, reduces stock by the exact pieces sold, and immediately refreshes Sales Journal, Financial Records, Dashboard and Analytics. A visible banner reports what changed.
- Receipts are tagged with the exporting business, so two shops that both start at receipt 0001 never collide at head office. Cumulative packs and repeated imports no longer deduct the same sale twice.
- Expenses and notebook lines use stable identities; importing the same pack again adds nothing. The active business is checked against the pack before importing.

### Day Book (F10)
- Notebook-style page with tappable lines and an **Add Entry** form. Staff record sales or expenses with goods, quantity, price, payment method, customer and expense type.
- Date and time are written once and stay locked. Draft details can be edited or deleted; only an Admin can approve a draft into a real sale or expense.
- Approved lines are immutable and link to the record they created. The Day Book travels inside its business workspace and inside the daily pack.

### Data and version
- The notebook uses an additive table and additive backup fields; existing shop data, accounts and identifiers are preserved on upgrade. Existing staff accounts receive Day Book access once, after which an Admin may remove it.
- All UI labels, backup metadata, installer details and documentation now read **v2.1.4**.

## Version 2.1.3 — Dasault 360 Full Build (2026-12-04)

### Correct carton and pack stock valuation
- All carton/pack stock is now valued **in pieces at the owner's maximum price per piece**: `total pieces × Max / piece`. Whole boxes are no longer added on top of the pieces, which previously inflated the total.
- Example: 25 cartons of 6 pieces plus 5 loose pieces = 155 pieces × ₦5,000 = **₦775,000**.
- Inventory, the Dashboard, Stock Adjust, the Sales Journal and inventory transfers all share one valuation helper.
- Adding or editing a carton/pack item now **requires a Maximum price per piece**. Existing items keep a derived rate from the box price until they are edited, so upgrading does not change saved records.

### Navigation cleanup
- **Analytics (F11)** and **Admin (F12)** now have their own sidebar icons and shortcuts. The three-dot More menu has been removed completely.
- Lock icons and the plain-language "Only Admin can access this feature" message still apply to pages a staff account cannot open.

### Faster selling
- Click anywhere on a product row in Sales to add it to the bill. The **+ Add** button still works and no longer adds twice.

### Version
- All UI version labels, backup metadata, installer details and documentation now read **v2.1.3**. In-place upgrades keep the same app identifier and database file, so stocks, sales, customers, staff and audit history are preserved.


## Version 2.1.2 — Dasault 360 Full Build (2026-12-02)

### Rebrand — Dasault 360
- App, window, installer, backups, receipts, financial statements, Sales Journal and every document now read **Dasault 360**. Icons and logos were regenerated from `assets/Dasault 360.png`.
- Business name, address, phone, tagline, receipt notes and logo are editable; receipts and reports carry the Dronebug Technologies & Services credit.
- Fully unlocked custom build: every feature and theme is available with no license activation.
- The first-launch **Software License Agreement** was restored in the same plain, simple wording. Acceptance is remembered, so it appears only once before setup or sign-in.
- In-place upgrade keeps the unchanged app identity and saved data location `senior_citizen_accessories.db`.

### Multiple businesses
- New **Dashboard (F1)** summarises stock value, sales today, all-time sales and low-stock items for every business, with an **Add Business** action and a four-step guided checklist.
- Each business keeps its own products, stock, sales, customers, debts, expenses, Sales Journal and receipt details. Staff accounts and hardware settings stay shared.
- Each business can also store an optional default theme — for example White for one shop, Dark for another and Royal Navy for a third. Switching business applies that theme; a business with no theme selected follows the current theme.
- **Transfer Inventory (F4)** moves pieces, the full stock of one product, or the entire inventory to another business. Destination products are created automatically with source prices and pack settings.
- Every transfer is listed in **Transfer History** and written to the **Audit Trail**. Transfers do not post sales or money entries.
- Existing records are adopted as **Business 1** on first v2.1.2 launch; saved datasets for other businesses are additive and fully portable in backups.

### Carton and pack valuation fix
- Every carton/pack is converted to pieces and the whole stock is valued at the **Maximum price per piece**. `Max / piece` is now required when adding or editing a carton/pack item.
- Example: 25 cartons × 6 pieces + 5 loose pieces = 155 pieces; at ₦5,000 maximum per piece the stock value is **₦775,000** (not ₦900,000).
- Legacy items without a maximum piece price still derive `carton price ÷ pieces per carton`, so a ₦10,000 box of 12 remains ₦10,000 until the owner edits it and enters the real piece maximum.
- Inventory totals, stock adjustment, stock additions, the Dashboard and the Sales Journal share one valuation helper.

### Sales Journal and cleaner wording
- The Reports tab formerly called Ledger is now **Sales Journal**, including its A4 heading, preview, exports and filenames.
- Quick date buttons — Today, Yesterday, Last 7 Days, This Month and Custom — were added alongside the Daily/Weekly/Monthly/Interval controls.
- Internal technical words (Tauri, Vite, Rust, SQL, bcrypt and storage paths) were removed from all user-facing screens and replaced with plain business language.

### Staff and business permissions
- One Administrator controls every business. Staff accounts can be assigned to one or more businesses chosen in **Admin → Staff Users**; older staff accounts keep only the business that was already open.
- Staff receive only the pages the Administrator ticks. **Inventory**, **Transfer Inventory**, **Themes & Display** and the **Admin** console stay locked unless specifically granted; each role preset was reviewed so cashiers do not receive stock or transfer rights by default.
- Locked pages remain visible with a lock icon and open a plain-language panel with a large padlock: **“Only Admin can access this feature.”**
- The staff Dashboard lists only assigned businesses and shows sales and low-stock figures; stock values, product counts and business-level theme defaults are hidden. The Dashboard remains available as the business picker for every account.

### Full or selective reset
- Admin → **Reset Records** clears selected record types for one business or all businesses, or performs a full factory reset.
- Every reset requires typing **RESET** and is written to the Audit Trail. User accounts and login are preserved.

### Post-preview corrections
- **Analytics (F11)** and **Admin (F12)** now have dedicated sidebar icons. The three-dot overflow menu was removed completely.
- In **Sales**, the entire product row is clickable to add that item to the bill; the **+ Add** button remains as a shortcut and does not double-add.
- Carton/pack valuation was corrected to value all pieces at the entered maximum price per piece, with the key example above tied exactly to ₦775,000.

## Version 2.1.1 — ABU MUHSEEN COMMUNICATIONS Full Build (2026-12-01)

### Rebrand — ABU MUHSEEN COMMUNICATIONS
- Every app, dashboard, window, installer, backup, receipt, financial statement, ledger and document identity now reads **ABU MUHSEEN COMMUNICATIONS**. The former names appear only here in release notes and in safe migration logic, never in the app UI.
- Icons and logos are regenerated from `assets/abu_muhseen_logo.png`.
- Receipt defaults are **Block I, Shop 9 & 10, Palluja Gambo Jimeta Market, Jimeta Yola Adamawa State.** and **Phone / WhatsApp: +2347064543109 / +2348132797643**. Business name, tagline, address, phone, header note and logo remain editable in Hardware Config.
- Developer/support contact remains Dronebug Technologies & Services.
- Continues the data-preserving in-place upgrade: the saved data location and database file `senior_citizen_accessories.db` are unchanged. The additive branding migration now also recognises the previous Alhaji Rabiu Global Entreprises stock defaults; owner-customized values and all business rows are untouched.

### Ledger tab in Reports
- Reports now has two tabs: **Financial Record** (default) and **Ledger**.
- The Ledger is a traditional account-notebook page with exactly four columns — **Date | Items | Debit | Credit** — using the same letterhead and footer as the Financial Statement.
- Date picker supports **Daily**, **Weekly**, **Monthly** and a custom **Date Interval**. Daily shows one day's double-entry book; weekly/monthly/interval show one combined ledger with one opening, one set of sales totals and one closing balance.
- Debit side opens the day with the **Maximum Stock Value** (stock on hand valued at retail price), then lists each **Added Stock** event with its date. Credit side lists **Sales by Cash**, **Sales by POS/Card**, **Sales by Transfer** and **Sales by Credit** (net totals; split payments divided by their entered cash/transfer amounts).
- `Value of Stock − Total Sales = Balance c/d`; that **Balance b/d** opens the next 24 hours and carries forward until another inventory addition. Restocks appear in chronological order, so a restock made after a sale follows that day's sales rather than sitting directly under the opening balance.
- Stock additions are now persisted in an additive `stock_movements` table, so every restock and every sale updates the ledger instantly. The opening baseline is snapshotted once at first v2.1.1 launch; older sales remain in the old books.
- A4 print preview (PNG/PDF) and CSV export are available, with the same letterhead/footer.

## Version 2.1.0 — Alhaji Rabiu Global Entreprises Full Build (2026-11-26)

### Rebrand — Alhaji Rabiu Global Entreprises, FKA Rabiu Entreprises
- Every app, dashboard, window, installer, backup, receipt, financial statement and document identity read **Alhaji Rabiu Global Entreprises**.
- Icons and logos used the existing `assets/Rabiu Entreprises.png` artwork.
- Receipt defaults were the Palluja Market head-office address and +2348030732220.
- Developer/support contact remained Dronebug Technologies & Services.

### Fully unlocked full build
- No license key, no activation screen, no PRO price and no locked-feature upgrade message.
- ADMIN/staff setup and sign-in are restored; Financial Records, Analytics, Staff Users, Categories, Audit Trail, Security & Recovery and all seven colour themes are usable.

### Data-preserving upgrade from Rabiu Entreprises
- The saved data location and database file `senior_citizen_accessories.db` are unchanged, so installing over the old Rabiu build preserves products, stock, sales, customers, users, expenditures, audit logs and backups.
- A one-time additive branding migration updates only untouched old stock receipt defaults to the new name/address/phone. Owner-customized values and all business data are left intact.

### Box-derived wholesale piece pricing
- When at least one carton/pack is on a line, loose pieces are no longer priced from the piece ladder: they are priced at **actual box price ÷ pieces per box** (e.g. ₦10,000 ÷ 12 = ₦833.3333). That rate is derived, non-editable and re-derives whenever the box price changes.
- Receipts and sales records show the combined double-entry footer: `19 pcs × ₦833.3333 = ₦15,833.33` and `Box check: 1 carton × ₦10,000.00 + 7 pcs × ₦833.3333 = ₦15,833.33`. Piece-only sales keep their own price ladder; existing records are untouched.

### Percentage discounts and seasonal coupons
- Every product can carry its own **discount percentage** plus an optional **coupon/season code**, set before adding the item or edited later on the bill line. Typing it immediately shows the money coming off that line and the new line total.
- The whole bill has its own **percentage discount / coupon** next to the existing **cash discount**; a sale may use no discount, cash only, product %, bill coupon, or any/all together.
- Stacking is sequential: product % off each gross line, bill % off the discounted lines, then the fixed cash discount. Gross, each deduction, coupon labels, total saved and payable total reconcile on the POS bill, preview, on-screen receipt, ESC/POS printout, sales record, sale detail and CSV/XLSX/PDF exports.
- All new data lives in additive optional fields/columns, so sales saved before v2.1.0 display exactly as before and no older sale is rewritten.

## Version 2.0.7 — Sale-item durability (2026-11-04)

### Past sales keep their item lines
- Fixed the defect that could save a receipt's header and total but silently drop its **product, quantity, rate and unit** lines. Items are now written with a defensive mapper that can never abort the write, and every receipt is retried on its own so one bad record cannot block the rest.
- Sales-write failures are no longer silent: they raise the existing storage warning and write a **"Receipt Save Failed"** audit entry.
- Failed receipts are quarantined for the session (retried on the next launch) instead of poisoning every later receipt.

### Receipt numbers
- Receipt numbers are now a per-day sequence (`RCT-YYYYMMDD-001`, `-002`, …) instead of a random 3-digit suffix. The old scheme collided with the `UNIQUE` receipt number and aborted the item write.
- If a stored number is somehow already taken, the receipt is renumbered (`~2`, `~3`, …) rather than losing the sale. Numbers are for human reference only; totals, items and dates are unchanged.

### Sales Records
- **Past Sales now opens on “All”** instead of “Today”, so yesterday's receipts no longer appear to vanish each morning.

### Recovery
- Startup now logs a read-only integrity count (receipts, receipts without item lines, orphan item rows).
- When an older backup copy still contains a damaged receipt's items, they are restored with an **additive, idempotent** insert. Existing item rows are never updated or deleted, and nothing outside `sale_items` is touched.

## Version 2.0.6 — Joainas Mart (custom build)

### Rebrand — Joainas Mart
- Product, installer, window title, sidebar, login/setup, license, splash, footer and developer panel now read **Joainas Mart**.
- Default business/store name and receipt header are **Joainas Mart**. The business name remains editable in **Hardware Config → Receipt Printer → Business Name**.
- Existing installs keep their saved data location; untouched old-brand receipt defaults are migrated once on startup.
- App icon, installer icon and every in-app logo now come from `assets/Joainas Mart.png`.

### STOREBOX WHITE theme
- Added a 7th theme, **STOREBOX WHITE**: pure white surfaces with near-black/dark-grey text.
- The Dashboard/sidebar menu accent colours are left at their defaults (Sell Service keeps the default blue).
- STOREBOX WHITE is the default theme; a one-time migration moves existing installs onto it.

### Receipts
- Native ESC/POS receipts stay **text-only** (no bitmap logo), so the 2.0.6 CP437 garbage block cannot return. The logo appears on the on-screen receipt preview and A4 financial statements.

## Version 2.0.6 (2026-10-23) — Trusted-clock recovery and FLASHALERT

### No more false clock warnings after a restart
- The trusted-clock gate now blocks **only a backward rollback**. A forward gap (lunch break, overnight, weekend, a long shutdown) is normal downtime and is accepted automatically; it advances the anchor instead of raising a tamper warning.
- Removed the old "more than 30 minutes ahead = tampered" rule that produced the false warning after almost every restart on a shop that had been closed for a while.
- A forward gap over 24 hours is still noted in the diagnostics/audit context, but it never blocks sign-in or sales.
- Real backward clock changes are still detected, audited and blocked for sessions without an override.

### Persistent FLASHALERT for non-admin override sessions
- Non-admin staff can now sign in with a valid password while the clock is unverified. They can also **keep selling** — the shop is not forced to stop while the ADMIN is away.
- Each override login creates a persistent top-of-app **FLASHALERT** naming the username, role, login time and reason. It survives logout and app restarts.
- Sales completed under the override are recorded normally and tagged (`clockOverride`) in Sales Records, with a dedicated "Sale Completed Under Clock Override" audit row. The ADMIN can reconcile stock and cash when they return.
- Only an **ADMIN login** or an **ADMIN-password verification** clears the FLASHALERT. There is no non-admin dismiss button. Correcting the Windows clock afterwards does **not** silently erase the alert — the evidence and tagged sales remain until an ADMIN reviews and verifies.
- An ADMIN login under a warning verifies/re-anchors the clock, rewrites the native startup stamp (`accept_startup_time`), clears every pending FLASHALERT and restores normal sales. ADMIN sessions never show a FLASHALERT for their own login.
- The live clock monitor no longer auto-logs-out a session that carries an override; sessions without an override still sign out on a genuine rollback.

### ADMIN recovery fixes
- The recovery modal now accepts vaults with **1 question** (new installs) as well as legacy 5-question vaults. Previously it incorrectly required exactly 5.
- Changing the ADMIN password in **Admin → Staff** now updates the encrypted recovery-vault copy so recovery reveals the current password.
- Added a controlled **developer reset** for installs with no vault: enter the developer master code and a new ADMIN password. The reset updates the bcrypt hash, syncs any existing vault and writes an audit entry.
- Corrected outdated recovery documentation, storage-key names and app-data paths in the UI and `RECOVERY_GUIDE.md`.
- A bcrypt hash is never treated as reversible: without a vault, the only support path is the developer reset.

### Quality and packaging
- Added tests for the forward-gap policy, long-shutdown restart, persistent FLASHALERT storage and runtime override lifecycle.
- Version bumped to **2.0.6** across the frontend, Tauri config, Rust crate and lockfile.
- Rebuilt the NSIS installer as `Joainas Mart_2.0.6_x64-setup.exe`.

## Version 2.0.5 (2026-10-22) — Joainas Mart

### Rebrand — Joainas Mart
- Product, installer and window branding are now **Joainas Mart** (previously Senior Citizen Storebox). Default receipt header/business name and the developer panel show Joainas Mart v2.0.5.
- Receipts and financial statements keep the small **DroneBug Technologies & Services** developer credit and support contact.
- Icons regenerate from `assets/Joainas Mart logo.png`; the Tauri identifier stays `the same saved data location` so existing shops keep their data directory.

### License activation removed
- Removed the offline `.lic` activation screen, Ed25519/Argon2 Rust commands, and all license UI. Installation now goes straight to setup (fresh install) or login (existing shop) — no license file or activation password.
- Removed `hardware-drivers/license-key.lic` and `license-key.rar` from the distribution.

### Depleted-stock and negative-stock workflow
- Adding an out-of-stock product no longer fails with a toast. Inventory-authorized users get a popup to **Add Stock** (restock then sell the requested quantity) or **Sell Anyway**; other roles are told to ask a manager.
- Grid, list, search and barcode-scan paths all use the same request flow. Depleted items stay clickable instead of showing a disabled button.
- Negative stock is now real: sales decrement stock below zero, the cart allows quantity increases for a negative-stock line, and inventory shows a red `OWED` badge.
- Add Stock resets a negative count to the quantity received (`-3 + 5 → 5`); non-negative stock increments normally (`10 + 5 → 15`). Every restock is audit-logged.
- New shared helpers in `src/utils/stock.ts`; the inventory screen gains a restock dialog (`StockAdjustModal`).

### Price display and floor rules
- Legacy single prices are treated as **maximums** and are discountable (no implicit floor). A min-only product displays `₦X+` and can sell at or above X. A real range displays `₦min – ₦max`.
- `backfillMinPrices()` no longer writes `minPrice = retailPrice` on every launch, so max-only products stay max-only.
- Historical receipts always show the actual sold price; ranges belong to the product, not old sales.

### Backup recovery and legacy data preservation
- Recovery now stops after the **first** backup that yields any data (sales, products or users), instead of merging every candidate file. This fixes the >5-backup inventory corruption.
- Backup validation requires a real numeric `stockQty`; products are deduped by **ID and barcode**; live stock is never overwritten (defensive post-merge assertion included).
- Legacy JSON backups are normalized on adoption: every inventory item becomes a Product, categories move under the Products root (`Services`/`Edibles` become `Services (Legacy)` / `Edibles (Legacy)`), and single prices become maximums while explicit `min < max` / tier ranges are preserved.
- Existing databases get the same **safe live migration** once: categories are grouped under Products, items without an explicit kind become Products, deliberately recorded service/edible kinds are preserved, and only non-range prices lose their implicit floor.

### Quality and packaging
- Replaced the stale bug-condition exploration test with real regression/property tests for pricing, stock reset, backup merging/normalization, branding/version and WCAG theme contrast.
- Fixed muted-text contrast in the Ruby Red and Midnight Black themes.
- Rewrote the installation guide for 2.0.5 and rebuilt the NSIS installer as `Joainas Mart_2.0.5_x64-setup.exe`.

## Version 2.0.0 – 2.0.4 (reconstructed consolidated entry)

> **Note:** the original per-release notes for these versions were not preserved in the repository. This consolidated entry is reconstructed from the shipped installers and code history; it is clearly labelled so it is not mistaken for a contemporaneous changelog.

- **2.0.0** — Joainas Mart base release: rebranded application shell and installer, local-first storage with SQLite vault, retained users/sales/customers/products from the 1.x line, and the existing POS/inventory/reporting modules.
- **2.0.1** — Recovery and update hardening around sibling-database merging and JSON backup adoption; improved startup diagnostics and install-evidence checks so updates land on login instead of re-running setup.
- **2.0.2** — Pricing/quantity-tier refinements and safer cart restoration; continued receipt/statement branding cleanup.
- **2.0.3** — Installer/build maintenance for the Windows x64 NSIS package, driver bundle updates and version metadata alignment.
- **2.0.4** — Stability fixes in storage initialization and backup-folder handling; prepared the codebase for the 2.0.5 rebrand, license removal and depleted-stock work.

## Version 1.6.0 (2026-09-22) — Senior Citizen Storebox open-source

### Rebrand — Senior Citizen Storebox
- Every AMOR name across the app (sidebar, splash, receipts, statements, installer, window title) is now **Senior Citizen Storebox**. New in-app logo + desktop icon set from `assets/Senior Citizen.jpg`.
- Open-source edition: no login/setup gate (single local user) with Premium-locked Reports, Analytics, Staff Users, Audit Trail, Security & Recovery, Categories and extra themes (dark theme included).

### Store currency selection (global)
- Full ISO-4217 list (~170 currencies, NGN default). Pick during first-time setup or change anytime in Admin → Database → Store Currency; prices update instantly, every change is audit-logged.
- Each sale/expenditure is stamped with its currency — old records keep rendering in their original currency (pre-currency rows read as NGN). Per-currency decimals (JPY 0, KWD 3). Thermal receipts use printer-safe codes ("NGN 1,500.00") since ESC/POS codepages lack ₦/€/₹ glyphs.
- Currency travels with JSON backups (restoring an old backup keeps the current setting).

### Setup/persistence hardening (from 1.5.1 field reports)
- Admin setup verifies the vault write before leaving the wizard (no more silent setup loops); setup defaults to showing on zero accounts; boot storage self-test fails loud with the reason instead of looping.
- Rust backend unified on the bundle identifier with legacy config migration; startup clock validation now checks backward jumps across restarts.

## Version 1.5.1 (2026-09-18)

### Rebrand — AMOR CAKES AND MORE IMS
- Every Senior Citizen Storebox/Dronebug name across the app (sidebar, splash, receipts, statements, installer, window title) is now **AMOR CAKES AND MORE IMS (Inventory Management System)**.
- New desktop icon + in-app logo from `assets/AMO CAKE AND MORE LOGO.png` (Tauri icon set regenerated).
- Receipt numbers now use the `RCT-YYYYMMDD-###` short form (old `JM-` receipts keep their numbers).
- Theme `SENIOR CITIZEN Dark` renamed to `Senior Citizen Dark` (id unchanged, saved choices carry over).

### Full Build — All 1.4.9 Features Unlocked
- Login/auth, Staff Users, Reports, Analytics, Audit Trail, Security & Recovery and all themes are enabled. No locked modules remain.
- **1.5.0 upgrade path:** 1.5.0 had no login, so existing shops have data but zero accounts. 1.5.1 shows a one-time upgrade setup ("Create Your Admin Account — Your Data Is Kept") that only ADDS the admin and preserves all products, sales, customers and records, then lands on normal login. Installs over 1.5.0 in the same folder with zero data loss.

### System Clock Tamper Protection (offline, real-time, both directions)
- New trusted wall-clock anchor (high-water mark + monotonic sale sequence, stored in SQLite + local mirror). Moving the OS date **more than 30 minutes in EITHER direction** — backdated past OR fake future — BLOCKS new sales and sign-in identically, with an on-screen warning; every block and every admin re-anchor is written to the audit trail (so the trail is the backstop, never the only defense).
- The anchor is never raised while blocked, so simply correcting the clock heals without any action. For genuine fixes (dead CMOS battery, legit correction), an ADMIN can re-anchor from the login screen ("ADMIN clock correction" — password-verified, reason required, audited) or Admin → SQLite DB & Backups → System Clock Protection.
- A live monitor ticks every couple of seconds app-wide and re-checks instantly whenever the window regains focus: the moment tampering is detected the user is **signed out automatically** (Save/Print attempts under a fake date sign out immediately too), and **sign-in stays refused until the date/time is fixed** — with or without the right password. The moment the clock is corrected, POS, login and Admin all unblock live within seconds. No refresh, no restart.
- POS checkout validates each receipt's date/timestamp; backdated or future-dated sales are refused before stock moves.

### Login Banner Fix
- The update/backup notice that sat on TOP of the login screen (covering username/password) now sits at the BOTTOM with a capped height, so sign-in is never obstructed.

## Version 1.4.9 (2026-09-10)

### One-Way Setup Latch — Update Opens Login, Never Setup
- Fresh install (no flag, no accounts, no install evidence anywhere) is the ONLY path to the admin-creation wizard. Updates with zero loadable accounts but install evidence land on LOGIN with an inline recovery panel (Scan & unite, Restore backup file, Retry, Start-fresh link) — creating a second admin over orphaned data is impossible.
- Install guidance: run the new `.exe` directly over the existing install (same folder). Data lives outside Program Files, so uninstall-first is unnecessary.

### Guaranteed Quit (white-screen hang killed)
- New native `force_exit` command (`std::process::exit`, zero new deps) backs the close path: snapshot → best-effort vault flush → destroy → force-exit. No throw or wedge can strand a blank window again.

### Hang-Proof Startup + On-Device Debug Log
- Every table load individually guarded (one bad table can't empty all caches into a phantom setup screen) with per-step timings; `pos-debug.log` in the live DB folder records init/merge/recovery for shop-PC diagnosis.
- Capabilities fixed: `fs:allow-read-dir` + `fs:allow-exists` so scans work first-try.
- Vault flush reentrancy guard (no stacked full rewrites).

## Version 1.4.8 (2026-09-10)

### Local-First Storage — Single Snapshot, Vault at Boundaries
- Every mutation writes caches + ONE localStorage snapshot file (replaced, now includes users/categories/printer config) and marks the vault dirty. SQLite is written ONLY by `persistAllToDatabase()` at logout, window close, shutdown, periodic dirty-check, setup/restore completion, and startup sync. No per-action DB writes, no redundancies, storage stays ~constant.
- Setup wizard, backup restores, and logout all await/trigger the full vault replace instead of the old write queue.

### Close Button Guaranteed (v1.4.7 fix hardened)
- Close can no longer hang: flush capped at 2.5s, then window destroy, with process `exit(0)` as the final fallback — every path out of the close handler progresses the quit. No throw can re-strand the window.

### Sibling-Database Unite at Startup
- First step of init: every known DB file (live folder, parent, Backup, Documents root, old/new app-data pointer targets, both file names) is ATTACH-merged into the live database — idempotent `INSERT OR IGNORE` with PRAGMA column intersection for schema drift. A stale pointer to an empty file can no longer strand accounts or hide sales; a recovery toast names what was united.
- Bundle targets are NSIS `.exe` only from here on (no more MSI).

### Web/Desktop Parity
- Desktop DBs united into the live file and exported to `senior_united_backup_2026-09-10.json` — load it via Admin → Restore on web preview to mirror desktop items.

## Version 1.4.7 (2026-09-10)

### Setup Loop Fixed (v1.4.6 regression)
- App renders a neutral loading gate until storage is ready (or timeout), THEN evaluates license/setup — no more setup-from-scratch on every launch.

### Close Failsafe — No More Task-Manager Kills
- Window destroy forced after ~4s regardless of write-queue state (flush timeout cut to 4s on close + autosave first). Queued setup/user writes survive.

### Old Sales Recovery from JSON Backups
- Auto-scan of the BACKUP folder for `*backup*.json` when the live DB has zero sales: merges receipts/items/missing products (dedupe by id), recovers accounts only when none exist (sets setup flag). Manual **Recover Old Sales from BACKUP Folder** button in Admin → Backups (safe merge, import-once markers, audit logged).

### Local Dates Everywhere
- All picker defaults and "today" filters use local `en-CA` dates (was UTC → off-by-one hiding records in WAT). Stored sale dates normalized to YYYY-MM-DD on load.

### Pre-Sept-10 Records: Single Sold Price
- Sales dated ≤ 2026-09-10 show the single sold price (`₦1,200`, no range) in Sales table + Sale Preview. Newer sales keep the sold-as-minimum range.

### Sleep → Logout Only + Per-User Workspace
- Heartbeat gap detector (>90s stall while visible = sleep): saves workspace + snapshot, returns to login gate. App NEVER closes on sleep.
- Per-account snapshots (bill lines/customer/payment, inventory draft, active tab) in localStorage; next login restores only that account's work. Restore reconciles against the live catalog (drop deleted, clamp qty/stock, keep saved rate when inside current min–max else clamp to max, with summary toast).

### Single Instance
- `tauri-plugin-single-instance`: clicking the desktop icon focuses the running window instead of opening duplicates.

## Version 1.4.6 (2026-09-09)

### Bundle Startup — Splash Hang Fixed
- `main.tsx` renders the app shell **before** storage init (10s timeout race) so the bundle always reaches license/login; a `storage-ready` event refreshes data when the DB catches up. `Analytics` (chart.js) is lazy-loaded so charts can never block first paint. Startup errors now replace the spinner with a message instead of hanging.
- Legacy Joainas-branded localStorage keys auto-migrate to the Senior Citizen keys (license, setup flag, theme, recovery vault, autosave) so upgrades keep working.

### Sales Records — Erasure Fixed + Legacy DB Recovery
- **Legacy DB recovery (Rust):** `resolve_db_path` now searches old Joainas locations (`com.joainas.pos.desktop` app-data, old pointer file, `Documents\Backup\joainas_pos.db`) and **copies** the legacy DB into the new location when the new file is missing — upgrades no longer start on an empty DB.
- **Autosave never downgrades:** restore only applies snapshot slices that are strictly LONGER than the DB (sales/products/customers), and never pushes empty arrays over populated tables. The old `length !==` check could restore a stale snapshot and prune newer rows away.

### Minimum Prices — Existing Prices Assumed Min, Past Records Anchor Min
- **Range display stays** everywhere (Inventory, POS list/grid: `min – max`).
- Products with no explicit min get `minPrice = retailPrice` (existing price assumed minimum); where sales dipped below retail, min falls to the lowest historical sold rate. New/edited items default an empty Min to Max on save.
- **Past records display sold-as-minimum in the range:** Sales table Rate column and Sale Preview Price column now show `soldRate – currentMax` (e.g. `₦1,200 – ₦1,500`) with a `sold min` label; single-price items show `₦X (min)`. Sale items backfill `floorAtSale = rate` on load.

## Version 1.4.3 (2026-09-05)

### Sell Service — Grid Fixed for 1B, List by Default + Preview Toggle
- **Grid lines-only bug fixed:** `POSModule` grid at 368 groceries (and up to 1B) now renders correctly — each card keeps `min-h-[148px]`, `contain:layout paint`, proper `price/unit/name` badges (`whitespace-nowrap`, `break-words`, `title` hover). Removed collapsing `hover:scale-[1.03]` GPU layers. Grid now **paginated 50/page** (`filteredProducts.slice`) with Prev/Next, so a billion SKUs never mount 1B DOM nodes.
- **List by default:** Sales inventory now shows as **List** (table `S/N, Product, Category, Price, Unit, Stock, Add`) by default, as requested. New `Grid|List` pill toggle in `TAP ANY ITEM` header lets user choose; state persists per session, resets on search change.

### Analytics — New ADMIN-Only Menu Before Admin
- New `Analytics` tab (`F8`, `BarChart3` sky) before `Admin` (`F9`), `NAV_CAPABILITY analytics:'admin'` — only `System Admin` / `admin` cap sees it.
- **Product Records** sub-tab: product dropdown (All + single), optional compare product, period `daily|weekly|monthly|custom` (date, week-start, month selects, `from/to` + `Refresh` + audit log), KPI `Qty/Revenue/Records/Avg Daily`, table per-item `Date, Product, Qty, Rate, Amount, Receipt, Cashier` (capped 200), daily spark 14-day buckets.
- **Visualizer** sub-tab: `chart.js 4.5.1` + `react-chartjs-2 5.3.1` with `chartConfig` registration; dropdowns `Product X`, `Product Y (compare)`, `Metric qty/revenue`, `Chart Bar|Line|Pie|Scatter`, `Granularity day/week/month`, `From/To` dates. Bar/Line show X vs Y per period, Pie top-8 product share, Scatter X vs Y correlation per bucket. Thematic dark `bg-[#161b22]` canvas.

### Smart Search + Hidden by Default Untouched
- Products remain hidden until `Show Products` or smart search `≥2 letters` prefix (`name/category.slice(0,2)===q2` or `barcode/startsWith`), with `Type at least 2 letters...` placeholder — no “all on click”.

## Version 1.4.2 (2026-08-31)

### Stock/Sales Sync — Durably Atomic + Auto-Save Cache
- **Atomic sale+stock:** New `dbRecordSaleWithStockUpdate` + `recordSaleWithStockUpdate` — sale header, sale_items and `UPDATE products SET stock_qty = MAX(0, stock_qty - ?)` run sequentially per sale (replaces split `saveSales`+`saveProducts` dual-write that reverted on close). Customer balance also patched.
- **Single-file auto-save cache:** `joainas_autosave_snapshot_v1` in `localStorage` (products/sales/customers/expenditures + timestamp) **replaces** old file each save — no pile-up. Saved synchronously on every stock add/reduce (`saveProducts`, `recordSaleWithStockUpdate`, etc.), on **sign-out** (`App handleLogout → saveAutosaveSnapshot` before clearing session), and on **abrupt closure/shutdown** (`beforeunload/pagehide/visibilitychange` hooks). Restored immediately on next login (`initStorage` restores if snapshot newer/more complete than SQLite, then pushes to DB). Guarantees up-to-date stock & sales even if SQLite queue was lost.
- **Stale-closure note:** `handleCompleteSale` still uses captured `products` — documented as remaining risk (rapid double-checkout). Recommended next: functional updater + `BEGIN IMMEDIATE` + `WHERE stock_qty >= ?`.

### Sales — Clickable Preview In-Page
- New `SaleDetailModal.tsx` thematic `S/N, Product, Qty, Price, Total` + customer/payment (`cashAmount/transferAmount/paymentNote`) + totals. `SalesRecords` rows are now `cursor-pointer` → `Preview` (audit logged) + `Preview|Print` actions; outside row shows `Product Breakdown`, `Qty`, `Rate`, `Total`; full details in modal.

### Sell Service — Bill Dataset Subpage (Not Stock) + Smart Search
- **Full-screen Customer Bill** subpage (`isTableMode`) — hidden by default (`View Bill Table`), not auto >3. When opened: search at top still lets you pick inventory while bill stays visible. Inventory picks **hidden by default** like grid `Products hidden` (purpose: fully see bill without scroll); `Show/Hide Products` toggles. Bill table `S/N, Product, Quantity(±), Price, Total` thematic `var(--accent-color)` header, `flex-1 min-h-0` scroll fix (no more `Red oil` cutoff at footer).
- **Both search + barcode on page:** Left `Search product name/category (2 letters)...` + right `Scan / enter barcode...` + `Scan` button (`ScanBarcode` focus). Shared `barcodeQuery`.
- **Smart search:** Remains hidden until **2 letters** typed; then filters by **first-two-letters prefix** (`name.slice(0,2)===q2` or `category.slice(0,2)` or `barcode.startsWith`/`startsWith(q)`), top 12. Main grid also now `Type at least 2 letters...` when 1 letter.

## Version 1.4.1 (2026-08-22)

### Sidebar — Hardware Config Alignment
- Kept `Hardware Config` label (not shortened) — increased `aside` `lg:w-[220px]` → `lg:w-[240px]` and `label` `whitespace-nowrap` + `shortcut shrink-0` so button stays single-line, same `py-3` height as `Inventory`/`Reports` — fixes red-highlighted wrapping/centering.

### Blank UI After Refresh — Fixed
- `permissions.ts:6` defensive `(capabilities||[]).includes`; `storage.ts:438` hydrates stale empty `capabilities` from `cacheUsers` or full admin caps and persists healed caps, plus `storage.ts:462` ensures `System Admin` never stored as `[]` — no more blank `Sell Service` container after refresh. Requires one re-login to clear old `sessionStorage`.

### Hardening (from 1.4.0 audit)
- `db.ts:905` `audit_logs` now upsert via `json_each` (was `DELETE+loop`); `storage.ts:60` write queue 3× retry with backoff; `storage.ts:347` `visibilitychange` + 15s interval periodic flush for hard-kill/power-loss safety. `busy_timeout=5000` kept.

---

## Version 1.4.0 (2026-08-22)

### Backup / Restore — Complete & Old-File Compatible
- **Categories now included** in export (`categories` added to `backupData` with `schemaVersion: 2`). Old `v1.3.8`/`v1.3.9` files without `categories` still import — legacy files keep existing categories as-is (best option, preserves custom colors) with toast "Legacy backup — categories kept."
- **BACKUP folder actually seeds dialogs** — `pickBackupSavePath`/`pickBackupFile` now pre-fill with `getBackupFolderPath()` so the native save/open dialogs start in the configured folder.
- **Browser fallback via Blob** — replaces `data:` URL+`encodeURIComponent` (2 MB limit) with `Blob`+`URL.createObjectURL` for reliable downloads on large DBs.
- **Durability race fixed** — browser `handleImportBackup` now `await flushWrites()` before reload (was `void flush... 1.2s` fire-and-forget); both paths validate `Array.isArray` for optional tables and abort before any `save*` on malformed file.

### Persistence — Chunked NOT IN Wipe Fixed
- `deleteIdsNotIn` used chunked `NOT IN (40 ids)` — 800 rows split into 20 chunks wiped 760 rows after first chunk. Fixed to single `DELETE WHERE id NOT IN (SELECT value FROM json_each(?))` via `JSON.stringify(keepIds)`. Added `PRAGMA busy_timeout=5000` at `openDb`.

### Auth Hardening
- **Empty-hash bypass closed** — `LoginModal` no longer `passwordOk=true` on empty `password_hash`; blank hash now rejects (guide updated to delete user not blank).
- **Last active admin cannot be suspended** — `AdminModule:handleToggleUserStatus` blocks suspending the sole active `admin` cap holder or self-suspend when last.
- **Session password stripped** — `setActiveUserStorage` now stores `{...user without password}` to `sessionStorage` (XSS exposure).

### Frontend Robustness
- **Sale race** — `App.handleCompleteSale` + `handleAddProduct/Update` now use functional `setState(prev=>)` to avoid stale closures on rapid checkout.
- **POS oversell** — stock cap checks moved inside `setCart(prev=>)` (burst scanner + tap no longer bypasses).
- **Category resync** — `InventoryModule`/`AdminModule` `useEffect` syncs `categoriesProp` → local state; `ThermalPrinterSettings` syncs `config` → `formData`.
- **Dates** — `todayStr` and sale `date` now `toLocaleDateString('en-CA')` (local, not UTC) fixing WAT off-by-one.
- **Setup gate** — `App: isStorageInitialized()` added to prevent flashing setup before `initStorage` completes.
- **Cost Price optional** — label "(optional)" and no `required` (kept from 1.3.9).

### Build Reproducibility
- `src-tauri/Cargo.lock` now committed (removed from `.gitignore`) for deterministic Rust builds.

---

## Version 1.3.9 (2026-08-22)

### Inventory Persistence — Vanishing Stock Fixed
- **Root cause**: every `dbSave*` used `DELETE FROM table` then re-inserted rows one-by-one over slow per-row IPC. Closing the window mid-save left tables empty/partial — ADMIN's "inventory vanished after restart" matches this window exactly, and the same bug could have reached customers/sales if the app was closed at the wrong instant.
- **Fix**: saves now **upsert first, prune stale rows last** via chunked `INSERT ... ON CONFLICT DO UPDATE` + `DELETE ... NOT IN (...)`. The table is valid at every instant; an interruption can only leave a few stale rows (cleaned on the next save), never an empty catalog. Chunked multi-value inserts also cut IPC round-trips dramatically.
- **Close-flush**: Tauri's `onCloseRequested` now intercepts the window X, awaits `flushWrites()` (up to 15 s), then closes — plus a `pagehide`/`beforeunload` best-effort fallback — so queued writes are never killed by a fast close. Applies to all tables including the most recent product adds.
- **Empty-write guard**: `saveProducts/Customers/Sales/Expenditures/Categories` refuse to persist an **empty array over a populated cache** (transient load failures would otherwise let the next save silently wipe dozens of rows). Intentional full clears go through the guarded factory reset and bypass the guard.

### Admin Reset — Accidental Wipes Removed
- The one-click **Reset Inventory** and **Reset Sales & Reports** buttons were removed from **Admin → SQLite DB & Backups**. Once products/sales are added they now stay until explicitly deleted item-by-item or via the **guarded Full System Reset** (requires typing `RESET`). Their `resetSalesAndReports` / `resetInventoryAndProducts` storage helpers were removed.

### Desktop Hardening — No More Accidental Logouts
- A new `useDisableBrowserInterference` hook mounted at the app root now:
 - Suppresses the **right-click context menu** everywhere (on WebView2 it exposes "Reload"/"Inspect").
 - Swallows **F5 / Ctrl+R / Ctrl+Shift+R** so a stray refresh never wipes the per-process login session ("Refresh automatically log out current user" is gone).

### Receipt Header — Truly Centered
- **ESC/POS (thermal)**: header + footer lines are now centered via the printer's native `ESC a 1` alignment alone — manual space-padding (`centerLine()`) was removed because it double-shifted on firmware that honors `ESC a` and left headers visibly left-of-centre on firmware that doesn't. Matches the on-screen `text-center` preview.
- **Print CSS (`window.print` / PDF-on-A4)**: `#printable-thermal-receipt` now uses `left:0; right:0; margin: auto` so the 76 mm/54 mm receipt is **horizontally centered on the page** instead of pinned to the LHS (`left:0` on an A4 sheet put the header at the page's left edge).

### ⌨ Number Inputs — No More Sticky "0"
- New shared `NumberInput` component (`src/components/NumberInput.tsx`, `type="text" inputMode="decimal"`): empty display when the logical value is 0, so clearing leaves a blank field and typing just works; decimals like "10." are preserved while focused; content is auto-selected on focus. Replaces every `type="number"` with `Number(e.target.value)||0`:
 - **Inventory**: Cost Price, Retail Price, Stock Qty, Reorder Level
 - **POS**: Cash Paid / Transfer Paid (split payment)
 - **Customers**: Receive Payment amount
 - **Expenses**: Amount

---

## Version 1.3.8 (2026-08-21)

### Privacy — Developer Phone Removed
- **+2347035716349** removed from all UI, receipts, ESC/POS footer, printer config defaults, financial statements, and setup placeholders. Store address/phone is now entered by the store; the footer now reads **“Software by Dronebug Tech”**.

### Sell Service — Products Hidden by Default
- Product grid is now **hidden by default** (reduces clutter, scanner/search-first workflow). A **Show Products / Hide Products** toggle remains next to the “TAP ANY ITEM TO ADD TO BILL” header; the **{products.length} Items** badge stays visible. When **search is active** (or scanner finds a match) the filtered grid shows even while hidden.

### Payments — Transfer vs POS vs Cash+Transfer Split
- **POS Transfer** split into two distinct methods: ** Transfer (USSD / mobile app)** and ** POS / Card (bank licensed POS device)**. Both are standalone.
- New **+ Cash + Transfer** method: adds manual **Cash Paid** and **Transfer Paid** inputs, a **mini report** (Total / Paid / Balance or Change / Overpay), and an optional **Payment Note** (e.g. “Over-transfer N2,000 given as cash change. Instead of auto-calculating, both amounts are entered manually”). The note and split amounts are stored per sale (`cashAmount`, `transferAmount`, `paymentNote`) and appear on the receipt (HTML + ESC/POS) as `Cash:` / `Transfer:` / `Note:` lines. `Balance Due` can now be negative to show **Change** when over-paid.

### Rewards Removed
- **All loyalty/reward points removed** — no longer applicable. Removed points column from **Customers** left/right tables, points badge from HTML receipt and `Loyalty Points:` line from ESC/POS/text copy, `Point Rate` from Hardware Config, and customer points from header/ledger. Initial demo customers and sales now have `points: 0` / `pointsEarned: 0`. DB columns (`points`, `points_earned`, `point_rate`) remain for backward compatibility but are no longer read/written in the UI. `StockQty` only drives balances.

### Sidebar — Today’s Sales Card Removed
- The **Today’s Sales** gradient card near the theme button in the left sidebar has been removed (per request). The underlying `todaySalesTotal` calculation remains for reports but is no longer shown in the nav.

### Save Only vs Print & Save
- **POS checkout** now offers two explicit actions: ** Save Only (No Print)** — records the sale (default, no print modal), with a hint that PDF/PNG can be exported later from **Sales → Reprint**; and **Print & Save** — saves and opens the thermal receipt for immediate printing. **Cart Preview** mirrors this with **Save Only** + **Print & Save** buttons. All saves are durable before UI refresh.

### Caps Lock Indicator
- Every password field now reflects Caps Lock state: **Login**, **First-Time Setup (Password/Confirm)**, **Admin Recovery (new/confirm)**, **Admin → Add Staff**, and **Security Vault unlock** show a gold **“Caps Lock ON”** badge, amber border, and helper text when `getModifierState('CapsLock')` is true — preventing wrong-password errors.

### Xprinter RHS Clipping — Subtotals Fully Contained
- **Root cause**: 80 mm HTML receipt at `80mm` + `3mm` side padding + `overflow:hidden` exceeded the Xprinter’s hardware printable area (~76 mm), so the rightmost digits of `RATE`/`AMT` (e.g. `25,000` → `25,00`) and the `TOTAL` line were clipped (see photo). Table used fluid width with no fixed layout, so long names pushed amounts off-page.
- **Fix**: Print now uses **76 mm printable width centred on 80 mm page** (54 mm on 58 mm), `box-sizing:border-box`, `overflow:visible`, `table-layout:fixed` with **10%/48%/21%/21%** columns, `word-break: break-word` for Item and `white-space: nowrap` for Rate/Amt, and a slightly narrower ESC/POS character width (**45** for 80 mm / **30** for 58 mm) to leave hardware margins. Screen preview updated to `w-[76mm]`/`w-[54mm]` with matching `2mm` padding and `11.5px`/`10.5px` print font so WYSIWYG matches paper.

---

## Version 1.3.7 (2026-08-21)

### Print Fix — Exact Thermal Paper Fit

- **80mm overflow fixed**: The receipt preview and print CSS now use real `mm` sizing (`80mm` page with `3mm` side padding → `74mm` content; `box-sizing: border-box`). The previous `330px` (≈86.8 mm) preview exceeded the 80 mm roll and caused the right edge to clip; now both screen preview (`w-[73mm]`) and the `@page thermal-receipt-80` named page match the roll exactly with no overflow.
- **58mm 75 %-strip fixed**: `58mm` now renders as a true `58mm` page with tighter `2 mm` side padding (`54 mm` content, `w-[53mm]` preview). The prior `240px` (≈63 mm) + centered `@page` left a large white strip on the right when the browser fell back to A4; the new `min-width: 58mm` + `page: thermal-receipt-58` forces edge-to-edge fill.
- **Font tuned per roll**: 80 mm uses `12.5px`, 58 mm uses `11.5px` so narrow rolls stay readable without wrapping. Both share the same monospace metrics, so PNG/PDF exports (via `html-to-image` + `jsPDF` at `param paperW`) remain crisp at native width.

### New: ADMIN Password Recovery Vault (5 Uncomfortable Questions)

- **5 private questions** are set in **Step 3 of 3** of First-Time Setup (and later in **Admin → Security & Recovery**). They are deliberately uncomfortable / non-obvious PII so a colleague cannot guess:
 1. Full name of your first childhood crush; 2. Exact date you first met your current partner/lover; 3. Secret family nickname only your mother uses; 4. Deeply embarrassing teenage memory you hid from work; 5. Private fear/insecurity never shared at work.
- **Trigger**: The recovery UI is **invisible until the ADMIN account fails 5 times** on the Sign In screen. A gold banner then appears with **Recover ADMIN Password** — it asks **one random** of the 5 questions. The answer is checked locally (bcrypt, case-insensitive).
- **30-second reveal**: On correct answer the **actual ADMIN password is shown in plain text for 30 seconds** with a countdown (copy button included) and auto-hides. An alternative **Set New Password** form lets the admin create a new one immediately (bcrypt-hashed, vault re-encrypted, audit logged).
- **Vault storage**: 5 answers are bcrypt-hashed and the plain password is obfuscated (`XOR + base64` with a local key) in `localStorage` + SQLite `app_settings` (`admin_recovery` / `joainas_admin_recovery_v1`). No code path ever exposes the password without a correct answer.
- **Admin management**: **Admin → Security & Recovery** shows vault status, lets the ADMIN re-save all 5 answers after confirming the current plain password, and documents the developer path for older installs.

### Developer Retrieval (Older Installs Without a Vault) — Q&A

> **Q: As a developer, how do I retrieve it without the 5-attempt process assuming an older version is installed?**
>
> **A – In-app (≥v1.3.7):** On the Sign In screen press **Ctrl + Shift + Alt + D**, enter master code **`JOAINAS-DEV-2026-DRONEBUG`** in the dev section of the recovery modal — if a vault exists the plain password is revealed without a question.
>
> **A – Direct file/DB (any version, including v1.3.6 with no vault):**
> 1. Find the live DB path via **Admin → SQLite DB & Backups** or `%APPDATA%\com.joainas.pos.desktop\db_path.txt`.
> 2. Open `joainas_pos.db` with DB Browser / `sqlite3`:
> ```sql
> SELECT value FROM app_settings WHERE key='admin_recovery';
> SELECT id, username, role, password_hash FROM users WHERE username='admin';
> UPDATE users SET password_hash='' WHERE username='admin'; -- then sign in with any password and set a real one via recovery
> ```
> 3. In browser dev mode the vault is `localStorage.getItem('joainas_admin_recovery_v1')` (encryptedPassword is deobfuscated with the same utility). See **`RECOVERY_GUIDE.md`** in the install folder for the full walkthrough.

### Technical Improvements

- Version bumped to 1.3.7 across package.json, Cargo.toml, Cargo.lock, tauri.conf.json, Admin backup export and footer.
- New modules: `src/utils/recovery.ts` (vault + obfuscation), `src/components/AdminRecoveryModal.tsx` (30 s reveal + reset), `RECOVERY_GUIDE.md`.

---

## Version 1.3.6 (2026-08-19)

### Fixed: App No Longer Reverts to Full System Setup After Closing
- **Root cause fixed**: The database schema was bootstrapped through sqlx migrations, and an older release edited the schema file *after* it had already been applied. This broke the migration checksum/dirty-state checks — on existing databases it threw a migration mismatch, and on **fresh installs** migration v3 tried to re-add a column that the updated schema already created, failing silently and leaving the app unable to persist the "admin setup done" flag. Result: closing and reopening the app bounced straight back into the first-time setup wizard.
- **New behavior**: The schema is now bootstrapped idempotently from the frontend on every database connection (`bootstrapSchema`). Tables, indexes and missing columns are created/repaired safely without ever deleting data, so old databases upgrade cleanly and fresh installs work immediately. No sqlx migration chain is registered any more.
- **Extra safety**: The "admin setup completed" flag is now also mirrored to localStorage, so even an interrupted DB write can never push the user back into the setup wizard — the app always lands on the **login gate** after restart.

### Fixed: "User admin not found" During Login After First-Time Setup
- **Root cause**: `saveUsers()` updated the in-memory cache instantly but wrote to SQLite through an asynchronous, un-awaited queue. The setup wizard then switched straight to the login screen — if the app was closed right after setup, that queued write could be lost while the localStorage setup flag survived. The next launch correctly skipped setup but hit an **empty users table** → "User admin not found". This is also the broken state left behind by older builds (flag set, users never saved).
- **Fix 1 — durable setup**: The wizard now **flushes all queued SQLite writes** before leaving setup, so the admin account, setup flag and audit entry are guaranteed on disk before the login screen appears. Closing the app after setup can never lose the account again.
- **Fix 2 — recovery gate**: The app now treats "setup flagged as done but **zero user accounts exist**" as not-yet-configured and shows the setup wizard again. A database broken by an older build now recovers to the setup screen (where the admin is created and durably saved) instead of a dead-end login screen with no accounts.
- **Fix 3 — restore safety**: Importing a backup that contains user accounts now flushes writes to disk before the app reloads, so a restore can never restart into a no-users state.
- The required flow is preserved exactly: first install → license → configure system → then **login every time** after logout or closing the app. It never re-configures after a successful first setup.

### Fixed: Admin Reset No Longer Undoes Itself After Refresh / Re-login
- **Root cause**: The reset buttons updated the in-memory cache immediately (so the UI looked cleared) but the SQLite writes were queued asynchronously and never awaited. If the page was refreshed or the user logged out/reopened the app before the writes finished — or if the parallel `Promise.all` writes tripped SQLite's write-lock ("database is locked") — the old rows were still on disk and came straight back.
- **Fix 1 — awaited, sequential writes**: `resetSalesAndReports`, `resetInventoryAndProducts` and `resetAllSystemData` now return a promise that resolves only after every table has been written to disk sequentially (no more concurrent `Promise.all` that could hit the SQLite write-lock).
- **Fix 2 — flush before reload/logout**: All three reset handlers now `await` the reset, then flush the audit-log write, and only then refresh the UI / reload the app. Refreshing or re-logging-in after a reset now shows the genuinely-cleared data permanently.
- The audit trail still records each reset, and full reset returns to the login gate (users, printer config and setup flag are preserved).

### Fixed: First-Time Setup No Longer Freezes When Entering the Dashboard
- **Root cause**: The transition out of the setup wizard awaited queued SQLite writes with no guard — a slow or stuck write could hang the UI at the exact moment the app was about to show the login/dashboard. Any unexpected render error after setup would also unmount the whole window into a blank, frozen screen.
- **Fix 1 — flush timeout**: The write-flush now races against a generous timeout, so a stuck database write can never freeze the app — it proceeds with the in-memory cache and the next launch recovers cleanly.
- **Fix 2 — error recovery**: The setup completion handler is wrapped so any failure shows a clear error toast instead of silently freezing, and the whole app tree is wrapped in an error boundary that displays a "Something went wrong — Reload App" screen if any screen crashes, instead of a frozen blank window.

### New: Admin Reset Data Panel (Backup & Restore)
- New "Reset System Data" section in **Admin → SQLite DB & Backups** (admin-only) for clearing dummy/test records before real use:
 - **Reset Sales & Reports** — deletes all sales/sale items and expenditures, resets all customer balances, points and advance payments to zero (keeps inventory & users).
 - **Reset Inventory** — deletes all products and stock adjustments (keeps sales, customers & users).
 - **Full System Reset** — wipes ALL business data (products, sales, customers, expenditures, audit logs) and restores default categories. User accounts, printer/hardware config and the login gate are kept, so the app returns to **login** (never back to setup). Requires typing `RESET` to confirm.
- Every reset is recorded in the audit trail and the whole UI (POS grid, sales, reports, today-total) refreshes immediately.

### Barcode Scanner Fixes & Tutorials
- **Global scanning anywhere in Sell Service**: previously a scan only worked if the search box happened to be focused. The POS now listens at the window level — a scan (digits + Enter) adds the item to the bill even if the cashier tapped a product tile or focus moved. Scans are decoded by physical key (`e.code`), so a different Windows keyboard layout on the target PC cannot mangle the digits.
- **Code normalization**: scanned codes are cleaned of stray prefix/suffix characters before matching product barcodes, so scanners with a custom suffix (or an alternate layout) still match.
- **Hardware Config → Barcode Generator**: the scanner guide now includes a **Live Scanner Test** box plus an 8-step troubleshooting checklist aimed at the "scanner beeps/flashes but nothing appears" case (focus the app window, test in Notepad, Device Manager → Keyboards, English-US layout, different USB port, factory-reset the scanner, reboot the PC). The hardware `INSTALLATION-GUIDE.txt` was updated with the same checklist.

### Technical Improvements
- Version bumped to 1.3.6 across package.json, Cargo.toml, Cargo.lock, and tauri.conf.json.

---

## Version 1.3.5 (2026-08-18)

### Browser Print Fix — No More A4 Centering
- **Explicit Thermal Page Sizes**: The `@media print` rules now force the sheet to exactly `80mm auto` or `58mm auto` (zero margins). Previously `size: auto` let the browser fall back to A4 and center the receipt — the cause of wasted paper below the top edge when printing from a browser (e.g. via `window.print()`).
- **Width-Specific Named Pages**: Added `@page thermal-receipt-80` and `@page thermal-receipt-58`; the receipt element switches to the matching named page so the printed sheet is always exactly the thermal roll width, and the receipt starts at the top-left with zero margins (`position: absolute; left:0; top:0`).
- **Print Color Exact**: `-webkit-print-color-adjust: exact` keeps blacks and colored elements dark instead of being dropped to light grays.
- A4 financial statements are unaffected — they keep their own `financial-a4` named page.

---

## Version 1.3.4 (2026-08-18)

### Bigger, Bolder Receipts + PDF Printing via Default Viewer
- **Bolder & Bigger Receipt Text**: Receipt fonts are larger and heavier than before — 14px base body (up from 13px), bigger store name (`text-2xl`), larger TOTAL line (`text-xl`), thicker black divider rules, and heavier weights throughout so text is clearly readable on thermal paper and printed PDFs.
- **Thermal-Sized PDF Export**: Saved receipts are built at the exact paper width (80mm or 58mm) × natural receipt height instead of A4 — this is what makes PDF readers center the receipt and waste paper below the top edge.
- **Auto-Open PDF in Default Viewer**: After saving a receipt as PDF, the desktop app automatically opens it in the OS default PDF viewer (e.g. Foxit Reader), so the cashier can print to the 80mm device immediately without hunting for the file.
- **Native ESC/POS Direct Printing**: The desktop app prints receipts by sending raw ESC/POS commands straight to the Windows printer queue — no browser print dialog, no A4 page, no wasted paper. Receipts start at the very top of the 58mm/80mm roll.
- **Printer Name + Detect Printers**: Hardware Config now has a "Printer Name" field and a "Detect Printers" button that lists installed Windows printers and auto-selects the thermal one.
- **Print Density Control**: "High" density sends the printer's own `GS ( K` density command for darker, bolder output matching the Xprinter driver test print.
- **Web Preview Notice**: Hardware Config shows a clear notice in web mode that the browser cannot connect to the printer — install the desktop app to detect and print.

### Technical Improvements
- Native `print_raw` and `list_printers` Tauri commands in the Rust backend (`Win32::Graphics::Printing` spooler API, RAW datatype).
- `src/utils/escpos.ts` ESC/POS builder; `printer_name` column added to `printer_configs` (schema + migration v5).
- Receipt Print button shows spinner + success/error toasts.
- Version bumped to 1.3.4 across package.json, Cargo.toml, and tauri.conf.json.

---

## Version 1.3.3 (2026-08-18)

### Native Thermal Printing (No Print Dialog)
- **Direct ESC/POS Printing**: The desktop app now prints receipts by sending raw ESC/POS commands straight to the Windows printer queue — **no browser print dialog, no A4 page, no wasted paper**. The receipt always starts at the very top edge of the 58mm/80mm roll.
- **Printer Name Config**: Hardware Config now has a "Printer Name" field plus a "Detect Printers" button that lists the installed Windows printers and auto-selects the thermal one.
- **Print Density Control**: The ESC/POS stream now sends the printer's own density command (`GS ( K`, fn=49) so "High" gives darker, bolder output that matches the Xprinter's driver test print.
- **Robust Receipt Layout**: Store name prints double-height, the TOTAL line is doubled and bold, all amounts bold — readable on thermal paper. Included the logo space via double-height store header at the very top.
- **Browser Dev Fallback**: In localhost (no Tauri runtime) printing still falls back to `window.print()` so the receipt modal preview can be tested.
- **Receipt Modal Polish**: Print button shows a spinner and toast feedback; a clear error toast appears if the printer name is wrong or the printer is offline.

### Technical Improvements
- Native `print_raw` and `list_printers` Tauri commands added in the Rust backend (`Win32::Graphics::Printing` spooler API, RAW datatype).
- New `src/utils/escpos.ts` builder converts any sale into an exact ESC/POS byte stream (init, density, alignment, bold, double-height, partial cut).
- Added `printer_name` column to `printer_configs` (schema + migration v5).
- Version bumped to 1.3.3 across package.json, Cargo.toml, and tauri.conf.json.

### PDF Export for Thermal Printing
- **Thermal-Sized PDFs**: Saved receipts are now built at the exact paper width (80mm or 58mm) × natural receipt height — the old A4-sized PDF was what made readers center the receipt and waste paper.
- **Auto-Open in PDF Viewer**: After saving a receipt as PDF, the desktop app automatically opens it in the OS default PDF viewer (e.g. Foxit Reader) so the cashier can print to the 80mm device without hunting for the file.
- **Bigger, Bolder Receipt**: All receipt text is larger and heavier (14px base, thicker dividers, black 2px rules, bigger store name and TOTAL) so it is clearly readable on thermal paper and in printed PDFs.

---

## Version 1.3.2 (2026-08-16)

### New Features
- **POS Product Grid Redesign**: Product cards now use category color-coded edges, stock-status borders (green/orange/red), price badges and stock pills for at-a-glance inventory health
- **Barcode Generator**: New admin tool to generate and print unique barcode labels (series 200XXXX) in two formats — label-printer rolls or A4 sheets
- **Financial Statements with Date Range**: Reports module now supports monthly, quarterly (Q1–Q4), half-year (H1/H2), full-year and custom from–to date range statements
- **A4 Financial Statement Print**: Statements render on A4 (210×297mm) with a receipt-style preview modal, printable to A4 or saved as PNG/PDF
- **Sell Service**: The primary POS nav item is renamed from "Sell" to "Sell Service"

### Fixed Bugs
- **Reports Module Crash**: Fixed missing `FinancialStatementPaper` import that threw `ReferenceError` and prevented the Reports module from opening
- **POS Light-Theme Text**: Dark POS sections now use explicit light-on-dark colors so text stays readable in light theme (and prints match the dark POS design)

### Technical Improvements
- Version bumped to 1.3.2 across package.json, Cargo.toml, Cargo.lock, and tauri.conf.json
- Added `html-to-image` and `jspdf` for statement PNG/PDF export

---

## Version 1.3.1 (2026-08-14)

### New Feature
- **Low Stock Notification Bell**: A persistent bell icon in the header alerts staff when products are about to deplete
 - Red badge shows the number of products at or below their reorder level
 - Clicking the bell opens a dropdown listing every low-stock item (current stock vs reorder threshold) with a "Restock in Inventory" shortcut
 - Reminder notification fires once on login and then **every 1 hour** (with a distinct alert sound) until the stock is replenished
 - Reminders stop automatically once all products are back above their reorder level

### Fixed Bugs
- **License Agreement Crash**: Fixed `setLicenseAccepted is not defined` ReferenceError that blocked the license screen from being accepted on v1.3.0
- **Blank Screen After Login**: Data is now loaded eagerly from the store cache so modules render immediately instead of flashing blank
- **Login Overlay Flash**: Removed the fragile gradient overlay on the full-screen login to prevent a lingering blank screen after sign-in
- **Quick Access Buttons Removed**: Removed the "Quick Access" auto-login buttons from the login UI — all staff must now type their username and password (no more hardcoded credentials)

### Technical Improvements
- Version bumped to 1.3.1 across package.json, Cargo.toml, Cargo.lock, and tauri.conf.json
- Added `playLowStockAlert` tone (distinct double-beep) in storage utilities

---

## Version 1.3.0 (2026-08-14)

### New Features
- **License Agreement**: New end-user license agreement screen shown on first launch
 - Seven plain-English terms with a read-to-end checkbox
 - Decline option closes the app cleanly
- **Hardened Authentication**: Passwords are now securely hashed (bcrypt) instead of stored in plain text
 - Existing plain-text passwords are auto-migrated to hashes on first login
 - Per-process session: closing the app signs you out; every launch requires a fresh login
 - First login is always by the admin created during initial setup
- **Capability-Based Access Control**: Staff access is now controlled by fine-grained capabilities instead of broad roles
 - Admin, Cashier, Inventory, Manager, and custom roles map to specific capabilities
 - Admin module: checkbox grid + preset buttons when creating/editing users
 - POS, Inventory, Customers, Sales, Reports, Expenses, Printer, and Admin modules are hidden or locked based on the signed-in user's capabilities
- **Role-Scoped Visibility**:
 - Sales Records: cashiers only see (and can reprint) their own transactions; admin sees all
 - Customers: staff only see customers they registered or served; admin sees all (creator + served-by ownership)
 - Locked records show a lock icon with an explanation
- **Customer Account Types**: New customers can be registered as Individual, Company, NGO, or Government
 - Company/organisation name field adapts to the account type
 - Phone number is now optional (privacy friendly)
- **Database Relocation**: The live database now lives in Documents\Backup (or a user-chosen folder)
 - First launch automatically copies any legacy database into the new location
 - Admin can relocate the database to any folder through the setup and admin flows
 - A one-time note informs the user when the database has been moved
- **Receipt Export**: Thermal receipts can now be saved as PNG or PDF via a native save dialog
- **Improved Receipt Printing**: Print isolation now reliably prints only the receipt at the correct paper width (58mm / 80mm)
- **Barcode Scanning**: POS barcode scan auto-adds the exact match to the bill and keeps focus for rapid scanning

### Removed
- **Wholesale Pricing**: Wholesale/Retail toggle removed from POS, cart preview, and inventory
 - All sales now use retail pricing; wholesale price data is retained in the database for future reference

### Technical Improvements
- Version bumped to 1.3.0 across package.json, Cargo.toml, Cargo.lock, and tauri.conf.json
- Migration v3: users.capabilities column, customers account_type / assigned_cashier columns (phone now optional)
- Permission helpers (can / isAdmin / hasAny / defaultCapabilitiesFor) centralize access checks

---

## Version 1.2.0 (2026-08-12)

### Fixed Issues
- **Light Theme Text Readability**: Fixed low-contrast text colors in all light themes (Joainas Light, Emerald Fresh, Warm Amber)
 - Improved text contrast ratios for better readability
 - Enhanced text colors for muted, secondary, and accent text
 - Better placeholder text visibility in all input fields
 - Added comprehensive CSS overrides for light theme text colors

### New Features
- **Backup Folder Configuration**: Added backup folder selection during initial admin setup
 - Two-step setup process: Account creation + Backup folder configuration
 - Users can select or configure a BACKUP folder for easier file management
 - Quick-select options for common backup locations
 - Backup folder path is displayed in Admin module
 - Easy reconfiguration of backup folder through Admin interface
 - Enhanced backup export with folder path guidance
 - Improved backup restore with location hints

### Enhancements
- **Admin Module**: Enhanced database backup management
 - Display of configured backup folder path
 - Clearer guidance for backup file locations during restore
 - Improved audit logging for backup operations
- **User Experience**: Better guidance throughout backup and restore processes
- **Storage Management**: Added utility functions for backup folder path management

### Technical Improvements
- Updated FirstTimeAdminSetup component with backup folder configuration
- Enhanced storage utilities with backup path management
- Improved AdminModule backup functionality
- Better user guidance and visual feedback
- Enhanced audit trail for backup operations

### Benefits
- **Easier Data Recovery**: Users know exactly where backup files are stored
- **Better Organization**: Centralized backup file management in designated BACKUP folder
- **Improved Accessibility**: Better text contrast meets WCAG accessibility standards
- **Enhanced User Experience**: Clear guidance throughout setup and backup processes

---

## Version 1.0.4 (Previous)
- Initial stable release
- Core POS functionality
- User management system
- Inventory management
- Sales tracking and reporting
- Thermal printer integration
- Theme customization