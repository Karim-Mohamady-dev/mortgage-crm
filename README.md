# Mortgage CRM — Keystone Home Loans

An original mortgage broker CRM headlined by **$380,000 in active loans**,
written from scratch in React 19 + TypeScript + Vite + Tailwind CSS v4.
All code, copy, and demo content in this project is original.

## Honest note on the source

This project was inspired by a Code & Chill Facebook reel whose partial title
was "Mortgage CRM Dashboard ($380,000)". Only the partial title was visible —
Facebook's login wall blocked watching the video itself — so this is **not a
frame-by-frame copy**. It is a faithful interpretation of that type of
dashboard (a mortgage CRM headlined by $380,000) rebuilt in a clean modern
house style, with the headline figure reproduced exactly as the title stated.

## What it does

- **$380,000 in active loans** — live-computed from the 8 seeded applications
  in `src/data/mortgage.ts`. "Active" means every application except Declined
  and Withdrawn, and the figure is verified by script. Nothing headline is
  hard-coded.
- **Pipeline board** — stages Application / Underwriting / Approved / Funded,
  plus Declined and Withdrawn as terminal columns. Each application card has
  working **Move forward / Move back** buttons that change its stage and
  update the pipeline counts and the active-loan total live. A Decline button
  moves an application to Declined; terminal cards can be reopened.
- **Applicant cards** — name, loan amount, interest rate, credit score,
  property address/type, stage badge, assigned broker, and a documents
  completion bar. Clicking a card opens a detail panel.
- **Detail panel** — full application details plus a **documents checklist**
  (photo ID, proof of income, bank statements, property appraisal, credit
  report) with checkboxes that persist; the per-application completion %
  shows on the card.
- **Mortgage calculator** — loan amount, annual rate and term compute the
  monthly payment live with the standard amortisation formula
  M = P·r(1+r)^n / ((1+r)^n − 1), plus total interest and total paid. A
  "Use selected application" button prefills it from the selected card.
- **Add-application form** — name, loan amount, rate, credit score, property
  address/type and broker, with validation (name and address required, amount
  > 0, rate 0–20%, credit score 300–850) and inline errors. A valid submit
  adds a real application in the Application stage and updates all totals.
- **Stats row** — active loan value, applications count, approval rate,
  average credit score and funded this month, all recomputed live.
- **Filters** — by stage (with live counts) and search by applicant name.
- **Bilingual EN / عربي** — full language toggle (saved in `localStorage`
  under `mortgage-crm-lang`); switches the whole UI to Arabic with RTL
  layout. Currency is $ throughout, in both languages.
- Stage moves, added applications and checklist ticks persist in
  `localStorage` (`mortgage-crm-apps`); a "Reset demo data" button restores
  the original demo state.

## The $380,000 breakdown (seeded demo data)

Active applications (everything except Declined and Withdrawn):

| Applicant | Stage | Loan amount |
| --- | --- | --- |
| Sarah Mitchell | Application | $70,000 |
| James Carter | Underwriting | $65,000 |
| Aisha Rahman | Approved | $55,000 |
| Tom Becker | Funded | $80,000 |
| Elena Petrova | Application | $60,000 |
| Marcus Lee | Approved | $50,000 |
| **Total** | | **$380,000** |

Excluded from the active total: Nora Haddad, $45,000 (Declined) and
David Okafor, $52,000 (Withdrawn). Moving any application into or out of a
terminal stage changes the headline total live.

## Demo data

All applicants, brokers, properties and figures are **fictional sample data**
for a made-up brokerage ("Keystone Home Loans"), covering November 2026. The
footer labels the page as demo data, and changes are stored only in the
visitor's own browser — nothing is sent anywhere.

## Run it

```bash
npm run build   # tsc + vite build -> dist/
npm run dev     # local dev server
npm run preview # serve the production build
```

## Tech

- React 19, TypeScript (strict), Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Phosphor icons (`@phosphor-icons/react`)
- Hand-rolled JSON i18n (`src/i18n.ts`, `locales/en/common.json`,
  `locales/ar/common.json`) — no i18n library
