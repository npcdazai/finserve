# Finserv — Loan Origination System (LOS) dashboard

A working, frontend-only LOS console for an NBFC writing short-term personal loans
through an Android app at ~5,000 applications/day. Built for the Full Stack Developer
assignment. No backend is required: the whole pipeline is driven by a deterministic
synthetic dataset held in browser state, and every decision you take mutates that state
and is reflected everywhere else in the app.

## Run it

```bash
npm install
npm run dev     # http://localhost:3100
```

Production build: `npm run build && npm start`.

## Stack and why

| Choice | Reason |
| --- | --- |
| Next.js 15 (App Router) + TypeScript | Same stack as the reference `qicky-project` LOS, so this drops into the existing codebase. |
| Tailwind CSS v4 | Matches the reference project's `@theme` token setup. |
| React Context store (`src/lib/store.tsx`) | A single mutable in-memory source of truth stands in for the API. Swapping it for TanStack Query + axios is a one-file change. |
| Recharts | Already a dependency in the reference project. |
| Seeded PRNG for data | A fixed seed means every reviewer sees identical numbers and server/client renders agree. |
| Turbopack for build | The webpack production build hits a vendor-chunk bug on Node 26; `--turbopack` builds and serves cleanly. |

## Visual language

The UI deliberately reuses the **Quick Money admin portal** design system from
`qicky-project/frontend/.../app/(auth)/admin`, so this console sits beside the existing
screens without looking bolted on:

- Fixed charcoal `#333333` sidebar with the orange `#FF6B1A` accent, rounded-2xl nav items
  with icon tiles, a white active bar, rotating chevron and `scale-105` hover — lifted from
  the admin `Sidebar`, with the role switcher and queue counts added.
- `bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-[#FF6B1A]/20` panels with
  an orange icon tile in the section header, matching the admin dashboard's Lender
  Performance card.
- Dark `MetricCard` KPI tiles that flip to solid orange on hover, exactly as in the admin
  Platform Overview.
- Page headers at `text-4xl font-bold` over blurred orange glow circles.
- Tables with `bg-gray-50` heads and `px-6 py-3 text-xs font-medium text-gray-500 uppercase
  tracking-wider` cells, as in admin User Management.
- The same motion vocabulary: staggered `animate-fade-in-up` nav and cards, `animate-scale-in`
  for overlays, 300–500ms transitions.

## The three stakeholders

The sidebar has a **role switcher** (Credit / Operations / Management). It is not cosmetic:
it changes the navigation, the KPI strip on the overview, and whether the decision panel on
an application is writable. That is the core design argument — one system, three jobs.

**Credit** needs to decide fast and defensibly. At 5,000 applications a day the binding
constraint is clicks per decision, so there is a **Rapid Review cockpit**: one application
fills the screen with only the evidence that changes the answer, the engine states its own
recommendation and why, and `A` / `R` / `F` / `S` (or `Enter` to accept the recommendation)
decides and auto-advances. A live throughput counter shows decisions per minute. Beyond
that, They get a work queue sorted by SLA
urgency, bulk approve/reject/refer, and an application file where the bureau report,
bank-statement analysis, KYC checks and the policy rule engine sit on one screen next to
the decision box. Overriding a hard policy rule is allowed, warned about, and recorded
against their name.

**Operations** does not make credit calls — they unblock things. They get an exception
console grouped by failure type (penny drop failed, e-NACH failed, DigiLocker timeout,
e-Sign abandoned, lender API rejected), each with a one-click playbook, plus the disbursal
payout queue with batch release.

Both credit and management get the **Policy Simulator**: drag the bureau cut-off, FOIR
ceiling, income floor, enquiry and DPD limits, or change which bands auto-approve, and the
rule set is replayed over the entire sample instantly. It reports the trade-off that policy
arguments usually lack evidence for — how many applications the change accepts or turns
away against how much expected loss it adds or removes — and writes the conclusion out in a
sentence. This is possible because the dataset carries the raw decision inputs, not just the
outcomes, so a threshold change can be recomputed honestly rather than guessed at.

