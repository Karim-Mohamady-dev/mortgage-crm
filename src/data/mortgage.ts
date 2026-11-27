export type Stage = 'application' | 'underwriting' | 'approved' | 'funded' | 'declined' | 'withdrawn'

export const STAGES: Stage[] = ['application', 'underwriting', 'approved', 'funded', 'declined', 'withdrawn']

/** Pipeline order for Move forward / Move back. Declined and withdrawn are terminal. */
export const PIPELINE: Stage[] = ['application', 'underwriting', 'approved', 'funded']

export const DOC_TYPES = ['id', 'income', 'bankStatements', 'appraisal', 'creditReport'] as const
export type DocType = (typeof DOC_TYPES)[number]

export interface Application {
  id: string
  name: string
  loanAmount: number
  rate: number
  creditScore: number
  address: string
  propertyType: string
  stage: Stage
  broker: string
  /** Seeded document ticks; user ticks persist per application. */
  docs: Record<DocType, boolean>
  fundedMonth?: string
}

export const BROKERS = ['Daniel Reyes', 'Priya Nair', 'Sofia Marino']

function docs(all: boolean, partial: DocType[] = []): Record<DocType, boolean> {
  const out = {} as Record<DocType, boolean>
  for (const d of DOC_TYPES) out[d] = all || partial.includes(d)
  return out
}

/**
 * Seeded demo applications.
 *
 * Active loans = every application NOT in Declined or Withdrawn.
 * Active amounts: 70,000 + 65,000 + 55,000 + 80,000 + 60,000 + 50,000 = 380,000.
 * Declined ($45,000) and Withdrawn ($52,000) are excluded from the active total.
 */
export const APPLICATIONS: Application[] = [
  {
    id: 'APP-101',
    name: 'Sarah Mitchell',
    loanAmount: 70000,
    rate: 6.25,
    creditScore: 742,
    address: '14 Willow Lane, Springfield',
    propertyType: 'singleFamily',
    stage: 'application',
    broker: 'Daniel Reyes',
    docs: docs(false, ['id', 'income']),
  },
  {
    id: 'APP-102',
    name: 'James Carter',
    loanAmount: 65000,
    rate: 5.9,
    creditScore: 781,
    address: '220 Harbor View, Unit 4B, Riverside',
    propertyType: 'condo',
    stage: 'underwriting',
    broker: 'Priya Nair',
    docs: docs(false, ['id', 'income', 'bankStatements']),
  },
  {
    id: 'APP-103',
    name: 'Aisha Rahman',
    loanAmount: 55000,
    rate: 6.5,
    creditScore: 715,
    address: '8 Maple Court, Brookfield',
    propertyType: 'townhouse',
    stage: 'approved',
    broker: 'Daniel Reyes',
    docs: docs(false, ['id', 'income', 'bankStatements', 'creditReport']),
  },
  {
    id: 'APP-104',
    name: 'Tom Becker',
    loanAmount: 80000,
    rate: 5.75,
    creditScore: 803,
    address: '301 Cedar Ridge Rd, Hillcrest',
    propertyType: 'singleFamily',
    stage: 'funded',
    broker: 'Sofia Marino',
    docs: docs(true),
    fundedMonth: '2026-11',
  },
  {
    id: 'APP-105',
    name: 'Elena Petrova',
    loanAmount: 60000,
    rate: 6.1,
    creditScore: 690,
    address: '77 Lakeview Apartments, Apt 12, Lakeside',
    propertyType: 'apartment',
    stage: 'application',
    broker: 'Priya Nair',
    docs: docs(false, ['id']),
  },
  {
    id: 'APP-106',
    name: 'Marcus Lee',
    loanAmount: 50000,
    rate: 6.4,
    creditScore: 758,
    address: '19 Birchwood Drive, Fairview',
    propertyType: 'townhouse',
    stage: 'approved',
    broker: 'Sofia Marino',
    docs: docs(false, ['id', 'income', 'bankStatements', 'appraisal']),
  },
  {
    id: 'APP-107',
    name: 'Nora Haddad',
    loanAmount: 45000,
    rate: 7.2,
    creditScore: 642,
    address: '5 Old Mill Road, Westfield',
    propertyType: 'condo',
    stage: 'declined',
    broker: 'Daniel Reyes',
    docs: docs(false, ['id', 'creditReport']),
  },
  {
    id: 'APP-108',
    name: 'David Okafor',
    loanAmount: 52000,
    rate: 6.0,
    creditScore: 705,
    address: '402 Pine Street, Northgate',
    propertyType: 'singleFamily',
    stage: 'withdrawn',
    broker: 'Priya Nair',
    docs: docs(false, ['id', 'income']),
  },
]

export function isActive(a: Application): boolean {
  return a.stage !== 'declined' && a.stage !== 'withdrawn'
}

export function activeLoanTotal(apps: Application[]): number {
  return apps.filter(isActive).reduce((s, a) => s + a.loanAmount, 0)
}

export function monthlyPayment(principal: number, annualRate: number, years: number): number {
  const n = years * 12
  if (n <= 0 || principal <= 0) return 0
  if (annualRate <= 0) return principal / n
  const r = annualRate / 100 / 12
  const factor = Math.pow(1 + r, n)
  return (principal * r * factor) / (factor - 1)
}

export function docCompletion(a: Application): number {
  const done = DOC_TYPES.filter((d) => a.docs[d]).length
  return Math.round((done / DOC_TYPES.length) * 100)
}
