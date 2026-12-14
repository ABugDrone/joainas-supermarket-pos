# DIRMS Storebox v2.3.0 — Installation and Upgrade Guide

DIRMS Storebox is a Windows desktop POS and inventory application with optional Cloud Sync. v2.3.0 keeps the complete v2.1.4 feature line, including multiple businesses, Day Book, Sales Journal, F-key navigation and offline business packs. The standard ADMIN/staff setup and sign-in are enabled, and every module and colour theme is available. It keeps the unchanged app identifier and database file, so an in-place upgrade preserves existing stocks, sales, customers, users and audit history.

## Requirements

- Windows 10 or Windows 11, 64-bit (Windows 7 is not supported by this build).
- Microsoft Edge WebView2 Runtime. The installer normally includes or installs it; the offline installer is also in `hardware-drivers/`.
- An 80 mm or 58 mm ESC/POS thermal printer for printed receipts (optional for screen-only use).
- At least 500 MB free disk space. Business data is stored outside Program Files, so uninstalling/reinstalling the application does not delete sales, stock, customers or users.

## Fresh installation

1. Run **`DIRMS Storebox_2.3.0_x64-setup.exe`**.
2. Accept the Windows prompt and choose **Install**. The installer is per-machine by default.
3. Launch **DIRMS Storebox** from the Start menu or desktop shortcut.
4. On a new install or after upgrading, read the one-time **Software and Cloud Agreement** and tick the box to continue. Then complete the ADMIN setup wizard or sign in. There is **no license key or activation screen**.
5. Receipt defaults use **DIRMS Storebox** as the business name. Address, phone, tagline, logo and thermal printer settings are left for you to fill in and remain editable in **Hardware Config → Receipt Printer**. Backups and store currency are in **Admin → Data & Backups**.
6. On the **Dashboard (F1)**, add your business or open the one created from your existing records. You can give each business its own default theme from its dashboard card; leave it on **Use current default** if you want it to follow the theme already selected. Add products in **Inventory (F3)** and start selling at **Sales (F2)** — tap anywhere on a product row to add it to the bill, or use the **+ Add** button. Carton/pack items require **Max / piece**; every carton is converted to pieces and valued at that maximum. For festive sales, type a percentage and optional coupon/season code on any product line and/or in **Total Sales % Discount / Coupon** beside the cash discount; the deducted amount is shown before checkout and on the receipt.
7. Open **Reports (F8)** to switch between **Financial Record** and **Sales Journal**. The Sales Journal opens the books on first v2.1.4 launch using the current stock value; from then on every restock and sale appears immediately. Use the quick date buttons (Today, Yesterday, Last 7 Days, This Month) or the Daily, Weekly, Monthly and Interval picker, then **Print / PDF / PNG / CSV** as needed.
8. To move stock between businesses, open **Transfer Inventory (F4)**. Choose a destination business, a product (or the entire inventory), and transfer pieces, a full product stock, or a quantity. The **Transfer History** subpage lists every move.
9. **Analytics (F11)** and **Admin (F12)** each have their own sidebar icon — there is no three-dot overflow menu. In **Admin → Staff Users**, create staff accounts and tick the businesses each account may open. Tick only the pages that account should use; Inventory, Transfer Inventory, Themes & Display and Admin stay locked unless granted. Locked pages show a padlock and the message **“Only Admin can access this feature.”** Staff dashboards show sales and low-stock counts but not stock valuation.
10. In **Admin → Data & Backups**, use **Reset Records** to clear selected record types for one business or all businesses, or to perform a full factory reset. Both paths require typing **RESET**.
11. **Day Book (F10)** is the notebook for each shop. Tap **Add Entry**, choose a sale or expense, fill in the details and save. The date and time are written once and stay fixed; only an Admin can approve a draft into a real sale or expense.
12. To sync an offline shop with head office, use **Admin → Data & Backups → Export Pack** on that shop's machine. Choose **Daily (today), Weekly (last 7 days), Monthly (this month), Quarterly (this quarter), Yearly (this year)** or **All records**; the file is named after the business, the chosen period and the exact date/time. Send it by WhatsApp or email. On the head-office machine, open the matching business and choose **Import Pack**. Imported receipts become real sales, stock is reduced by the exact pieces sold, expenses and notebook lines are added, and Sales Journal, Financial Records, Dashboard and Analytics refresh immediately with a visible confirmation banner. Re-importing the same pack adds nothing.
13. To connect a phone, open **Admin → Cloud Sync**, read and accept the yearly cloud agreement, turn Cloud Sync on, choose the Android app or web app shortcut, then scan the QR code to save the app on the phone. If the camera cannot read the code, use the open or copy link option. After the first verified sync, the code and link controls disappear. Use **Got any issues? Get help** if a phone is lost and needs replacing. The app keeps working offline; every page with syncable records also has an **Update now** button at the top right, and the app updates automatically every 30 seconds while online.

