Giving someone their own copy

The app has no server. Each person's data stays in their own browser on their own Mac, and nothing they load is sent to anyone else.

1. Send them `Personal Finance.app` (build it with `tools/build-app.sh app/icon.icns`, then AirDrop it). They need Google Chrome.
2. First open: right-click the app, choose Open, confirm. After that it opens normally and updates itself from the live page whenever there is internet.
3. In the Data tab they choose Import bank CSV.
   - Each bank has a Download or Export transactions option, usually under Statements or Activity. CSV is the format to pick.
   - One file per account. The app asks which account each file belongs to.
   - Importing the same account again later is fine; repeated rows are skipped.
4. A CSV has transactions but not balances, so they add balances in the Data tab (cash, investments, retirement, and the amount owed on cards).
5. Save bundle downloads a backup file. Clearing Chrome's site data erases what the app stored, so keep a backup.

Not included: linking bank accounts through Plaid. That needs its own Plaid account and a hosted backend. See "Ideas for later" in the README.
