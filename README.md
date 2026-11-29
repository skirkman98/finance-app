Personal Finance

A private finance app. It shows net worth, spending by month and category, card APR and due dates, and recurring charges. It reads files you give it, keeps the data in your own browser (localStorage), and has no server, no secrets and no outside scripts. Nothing is sent anywhere.

Contains no personal data. Safe to share or put on a remote. Real bundles are gitignored.

Layout
- `index.html`: the whole app, one file. The money logic sits in a marked `CORE` block so it can be tested on its own.
- `app/main.applescript`, `tools/build-app.sh`: the Mac launcher. On each launch it fetches the latest `index.html` from GitHub Pages (5 second limit), keeps a cached copy, and opens it in a Chrome app window. Offline, it opens the cached copy.
- `app/icon.png`, `app/icon.icns`, `tools/make-icon.swift`: the piggy-bank icon and the script that builds the .icns (`swift tools/make-icon.swift app/icon.png app/icon.icns`).
- `docs/bundle-schema.md`: the finance bundle format. One format, many importers.
- `docs/share.md`: how to give someone else their own copy.
- `tools/make_sample.py`: builds the made-up sample bundle and three fake bank CSVs.
- `tests/run_core.js`: logic tests. From the repo root: `osascript -l JavaScript tests/run_core.js [real-bundle.json]`. No Node needed.
- `sample/`, `tests/fixtures/`: made-up data only.

Live page: https://skirkman98.github.io/finance-app/

Release an update
1. Edit `index.html` and bump `BUILD` (date plus a counter) at the top of the CORE block.
2. Run the tests.
3. Commit and push to `main`. GitHub Pages serves it within a minute or two.
4. The next time anyone opens the app they get the new page, and a small "Updated" note shows once.

Rebuild the Mac app (only when `main.applescript` or the icon changes): `tools/build-app.sh app/icon.icns`, then copy `dist/Personal Finance.app` to `/Applications` or AirDrop it. First open on another Mac: right-click, Open.

Use it with your own data (Sam)
1. In `~/Code/personal-finance`, run `python3 export_bundle.py` (also runs at the end of `refresh_all.py`). It writes `exports/finance-bundle.json`, which is gitignored.
2. Open Personal Finance, choose Open bundle, pick that file. The app keeps it in this browser.
3. Save bundle downloads a copy. Do this now and then: clearing Chrome's site data erases what the app stored.

How data gets in
- Bundle: `Open bundle`, or drag the file onto the start screen.
- Bank CSV: `Import bank CSV`. The app guesses the date, description and amount columns (including separate debit and credit columns and either sign convention), shows a preview, and skips rows it already has.
- By hand: balances and extra accounts in the Data tab.

Storage note: Chrome gives every `file://` page the same storage area. The app's keys (`household-ledger.*`) don't collide with Retirement Cash Flow's (`rcf.v1`).

History: this started as a Claude artifact. That version is retired and no longer updated.

Decisions so far
- Data enters by file picker. The app asks for no permissions and loads no outside scripts, so nothing can reach files or tokens on the computer.
- No Plaid keys or tokens live in the app. Someone else's bank data never goes through another person's Plaid account.

Ideas for later
- Net worth over time (needs balance history in the bundle).
- A separate Plaid-backed version for family members, with its own Plaid account and a small hosted backend. This is a different project.
