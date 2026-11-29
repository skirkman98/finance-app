Finance bundle, version 1

A finance bundle is one JSON file that holds everything Personal Finance shows. Every importer (a personal export script, the in-app CSV importer) produces this shape, so the app has one data format and any number of sources.

Top level
- `format`: the string `"finance-bundle"`.
- `version`: the number `1`.
- `generated_at`: date the bundle was built, `YYYY-MM-DD`.
- `sample`: optional boolean. `true` marks made-up demo data, and the app labels it.
- `accounts`: list of accounts.
- `transactions`: list of transactions.
- `liabilities`: optional list of credit-card and loan details.

Account
- `id`: stable string, unique in the bundle.
- `name`: what the person calls it, for example `Everyday Checking`.
- `institution`: bank or broker name. May be empty.
- `kind`: one of `cash`, `investment`, `retirement`, `illiquid` (assets) or `credit`, `loan` (debts).
- `balance`: number in dollars. Always positive. For `credit` and `loan` it is the amount owed.
- `limit`: optional credit limit, for `credit`.
- `as_of`: optional `YYYY-MM-DD` of the balance.
- `manual`: optional boolean. `true` when the person typed the balance in.

Transaction
- `date`: `YYYY-MM-DD`.
- `account`: the account `id`.
- `merchant`: text as the bank shows it.
- `amount`: number in dollars. Positive is money out (spending). Negative is money in (refund, payment, deposit).
- `category`: string. The category `Transfers & Payments` is left out of spending totals. Every other string is shown as is.

Liability
- `account`: the account `id`.
- `apr`: optional purchase APR as a percent, for example `19.74`.
- `min_payment`: optional number.
- `next_due`: optional `YYYY-MM-DD`.
- `statement_balance`: optional number.
- `is_overdue`: optional boolean.

Rules
- Money amounts are plain numbers with at most two decimals.
- Dates are calendar dates with no time zone.
- Unknown extra fields are ignored, so newer exporters keep working with older apps.
- Real bundles hold personal data. Never commit one to a repo that has a remote.
