# Finserv — Loan Origination System

A web dashboard for an NBFC that gives short-term personal loans through an Android app
and handles around 5,000 applications a day.

It is frontend only. There is no backend — all the data is synthetic and generated in the
browser from a fixed seed, so every person who opens it sees the same numbers. Decisions you
take are saved in memory and show up across every screen until you refresh the page.

## Setup

You need **Node.js 18 or newer**.

```bash
# 1. install dependencies
npm install

# 2. start the app
npm run dev
```

Then open **http://localhost:3100**

That's it.

### Other commands

```bash
npm run build    # production build
npm start        # run the production build
```

## How to use it

The sidebar has a **role switch** with three options. Each one changes the menu and the
numbers you see:

| Role | What they do |
| --- | --- |
| **Credit** | Decide whether to approve or reject a loan |
| **Ops** | Fix applications that got stuck |
| **Mgmt** | Watch the overall business numbers |

### The screens

- **Dashboard** — key numbers, the application funnel, and daily trends
- **Rapid Review** — decide loans one by one using the keyboard (`A` approve, `R` reject,
  `F` refer, `S` skip, `Enter` to accept the system's recommendation)
- **Credit Queue** — the full list of loans waiting for a decision, with bulk actions
- **All Applications** — search and filter every application
- **Exceptions** — applications stuck because something failed, grouped by problem type
- **Disbursal** — loans ready for payout, released in batches
- **Portfolio & Risk** — how the loan book looks, sliced by city, product, channel and more
- **Policy Simulator** — move the lending rules and see how many loans you gain or lose
- **Audit Trail** — every action taken, and who took it

Click any row to open the full application file, with credit bureau data, bank statement
analysis, KYC checks, the policy rules and the decision panel.

Use **Reset Demo Data** at the bottom of the sidebar to start over.

## Built with

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Recharts · React Context for state

## Notes

- Data lives in memory and resets when you reload the page
- There is no login — the role switch is for the demo only
- The table pages through the data in the browser, so it holds a representative sample
  rather than the full production volume
