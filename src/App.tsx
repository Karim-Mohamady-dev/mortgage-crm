import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  Bank,
  Calculator,
  CheckCircle,
  FileText,
  GlobeHemisphereWest,
  House,
  Key,
  MagnifyingGlass,
  Plus,
  TrendUp,
  User,
  Users,
  X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'
import {
  APPLICATIONS,
  BROKERS,
  DOC_TYPES,
  PIPELINE,
  STAGES,
  activeLoanTotal,
  docCompletion,
  monthlyPayment,
  type Application,
  type DocType,
  type Stage,
} from './data/mortgage'

const LANG_KEY = 'mortgage-crm-lang'
const APPS_KEY = 'mortgage-crm-apps'

function loadApps(): Application[] {
  try {
    const raw = localStorage.getItem(APPS_KEY)
    if (!raw) return APPLICATIONS
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return APPLICATIONS
    const valid = parsed.filter(
      (a): a is Application =>
        !!a && typeof a === 'object' &&
        typeof (a as Application).id === 'string' &&
        typeof (a as Application).name === 'string' &&
        typeof (a as Application).loanAmount === 'number' &&
        typeof (a as Application).rate === 'number' &&
        typeof (a as Application).creditScore === 'number' &&
        typeof (a as Application).address === 'string' &&
        typeof (a as Application).stage === 'string' &&
        STAGES.includes((a as Application).stage) &&
        !!(a as Application).docs,
    )
    return valid.length > 0 ? valid : APPLICATIONS
  } catch {
    return APPLICATIONS
  }
}

const STAGE_STYLE: Record<Stage, string> = {
  application: 'bg-sky-100 text-sky-800 ring-sky-200',
  underwriting: 'bg-amber-100 text-amber-800 ring-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  funded: 'bg-teal-100 text-teal-800 ring-teal-200',
  declined: 'bg-rose-100 text-rose-800 ring-rose-200',
  withdrawn: 'bg-stone-200 text-stone-700 ring-stone-300',
}