## Upgrading from v1.x or v2.0.x

Run the new installer directly over the existing installation. **Do not uninstall first** and do not change the installation folder — the data directory is keyed to the unchanged Tauri identifier `com.dronebug.dirms.desktop`.

On first launch after the upgrade:

- Existing users, products, categories, customers, sales, receipts, expenditures, audit logs and printer settings are preserved.
- Existing ADMIN/staff accounts are preserved and the app lands on the normal **Sign In** screen; a genuinely fresh install shows the one-time setup wizard.
- A one-time safe migration groups legacy categories under **Products** and converts a legacy single price into a **maximum price**. Explicit price ranges (`min < max`, or a tier floor below its ceiling) are kept.
- Services and edibles that were explicitly recorded as such keep their kind. Items with no explicit kind are treated as Products.
- No live stock quantity is rewritten by the migration.

If the app finds an older JSON backup while the live database has no sales, it recovers data from the **first** backup that yields records. It does not merge every backup file, so stock counts cannot be multiplied or reduced by repeated recovery passes.

## Restoring a legacy backup

1. Open **Admin → Data & Backups** and use **Restore backup file**.
2. Select the old `*backup*.json` file.
3. The file is validated (including numeric stock quantities), normalized and merged. Existing products are matched by **ID and barcode**; live stock is never overwritten.
4. Legacy items become Products, legacy categories become Product categories, and old single prices become maximums. Categories named `Services` or `Edibles` are renamed with a `(Legacy)` suffix so they cannot be mistaken for uncounted kinds.
5. Check **Inventory** after restoring and correct any stock counts you know changed while the old backup was in use.

## Selling a depleted product

When a scanned or selected product has no stock:

- Users with **Inventory** or **Admin** access see a popup with **Add Stock** and **Sell Anyway**.
- **Add Stock** records the delivery and then adds the requested quantity to the bill. If the count was negative, it resets to the quantity received (`-3 + 5 = 5`).
- **Sell Anyway** puts the item on the bill and lets stock go negative. Inventory shows a red **OWED** badge until it is restocked.
- Other roles see a message to ask an inventory manager.

## Receipts and statements

- Choose 58 mm or 80 mm paper in **Admin → Hardware**, select the Windows printer name, and use **Print Test**.
- Receipts and financial statements show the shop's business identity from Hardware Config, plus the small DroneBug Technologies developer credit.
- The app prints raw ESC/POS to the Windows queue; browser print fallback is used only in the web development preview.

## Full build — everything unlocked

No feature is locked in this edition. POS, Inventory, Sales, Customers, Expenses, Hardware Config, backups, receipt customization, **Financial Records (Reports)**, **Analytics**, **Staff Users**, **Categories**, **Audit Trail**, **Security & Recovery** and all seven colour themes are available. The ADMIN recovery flow is enabled, and no upgrade message, PRO price or license activation is shown.

## Troubleshooting

- **Installer blocked by SmartScreen** — choose *More info → Run anyway* after verifying the file came from DroneBug Technologies.
- **Blank window** — install/repair the WebView2 Runtime from `hardware-drivers/MicrosoftEdgeWebView2RuntimeInstallerX64.exe`, then relaunch.
- **Printer prints garbage or cuts early** — confirm the correct Windows printer and 58 mm/80 mm width; use a certified XP-80C/XP-58 driver from `hardware-drivers/`.
- **Data looks empty after an update** — do not reinstall or reset. Exit the app, relaunch once (startup sibling-database merge runs), then use **Restore backup file** with the most recent JSON backup. Check `pos-debug.log` in the database folder for the recovery steps.
- **Clock warning / FLASHALERT** — normal shutdowns and long closings are no longer treated as tampering; forward time simply advances the trusted anchor. A real **backward** clock move raises a persistent FLASHALERT. Non-admin staff can still sign in and sell, and their sales are tagged for review. An ADMIN login (or **Verify with ADMIN password** on the FLASHALERT) clears the alert and re-anchors the clock. Correcting the Windows date/time first is good practice, but it does not silently clear the alert: the FLASHALERT stays until an ADMIN verifies, so the evidence cannot be erased by simply fixing the clock.
- **Uninstall** — Windows *Apps & features → DIRMS Storebox → Uninstall*. This removes the application only; the business database remains in the app-data folder for a later reinstall.

## Distribution contents

`DIRMS Storebox_2.3.0_x64-setup.exe` plus the optional `hardware-drivers/` folder (printer drivers, WebView2 runtime, USB-serial drivers). **No license key file is required or distributed with v2.3.0.**
