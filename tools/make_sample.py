#!/usr/bin/env python3
"""
Build a made-up finance bundle (sample/sample-bundle.json) and three fake bank CSVs in the
formats the in-app importer must handle (tests/fixtures/). Everything here is invented:
no real merchants' accounts, people or balances. Seeded, so output is stable.

Usage: python3 tools/make_sample.py
"""
import csv
import json
import os
import random
from datetime import date, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rnd = random.Random(2026)

TODAY = date(2026, 11, 27)
START = date(2025, 10, 1)

ACCOUNTS = [
    {"id": "everyday-checking", "name": "Everyday Checking", "institution": "Harbor Bank", "kind": "cash", "balance": 5240.18},
    {"id": "reserve-savings", "name": "Reserve Savings", "institution": "Harbor Bank", "kind": "cash", "balance": 18400.00},
    {"id": "brokerage", "name": "Brokerage", "institution": "Northgate Invest", "kind": "investment", "balance": 42650.77},
    {"id": "retirement-401k", "name": "401(k)", "institution": "Northgate Invest", "kind": "retirement", "balance": 96210.40},
    {"id": "everyday-card", "name": "Everyday Card", "institution": "Harbor Bank", "kind": "credit", "balance": 812.44, "limit": 9000},
    {"id": "travel-card", "name": "Travel Card", "institution": "Summit Credit", "kind": "credit", "balance": 1530.09, "limit": 12000},
]

# (merchant, category, low, high, weight per month)
SPEND = [
    ("Corner Cafe", "Dining & Entertainment", 4, 14, 9),
    ("Greenway Market", "Groceries", 22, 118, 8),
    ("Fork & Table Restaurant", "Dining & Entertainment", 28, 96, 4),
    ("Metro Transit", "Transit", 2.9, 33, 7),
    ("Lakeview Pharmacy", "Health & Personal Care", 8, 54, 1.5),
    ("Maple Hardware", "Shopping & Merchandise", 12, 140, 1.5),
    ("Skyline Air", "Travel", 180, 560, 0.5),
    ("Quick Gas", "Transit", 28, 61, 1.5),
]
FIXED = [  # monthly, day, merchant, category, amount
    (1, "Oakridge Property Mgmt", "Housing & Utilities", 1850.00, "everyday-checking"),
    (5, "Streamly Video", "Subscriptions & Memberships", 15.49, "everyday-card"),
    (7, "TuneBox Music", "Subscriptions & Memberships", 10.99, "everyday-card"),
    (12, "City Power & Light", "Housing & Utilities", None, "everyday-checking"),
    (15, "FitHouse Gym", "Subscriptions & Memberships", 39.00, "travel-card"),
    (20, "Brightline Internet", "Housing & Utilities", 64.99, "everyday-checking"),
]


def months():
    d = date(START.year, START.month, 1)
    while d <= TODAY:
        yield d
        d = date(d.year + (d.month == 12), d.month % 12 + 1, 1)


def build():
    txns = []
    for m0 in months():
        for day, merch, cat, amt, acct in FIXED:
            d = date(m0.year, m0.month, day)
            if d > TODAY:
                continue
            a = amt if amt is not None else round(rnd.uniform(48, 112), 2)
            txns.append({"date": d.isoformat(), "account": acct, "merchant": merch, "amount": a, "category": cat})
        for merch, cat, lo, hi, w in SPEND:
            n = max(0, round(rnd.gauss(w, w ** 0.5 * 0.7)))
            for _ in range(n):
                d = m0 + timedelta(days=rnd.randrange(0, 28))
                if d > TODAY:
                    continue
                acct = rnd.choice(["everyday-card", "everyday-card", "travel-card", "everyday-checking"])
                txns.append({"date": d.isoformat(), "account": acct, "merchant": merch,
                             "amount": round(rnd.uniform(lo, hi), 2), "category": cat})
        # card payments (excluded from spending) and a paycheck deposit
        for day in (3, 18):
            d = date(m0.year, m0.month, day)
            if d <= TODAY:
                txns.append({"date": d.isoformat(), "account": "everyday-checking", "merchant": "Payroll Deposit",
                             "amount": -3150.00, "category": "Other"})
        d = date(m0.year, m0.month, 25)
        if d <= TODAY:
            txns.append({"date": d.isoformat(), "account": "everyday-card", "merchant": "Online Payment Thank You",
                         "amount": -round(rnd.uniform(600, 1400), 2), "category": "Transfers & Payments"})
    txns.sort(key=lambda t: (t["date"], t["account"]))
    return txns


def main():
    txns = build()
    liabilities = [
        {"account": "everyday-card", "apr": 22.24, "min_payment": 35.0, "next_due": "2026-12-14",
         "statement_balance": 812.44, "is_overdue": False},
        {"account": "travel-card", "apr": 19.99, "min_payment": 41.0, "next_due": "2026-12-02",
         "statement_balance": 1530.09, "is_overdue": False},
    ]
    accounts = [dict(a, as_of=TODAY.isoformat()) for a in ACCOUNTS]
    bundle = {"format": "finance-bundle", "version": 1, "generated_at": TODAY.isoformat(), "sample": True,
              "accounts": accounts, "transactions": txns, "liabilities": liabilities}
    os.makedirs(os.path.join(ROOT, "sample"), exist_ok=True)
    with open(os.path.join(ROOT, "sample", "sample-bundle.json"), "w") as f:
        json.dump(bundle, f, separators=(",", ":"))
    print(f"sample bundle: {len(accounts)} accounts, {len(txns)} transactions")

    fx = os.path.join(ROOT, "tests", "fixtures")
    os.makedirs(fx, exist_ok=True)
    rows = [t for t in txns if t["account"] == "everyday-card"][:40]

    # Format A: negative = spending, Type/Category columns, MM/DD/YYYY
    with open(os.path.join(fx, "format-a.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Transaction Date", "Post Date", "Description", "Category", "Type", "Amount"])
        for t in rows:
            y, m, d = t["date"].split("-")
            w.writerow([f"{m}/{d}/{y}", f"{m}/{d}/{y}", t["merchant"].upper(), "Shopping", "Sale", f"{-t['amount']:.2f}"])
    # Format B: separate Debit / Credit columns, ISO dates
    with open(os.path.join(fx, "format-b.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Transaction Date", "Posted Date", "Card No.", "Description", "Category", "Debit", "Credit"])
        for t in rows:
            w.writerow([t["date"], t["date"], "1234", t["merchant"], "Merchandise",
                        f"{t['amount']:.2f}" if t["amount"] > 0 else "", f"{-t['amount']:.2f}" if t["amount"] < 0 else ""])
    # Format C: positive = spending, quoted description with comma, 2-digit year, $ signs
    with open(os.path.join(fx, "format-c.csv"), "w", newline="") as f:
        w = csv.writer(f, quoting=csv.QUOTE_ALL)
        w.writerow(["Trans. Date", "Post Date", "Description", "Amount", "Category"])
        for t in rows:
            y, m, d = t["date"].split("-")
            w.writerow([f"{int(m)}/{int(d)}/{y[2:]}", f"{int(m)}/{int(d)}/{y[2:]}", f"{t['merchant']}, Inc", f"${t['amount']:,.2f}", "Services"])
    print("fixtures: format-a.csv, format-b.csv, format-c.csv")


if __name__ == "__main__":
    main()