type StageFilter = 'all' | Stage

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)

  const [apps, setApps] = useState<Application[]>(loadApps)
  const [selectedId, setSelectedId] = useState<string | null>('APP-104')
  const [stageFilter, setStageFilter] = useState<StageFilter>('all')
  const [search, setSearch] = useState('')

  // Calculator inputs
  const [calcAmount, setCalcAmount] = useState('80000')
  const [calcRate, setCalcRate] = useState('5.75')
  const [calcYears, setCalcYears] = useState('30')

  // Add-application form
  const [fName, setFName] = useState('')
  const [fAmount, setFAmount] = useState('')
  const [fRate, setFRate] = useState('')
  const [fCredit, setFCredit] = useState('')
  const [fAddress, setFAddress] = useState('')
  const [fProperty, setFProperty] = useState('singleFamily')
  const [fBroker, setFBroker] = useState(BROKERS[0])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formOk, setFormOk] = useState(false)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // storage unavailable
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(APPS_KEY, JSON.stringify(apps))
    } catch {
      // storage unavailable
    }
  }, [apps])

  const fmt = (n: number) =>
    new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n)

  // ---- Live-computed figures (nothing headline is hard-coded) ----
  const activeTotal = useMemo(() => activeLoanTotal(apps), [apps])
  const approvedFunded = useMemo(
    () => apps.filter((a) => a.stage === 'approved' || a.stage === 'funded').length,
    [apps],
  )
  const approvalRate = apps.length > 0 ? Math.round((approvedFunded / apps.length) * 100) : 0
  const avgCredit = apps.length > 0 ? Math.round(apps.reduce((s, a) => s + a.creditScore, 0) / apps.length) : 0
  const fundedTotal = useMemo(
    () => apps.filter((a) => a.stage === 'funded').reduce((s, a) => s + a.loanAmount, 0),
    [apps],
  )

  const stageCounts = useMemo(() => {
    const c: Record<Stage, number> = { application: 0, underwriting: 0, approved: 0, funded: 0, declined: 0, withdrawn: 0 }
    for (const a of apps) c[a.stage] += 1
    return c
  }, [apps])

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase()
    return apps.filter(
      (a) =>
        (stageFilter === 'all' || a.stage === stageFilter) &&
        (q === '' || a.name.toLowerCase().includes(q)),
    )
  }, [apps, stageFilter, search])

  const selected = apps.find((a) => a.id === selectedId) ?? null

  // ---- Calculator (standard amortisation) ----
  const calcP = Number(calcAmount) || 0
  const calcR = Number(calcRate) || 0
  const calcY = Number(calcYears) || 0
  const monthly = monthlyPayment(calcP, calcR, calcY)
  const totalPaid = monthly * calcY * 12
  const totalInterest = Math.max(0, totalPaid - calcP)

  const moveStage = (id: string, dir: 1 | -1) => {
    setApps((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a
        const idx = PIPELINE.indexOf(a.stage)
        if (idx === -1) return a
        const next = PIPELINE[idx + dir]
        return next ? { ...a, stage: next } : a
      }),
    )
  }

  const setStage = (id: string, stage: Stage) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, stage } : a)))
  }

  const toggleDoc = (id: string, doc: DocType) => {
    setApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, docs: { ...a.docs, [doc]: !a.docs[doc] } } : a)),
    )
  }

  const useSelectedForCalc = () => {
    if (!selected) return
    setCalcAmount(String(selected.loanAmount))
    setCalcRate(String(selected.rate))
    setCalcYears('30')
  }

  const addApplication = () => {
    const errs: Record<string, string> = {}
    if (!fName.trim()) errs.name = t('form.errName')
    const amount = Number(fAmount)
    if (!Number.isFinite(amount) || amount <= 0) errs.amount = t('form.errAmount')
    const rate = Number(fRate)
    if (!Number.isFinite(rate) || rate < 0 || rate > 20) errs.rate = t('form.errRate')
    const credit = Number(fCredit)
    if (!Number.isFinite(credit) || credit < 300 || credit > 850) errs.credit = t('form.errCredit')
    if (!fAddress.trim()) errs.address = t('form.errAddress')
    setErrors(errs)
    setFormOk(false)
    if (Object.keys(errs).length > 0) return
    const id = `APP-${110 + apps.length}`
    const fresh: Application = {
      id,
      name: fName.trim(),
      loanAmount: amount,
      rate,
      creditScore: Math.round(credit),
      address: fAddress.trim(),
      propertyType: fProperty,
      stage: 'application',
      broker: fBroker,
      docs: { id: false, income: false, bankStatements: false, appraisal: false, creditReport: false },
    }
    setApps((prev) => [...prev, fresh])
    setSelectedId(id)
    setFName('')
    setFAmount('')
    setFRate('')
    setFCredit('')
    setFAddress('')
    setFormOk(true)
  }

  const resetDemo = () => {
    setApps(APPLICATIONS)
    setSelectedId('APP-104')
    setStageFilter('all')
    setSearch('')
    setFormOk(false)
    setErrors({})
    try {
      localStorage.removeItem(APPS_KEY)
    } catch {
      // storage unavailable
    }
  }

  const inputCls =
    'w-full rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-600'
  const errCls = 'mt-1 text-xs font-semibold text-rose-700'

  const renderCard = (a: Application) => {
    const pct = docCompletion(a)
    const pipeIdx = PIPELINE.indexOf(a.stage)
    const terminal = pipeIdx === -1
    return (
      <article
        key={a.id}
        onClick={() => setSelectedId(a.id)}
        className={`cursor-pointer rounded-xl bg-white p-4 shadow-sm ring-1 transition-shadow hover:shadow-md ${
          selectedId === a.id ? 'ring-2 ring-emerald-600' : 'ring-stone-200'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold">{a.name}</p>
            <p className="text-xs text-stone-500">{a.id}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STAGE_STYLE[a.stage]}`}>
            {t(`stages.${a.stage}`)}
          </span>
        </div>
        <p className="mt-3 text-2xl font-extrabold text-slate-900">{fmt(a.loanAmount)}</p>
        <dl className="mt-2 space-y-1 text-xs text-stone-600">
          <div className="flex justify-between">
            <dt>{t('card.rate')}</dt>
            <dd className="font-bold text-stone-800">{a.rate.toFixed(2)}%</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('card.creditScore')}</dt>
            <dd className="font-bold text-stone-800">{a.creditScore}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('card.broker')}</dt>
            <dd className="font-bold text-stone-800">{a.broker}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-stone-500">
          {t(`property.${a.propertyType}`)} · {a.address}
        </p>
        <div className="mt-3">
          <div className="flex justify-between text-xs font-semibold text-stone-500">
            <span>{t('card.docsComplete')}</span>
            <span>{pct}%</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
          {!terminal && (
            <>
              <button
                type="button"
                disabled={pipeIdx === 0}
                onClick={() => moveStage(a.id, -1)}
                className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50 disabled:opacity-40"
              >
                <ArrowLeft size={14} />
                {t('card.moveBack')}
              </button>
              <button
                type="button"
                disabled={pipeIdx === PIPELINE.length - 1}
                onClick={() => moveStage(a.id, 1)}
                className="flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                {t('card.moveForward')}
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setStage(a.id, 'declined')}
                className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700 ring-1 ring-rose-300 hover:bg-rose-50"
              >
                {t('card.decline')}
              </button>
            </>
          )}
          {terminal && (
            <button
              type="button"
              onClick={() => setStage(a.id, 'application')}
              className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
            >
              {t('card.reopen')}
            </button>
          )}
        </div>
      </article>
    )
  }

  return (
    <div id="top" className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Sidebar */}
        <aside className="sticky top-6 hidden h-fit w-60 shrink-0 flex-col gap-1 rounded-2xl bg-slate-900 p-4 text-white md:flex">
          <div className="mb-4 flex items-center gap-3 px-2 pt-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500">
              <Key size={22} weight="bold" />
            </span>
            <div>
              <p className="text-base font-extrabold leading-tight">{t('app.name')}</p>
              <p className="text-xs text-emerald-300">{t('app.tagline')}</p>
            </div>
          </div>
          <a href="#pipeline" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-slate-800">
            <House size={18} />
            {t('nav.pipeline')}
          </a>
          <a href="#calculator" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-slate-800">
            <Calculator size={18} />
            {t('nav.calculator')}
          </a>
          <a href="#add" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-slate-800">
            <Plus size={18} />
            {t('nav.add')}
          </a>
          <div className="mt-6 rounded-xl bg-slate-800 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">{t('stats.activeLoans')}</p>
            <p className="mt-1 text-2xl font-extrabold">{fmt(activeTotal)}</p>
            <p className="mt-1 text-xs text-slate-300">{t('stats.activeLoansSub')}</p>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                {t('header.greeting')} · {t('app.name')}
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{t('header.title')}</h1>
              <p className="mt-1 text-sm text-stone-500">{t('header.subtitle')}</p>
              <p className="mt-1 text-xs font-semibold text-slate-600">{t('header.activeDefinition')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm ring-1 ring-stone-200 hover:bg-stone-50"
              >
                <GlobeHemisphereWest size={18} />
                {lang === 'en' ? 'العربية' : 'English'}
              </button>
              <button
                type="button"
                onClick={resetDemo}
                className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm ring-1 ring-stone-200 hover:bg-stone-50"
              >
                <ArrowsClockwise size={18} />
                {t('actions.reset')}
              </button>
            </div>
          </header>

          {/* Stats */}
          <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="col-span-2 rounded-2xl bg-slate-900 p-5 text-white shadow-sm lg:col-span-1">
              <div className="flex items-center gap-2 text-emerald-300">
                <Bank size={18} />
                <p className="text-sm font-semibold">{t('stats.activeLoans')}</p>
              </div>
              <p className="mt-2 text-3xl font-extrabold">{fmt(activeTotal)}</p>
              <p className="mt-1 text-xs text-slate-300">{t('stats.activeLoansSub')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center gap-2 text-stone-500">
                <Users size={18} />
                <p className="text-sm font-semibold">{t('stats.applications')}</p>
              </div>
              <p className="mt-2 text-3xl font-extrabold">{apps.length}</p>
              <p className="mt-1 text-xs text-stone-500">{t('stats.applicationsSub')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center gap-2 text-stone-500">
                <TrendUp size={18} />
                <p className="text-sm font-semibold">{t('stats.approvalRate')}</p>
              </div>
              <p className="mt-2 text-3xl font-extrabold">{approvalRate}%</p>
              <p className="mt-1 text-xs text-stone-500">{t('stats.approvalRateSub')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center gap-2 text-stone-500">
                <CheckCircle size={18} />
                <p className="text-sm font-semibold">{t('stats.avgCredit')}</p>
              </div>
              <p className="mt-2 text-3xl font-extrabold">{avgCredit}</p>
              <p className="mt-1 text-xs text-stone-500">{t('stats.avgCreditSub')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center gap-2 text-stone-500">
                <Key size={18} />
                <p className="text-sm font-semibold">{t('stats.fundedMonth')}</p>
              </div>
              <p className="mt-2 text-3xl font-extrabold">{fmt(fundedTotal)}</p>
              <p className="mt-1 text-xs text-stone-500">{t('stats.fundedMonthSub')}</p>
            </div>
          </section>

          {/* Filters */}
          <section className="mt-6 flex flex-wrap items-center gap-3">
            <label className="relative min-w-56 flex-1">
              <MagnifyingGlass size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('filters.searchPlaceholder')}
                className="w-full rounded-full bg-white py-2 pe-4 ps-10 text-sm ring-1 ring-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {(['all', ...STAGES] as StageFilter[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStageFilter(s)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 transition-colors ${
                    stageFilter === s
                      ? 'bg-emerald-700 text-white ring-emerald-700'
                      : 'bg-white text-stone-700 ring-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {s === 'all' ? t('filters.stageAll') : t(`stages.${s}`)} · {s === 'all' ? apps.length : stageCounts[s]}
                </button>
              ))}
            </div>
          </section>

          {/* Pipeline board */}
          <section id="pipeline" className="mt-6 scroll-mt-6">
            <h2 className="text-lg font-extrabold">{t('nav.pipeline')}</h2>
            <div className="mt-3 flex gap-4 overflow-x-auto pb-2">
              {STAGES.map((stage) => {
                const cards = filteredApps.filter((a) => a.stage === stage)
                return (
                  <div key={stage} className="w-72 shrink-0 rounded-2xl bg-slate-200/70 p-3">
                    <div className="flex items-center justify-between px-1 pb-2">
                      <p className="text-sm font-extrabold">{t(`stages.${stage}`)}</p>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-stone-600 ring-1 ring-stone-200">
                        {cards.length}
                      </span>
                    </div>
                    <div className="space-y-3">{cards.map(renderCard)}</div>
                    {cards.length === 0 && (
                      <p className="rounded-xl bg-white/60 px-3 py-4 text-center text-xs font-semibold text-stone-400">—</p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* Detail + calculator */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText size={20} className="text-emerald-700" />
                  <h2 className="text-lg font-extrabold">{t('detail.title')}</h2>
                </div>
                {selected && (
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label={t('detail.close')}
                    className="rounded-full p-1.5 text-stone-500 ring-1 ring-stone-200 hover:bg-stone-50"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {selected ? (
                <div className="mt-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-2 text-base font-extrabold">
                        <User size={18} className="text-stone-400" />
                        {selected.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">{selected.id}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STAGE_STYLE[selected.stage]}`}>
                      {t(`stages.${selected.stage}`)}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-100">
                      <dt className="text-xs text-stone-500">{t('card.loanAmount')}</dt>
                      <dd className="mt-0.5 font-extrabold">{fmt(selected.loanAmount)}</dd>
                    </div>
                    <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-100">
                      <dt className="text-xs text-stone-500">{t('card.rate')}</dt>
                      <dd className="mt-0.5 font-extrabold">{selected.rate.toFixed(2)}%</dd>
                    </div>
                    <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-100">
                      <dt className="text-xs text-stone-500">{t('card.creditScore')}</dt>
                      <dd className="mt-0.5 font-extrabold">{selected.creditScore}</dd>
                    </div>
                    <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-100">
                      <dt className="text-xs text-stone-500">{t('card.broker')}</dt>
                      <dd className="mt-0.5 font-extrabold">{selected.broker}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-sm text-stone-600">
                    {t(`property.${selected.propertyType}`)} · {selected.address}
                  </p>
                  <h3 className="mt-5 text-sm font-extrabold">{t('detail.documents')}</h3>
                  <ul className="mt-2 space-y-2">
                    {DOC_TYPES.map((d) => (
                      <li key={d}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5 ring-1 ring-stone-100 hover:bg-stone-100">
                          <input
                            type="checkbox"
                            checked={selected.docs[d]}
                            onChange={() => toggleDoc(selected.id, d)}
                            className="h-4 w-4 accent-emerald-700"
                          />
                          <span className={`text-sm font-semibold ${selected.docs[d] ? 'text-stone-500 line-through' : ''}`}>
                            {t(`detail.doc${d === 'id' ? 'Id' : d === 'income' ? 'Income' : d === 'bankStatements' ? 'BankStatements' : d === 'appraisal' ? 'Appraisal' : 'CreditReport'}`)}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs font-semibold text-stone-500">
                    {docCompletion(selected)}% {t('card.docsComplete')}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm text-stone-500">{t('detail.noSelection')}</p>
              )}
            </section>

            {/* Calculator */}
            <section id="calculator" className="scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center gap-2">
                <Calculator size={20} className="text-emerald-700" />
                <h2 className="text-lg font-extrabold">{t('calc.title')}</h2>
              </div>
              <p className="mt-1 text-sm text-stone-500">{t('calc.subtitle')}</p>
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-stone-600">{t('calc.amountLabel')}</span>
                  <input value={calcAmount} onChange={(e) => setCalcAmount(e.target.value)} inputMode="decimal" className={inputCls} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-stone-600">{t('calc.rateLabel')}</span>
                    <input value={calcRate} onChange={(e) => setCalcRate(e.target.value)} inputMode="decimal" className={inputCls} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-stone-600">{t('calc.yearsLabel')}</span>
                    <input value={calcYears} onChange={(e) => setCalcYears(e.target.value)} inputMode="numeric" className={inputCls} />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={useSelectedForCalc}
                  disabled={!selected}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  {t('calc.useSelected')}
                </button>
                {!selected && <p className="text-xs text-stone-500">{t('calc.noSelected')}</p>}
              </div>
              <dl className="mt-5 space-y-3">
                <div className="flex items-baseline justify-between rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-100">
                  <dt className="text-sm font-bold text-emerald-900">{t('calc.monthly')}</dt>
                  <dd className="text-2xl font-extrabold text-emerald-800">{fmt(monthly)}</dd>
                </div>
                <div className="flex items-baseline justify-between px-1 text-sm">
                  <dt className="text-stone-500">{t('calc.totalInterest')}</dt>
                  <dd className="font-extrabold">{fmt(totalInterest)}</dd>
                </div>
                <div className="flex items-baseline justify-between px-1 text-sm">
                  <dt className="text-stone-500">{t('calc.totalPaid')}</dt>
                  <dd className="font-extrabold">{fmt(totalPaid)}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Add application */}
          <section id="add" className="mt-6 scroll-mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
            <div className="flex items-center gap-2">
              <Plus size={20} className="text-emerald-700" />
              <h2 className="text-lg font-extrabold">{t('form.title')}</h2>
            </div>
            <p className="mt-1 text-sm text-stone-500">{t('form.subtitle')}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.nameLabel')}</span>
                <input value={fName} onChange={(e) => setFName(e.target.value)} placeholder={t('form.namePlaceholder')} className={inputCls} />
                {errors.name && <p className={errCls}>{errors.name}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.amountLabel')}</span>
                <input value={fAmount} onChange={(e) => setFAmount(e.target.value)} inputMode="decimal" placeholder="65000" className={inputCls} />
                {errors.amount && <p className={errCls}>{errors.amount}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.rateLabel')}</span>
                <input value={fRate} onChange={(e) => setFRate(e.target.value)} inputMode="decimal" placeholder="6.25" className={inputCls} />
                {errors.rate && <p className={errCls}>{errors.rate}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.creditLabel')}</span>
                <input value={fCredit} onChange={(e) => setFCredit(e.target.value)} inputMode="numeric" placeholder="720" className={inputCls} />
                {errors.credit && <p className={errCls}>{errors.credit}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.addressLabel')}</span>
                <input value={fAddress} onChange={(e) => setFAddress(e.target.value)} className={inputCls} />
                {errors.address && <p className={errCls}>{errors.address}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.propertyLabel')}</span>
                <select value={fProperty} onChange={(e) => setFProperty(e.target.value)} className={inputCls}>
                  <option value="singleFamily">{t('property.singleFamily')}</option>
                  <option value="condo">{t('property.condo')}</option>
                  <option value="townhouse">{t('property.townhouse')}</option>
                  <option value="apartment">{t('property.apartment')}</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-600">{t('form.brokerLabel')}</span>
                <select value={fBroker} onChange={(e) => setFBroker(e.target.value)} className={inputCls}>
                  {BROKERS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={addApplication}
                className="flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                <Plus size={16} weight="bold" />
                {t('form.submit')}
              </button>
              {formOk && <p className="text-sm font-semibold text-emerald-700">{t('form.success')}</p>}
            </div>
          </section>

          <footer className="mt-8 border-t border-stone-200 pt-4 pb-2 text-center text-xs text-stone-500">
            <p>{t('footer.demo')}</p>
            <p className="mt-1">{t('footer.madeWith')}</p>
          </footer>
        </main>
      </div>
    </div>
  )
}