**Management** needs the shape of the book, not individual files. They get the funnel with
stage-to-stage drop-off, 30-day origination trend, TAT, straight-through rate, risk-band
performance (approval rate, PD, APR, exposure per band) and a "cut the book" table that
re-slices approval rate and exposure by city, employment type, product, channel or lender.

## The lifecycle modelled

`Lead → KYC & identity → Bureau pull → Bank analysis → Credit review → Sanction & e-sign →
Disbursal → Disbursed`, with `Rejected` and `Withdrawn` as terminal states. Each application
carries the full stage rail, a timeline of every system and human event, and an SLA clock
whose target depends on priority (4h high / 8h medium / 24h low).

## Decisions worth explaining at review

- **Exceptions are a first-class screen, not a filter.** At 5,000/day even a 3% vendor
  failure rate is 150 stranded customers a day. Grouping by failure type turns 150 individual
  investigations into eight playbook runs.
- **The risk score is shown with its inputs, not as a black box.** The scorecard ring, the
  policy rule table with observed-vs-threshold, and the bureau/bank tabs let an underwriter
  disagree with the engine on evidence.
- **Changing the offer recomputes FOIR live.** Haircutting the amount in the decision panel
  immediately shows the instalment and the resulting FOIR, so the analyst sees whether their
  counter-offer is still within policy before they commit.
- **Everything is auditable.** Each mutation appends to the application's timeline with the
  acting user, and the audit screen surfaces policy overrides separately — the first thing
  an inspection asks for.
- **Terminal applications are credited with the deepest stage they reached** when the funnel
  is computed, otherwise rejections would vanish from the funnel and overstate drop-off at
  the top.

## Data, and how 5,000/day is handled honestly

150,000 applications a month cannot be filtered in a browser, so the client holds a
**2,400-record representative sample** over 30 days. Every sampled record stands for
~62 real applications (`SAMPLE_SCALE`), and because every figure scales by the same factor,
the funnel, the KPIs and the trend stay consistent with one another. The management
overview has a toggle — **Production scale / Sample counts** — so you can see both, and the
credit and operations screens deliberately never scale: a work queue must show the actual
records on the desk.

The generator is seeded, so every reviewer sees identical numbers. Distributions are tuned
to behave like the real product rather than to look tidy:

- Ticket size is derived from income and tenure targeting an 18–72% FOIR spread, so most
  applicants sit inside the 50% policy ceiling with a realistic tail outside it. (Drawing
  the amount at random produced a 5% eligibility rate — visibly wrong, and it would have
  made the policy simulator meaningless.)
- Bureau enquiries skew low, ~14% of files are thin, and the internal score is a weighted
  function of the same inputs the underwriter sees on screen.
- A declined application's stated reason matches the rule it actually failed.
- The result is ~23% of applications passing the full policy stack, which is the right
  order of magnitude for this product.

"Reset demo data" in the sidebar restores the seed.

## Structure

```
src/
  app/
    page.tsx                  role-aware overview
    review/                   rapid decisioning cockpit (keyboard-driven)
    queue/                    credit work queue (bulk actions)
    applications/             full list + [id] 360° file with decision panel
    exceptions/               ops console with playbooks
    disbursal/                payout queue and batch release
    portfolio/                management risk & book analytics
    policy/                   policy simulator with live impact modelling
    audit/                    event log and policy overrides
  components/  AppShell, ApplicationTable, charts, ui primitives
  data/        generate.ts — seeded synthetic dataset
  lib/         types, store, analytics, formatting
```

## Known limits

Frontend only — state lives in memory and resets on reload. No auth, no RBAC enforcement
beyond the role switcher, no server-side pagination (the table paginates client-side over a
1,800-row sample; at real volume this moves behind a query API).
#   f i n s e r v e  
 