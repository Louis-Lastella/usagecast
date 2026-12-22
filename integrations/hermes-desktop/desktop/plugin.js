/**
 * Usagecast for Hermes Desktop: status bar chip + popover, pet messages, ::usage chat card and a
 * usage page. Data comes from this package's backend half (dashboard/plugin_api.py), which
 * forwards Usagecast's /api/summary, so the app never needs its own route to Usagecast.
 *
 * Plain ESM, loaded uncompiled: UI is jsx() calls. Only @hermes/plugin-sdk and react resolve.
 */
import {
  host,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  STATUSBAR_AREAS,
  TRANSCRIPT_DIRECTIVE_AREA,
  usePluginI18n,
  useQuery
} from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'usagecast'
const PAGE = '/usagecast'
const STAGES = [80, 90]
let api = null // the plugin context, set in register()

const STRINGS = {
  en: {
    five: '5h',
    week: 'Week',
    fiveLong: '5-hour window',
    weekLong: 'Week',
    resetIn: v => `reset in ${v}`,
    onTrack: 'On track',
    tight: 'Tight',
    limit: 'Limit reached',
    tooFast: 'Too fast',
    forecast: v => `forecast ${v} %`,
    account: 'Account',
    active: 'active',
    page: 'Usage page',
    openDashboard: 'Open dashboard',
    down: 'Usagecast is not reachable.',
    loading: 'Reading usage…',
    read: v => `read ${v} ago`,
    title: 'Usage',
    allAccounts: 'All accounts',
    thisWeek: 'This week',
    cost: 'Cost',
    agents: 'Agents running',
    jobs: 'Running jobs',
    noJobs: 'Nothing running.',
    ofWeek: 'of the week',
    chip: 'Usage (Usagecast)',
    urlLabel: 'Usagecast address on this computer',
    urlHint: 'The page shows the full dashboard. Enter the address this computer reaches Usagecast at.',
    save: 'Show dashboard',
    badUrl: 'Enter an address starting with https:// or http://',
    change: 'Change address',
    summaryOnly: 'Summary',
    petCross: (w, p) => `${w} at ${p} %.`,
    petLimit: w => `${w} is full.`,
    petSwitch: a => `Now running on ${a}.`,
    d: v => `${v} d`,
    h: v => `${v} h`,
    m: v => `${v} min`,
    s: v => `${v} s`
  },
  de: {
    five: '5h',
    week: 'Woche',
    fiveLong: '5-Stunden-Fenster',
    weekLong: 'Woche',
    resetIn: v => `Reset in ${v}`,
    onTrack: 'Im Plan',
    tight: 'Knapp',
    limit: 'Limit erreicht',
    tooFast: 'Zu schnell',
    forecast: v => `Prognose ${v} %`,
    account: 'Account',
    active: 'aktiv',
    page: 'Usage-Seite',
    openDashboard: 'Dashboard öffnen',
    down: 'Usagecast ist nicht erreichbar.',
    loading: 'Lese Usage…',
    read: v => `gelesen vor ${v}`,
    title: 'Usage',
    allAccounts: 'Alle Accounts',
    thisWeek: 'Diese Woche',
    cost: 'Kosten',
    agents: 'Agents aktiv',
    jobs: 'Laufende Jobs',
    noJobs: 'Gerade läuft nichts.',
    ofWeek: 'der Woche',
    chip: 'Usage (Usagecast)',
    urlLabel: 'Usagecast-Adresse auf diesem Computer',
    urlHint: 'Die Seite zeigt das ganze Dashboard. Trag die Adresse ein, unter der dieser Computer Usagecast erreicht.',
    save: 'Dashboard zeigen',
    badUrl: 'Adresse mit https:// oder http:// eintragen',
    change: 'Adresse ändern',
    summaryOnly: 'Kurzfassung',
    petCross: (w, p) => `${w} bei ${p} %.`,
    petLimit: w => `${w} ist voll.`,
    petSwitch: a => `Läuft jetzt auf ${a}.`,
    d: v => `${v} T`,
    h: v => `${v} h`,
    m: v => `${v} min`,
    s: v => `${v} s`
  }
}

// Theme vars only; orange/red are the app's own status inks.
const CSS = `
.uc-chip{display:inline-flex;align-items:center;gap:8px;height:22px;padding:0 8px;border:0;border-radius:4px;background:none;
  color:var(--ui-text-secondary);font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer;-webkit-app-region:no-drag}
.uc-chip:hover,.uc-chip[data-state=open]{background:var(--ui-control-hover-background)}
.uc-chip:focus-visible{outline:2px solid var(--ui-accent);outline-offset:1px}
.uc-m{display:inline-flex;align-items:center;gap:5px}
.uc-k{color:var(--ui-text-quaternary)}
.uc-sep{width:1px;height:12px;background:var(--ui-stroke-secondary)}
.uc-track{position:relative;display:block;height:6px;border-radius:3px;background:var(--ui-stroke-tertiary)}
.uc-mini{width:26px;height:4px}
.uc-fill{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:var(--ui-text-tertiary)}
.uc-fc{position:absolute;top:0;bottom:0;border-radius:inherit;background:repeating-linear-gradient(90deg,var(--ui-stroke-primary) 0 3px,transparent 3px 6px)}
.uc-now{position:absolute;top:-3px;width:2px;height:12px;border-radius:1px;background:var(--ui-text-tertiary)}
[data-tone=tight] .uc-fill{background:var(--ui-orange)} [data-tone=limit] .uc-fill{background:var(--ui-red)}
[data-tone=tight] .uc-v{color:var(--ui-orange)} [data-tone=limit] .uc-v{color:var(--ui-red)}
.uc-pop{display:flex;flex-direction:column;gap:12px;padding:6px 4px;font-size:12.5px;color:var(--ui-text-secondary)}
.uc-head{display:flex;justify-content:space-between;align-items:baseline;font-weight:600;color:var(--ui-text-tertiary);font-size:12px}
.uc-head em{font-style:normal;font-weight:400;color:var(--ui-text-quaternary)}
.uc-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px}
.uc-row .uc-r{color:var(--ui-text-tertiary);font-size:12px;font-variant-numeric:tabular-nums}
.uc-verdict{margin-top:5px;font-size:12px;color:var(--ui-text-tertiary)}
.uc-verdict b{font-weight:600;color:var(--ui-text-secondary)}
[data-tone=tight] .uc-verdict b{color:var(--ui-orange)} [data-tone=limit] .uc-verdict b{color:var(--ui-red)}
.uc-accts{border-top:1px solid var(--ui-stroke-tertiary);padding-top:8px}
.uc-acct{display:grid;grid-template-columns:1fr 46px 46px;gap:8px;align-items:center;padding:3px 0;font-variant-numeric:tabular-nums}
.uc-acct>span:not(:first-child){text-align:right;color:var(--ui-text-tertiary)}
.uc-acct.uc-hd{font-size:11px;color:var(--ui-text-quaternary)}
.uc-acct.uc-hd>span{color:var(--ui-text-quaternary)}
.uc-name{display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.uc-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--ui-text-quaternary)}
.uc-dot.on{background:var(--ui-green)}
.uc-tag{font-size:10.5px;color:var(--ui-text-quaternary);border:1px solid var(--ui-stroke-secondary);border-radius:2px;padding:0 4px}
.uc-actions{display:flex;gap:6px}
.uc-btn{height:28px;padding:0 10px;border-radius:4px;border:1px solid var(--ui-stroke-secondary);background:none;color:var(--ui-text-secondary);font-size:12px;cursor:pointer}
.uc-btn:hover{background:var(--ui-control-hover-background)}
.uc-btn:focus-visible{outline:2px solid var(--ui-accent);outline-offset:1px}
.uc-muted{color:var(--ui-text-tertiary)}
.uc-card{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:4px 0;padding:14px 16px;border:1px solid var(--ui-stroke-tertiary);border-radius:6px;
  background:var(--ui-bg-card);color:var(--ui-text-secondary);font-size:12.5px}
.uc-lb{font-size:12px;color:var(--ui-text-tertiary);margin-bottom:4px}
.uc-big{font-size:28px;font-weight:300;line-height:1.1;color:var(--ui-text-primary);font-variant-numeric:tabular-nums}
.uc-big small{margin-left:6px;font-size:12.5px;font-weight:400;color:var(--ui-text-tertiary)}
.uc-foot{grid-column:1/-1;display:flex;justify-content:space-between;gap:12px;padding-top:10px;border-top:1px solid var(--ui-stroke-tertiary);font-size:12px;color:var(--ui-text-tertiary)}
.uc-link{border:0;background:none;padding:0;color:var(--ui-accent);font-size:12px;cursor:pointer}
.uc-page{height:100%;overflow:auto;padding:28px 36px 40px;color:var(--ui-text-secondary);font-size:13px}
.uc-page h1{margin:0 0 18px;font-size:26px;font-weight:300;color:var(--ui-text-primary)}
.uc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;max-width:1100px}
.uc-panel{padding:16px 18px;border-radius:6px;background:var(--ui-bg-card);display:flex;flex-direction:column;gap:12px}
.uc-panel h3{margin:0;font-size:12px;font-weight:600;color:var(--ui-text-tertiary)}
.uc-hero{font-size:44px;font-weight:300;line-height:1;color:var(--ui-text-primary);font-variant-numeric:tabular-nums}
.uc-hero small{margin-left:6px;font-size:14px;color:var(--ui-text-tertiary)}
.uc-kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
.uc-kpi b{display:block;font-size:20px;font-weight:300;color:var(--ui-text-primary);font-variant-numeric:tabular-nums}
.uc-kpi span{font-size:11.5px;color:var(--ui-text-quaternary)}
.uc-job{display:grid;grid-template-columns:1fr 80px 44px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--ui-stroke-tertiary)}
.uc-job:first-child{border-top:0}
.uc-frame{display:flex;flex-direction:column;height:100%}
.uc-bar{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:6px 10px;border-bottom:1px solid var(--ui-stroke-tertiary)}
.uc-frame iframe{flex:1;width:100%;border:0;background:transparent}
.uc-setup{display:flex;flex-direction:column;gap:8px;max-width:520px;margin-bottom:22px}
.uc-input{height:32px;padding:0 10px;border-radius:4px;border:1px solid var(--ui-stroke-secondary);background:none;color:var(--ui-text-primary);font-size:13px}
.uc-input:focus-visible{outline:2px solid var(--ui-accent);outline-offset:1px}
.uc-err{font-size:12px;color:var(--ui-red)}
.uc-job>span:last-child{text-align:right;color:var(--ui-text-tertiary);font-variant-numeric:tabular-nums}
`

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const pct = v => (num(v) === null ? '–' : `${Math.round(v)} %`)
const clamp = v => Math.max(0, Math.min(100, num(v) ?? 0))

function useSummary() {
  return useQuery({
    queryKey: [ID, 'summary'],
    queryFn: () => api.rest('/summary', { timeoutMs: 8000 }),
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: 1
  })
}

function span(t, secs) {
  const s = Math.max(0, Math.round(secs))
  if (s < 60) return t('s', s)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d) return `${t('d', d)} ${t('h', h)}`
  return h ? `${t('h', h)} ${t('m', m)}` : t('m', m)
}

/** ok | tight | limit for one window; the week also turns tight on a forecast >= 85 %. */
function toneOf(win) {
  const used = num(win?.used)
  if (used === null) return 'ok'
  if (used >= 100) return 'limit'
  return used >= 85 || (num(win.forecast) ?? 0) >= 85 ? 'tight' : 'ok'
}

function windows(data) {
  const l = data?.limits || {}
  return { five: l.five_hour || null, week: l.seven_day || null }
}

function Bar({ win, mini }) {
  const used = clamp(win?.used)
  const fc = num(win?.forecast)
  const el = num(win?.elapsed)
  return jsxs('span', {
    className: mini ? 'uc-track uc-mini' : 'uc-track',
    'aria-hidden': true,
    children: [
      !mini && fc !== null && fc > used && jsx('span', { className: 'uc-fc', style: { left: `${used}%`, width: `${clamp(fc) - used}%` } }),
      jsx('span', { className: 'uc-fill', style: { width: `${used}%` } }),
      !mini && el !== null && jsx('span', { className: 'uc-now', style: { left: `calc(${clamp(el * 100)}% - 1px)` } })
    ]
  })
}

function verdict(t, win, isWeek) {
  const tone = toneOf(win)
  const word = tone === 'limit' ? t('limit') : tone === 'ok' ? t('onTrack') : isWeek && (num(win?.forecast) ?? 0) >= 100 ? t('tooFast') : t('tight')
  const extra = isWeek && num(win?.forecast) !== null ? t('forecast', Math.round(win.forecast)) : null
  return jsxs('div', { className: 'uc-verdict', children: [jsx('b', { children: word }), extra && ` · ${extra}`] })
}

function WindowBlock({ t, win, label, isWeek }) {
  const now = Date.now() / 1000
  const reset = num(win?.resets_at)
  return jsxs('div', {
    'data-tone': toneOf(win),
    children: [
      jsxs('div', {
        className: 'uc-row',
        children: [
          jsx('span', { children: label }),
          jsx('span', { className: 'uc-r', children: [pct(win?.used), reset !== null && reset > now ? t('resetIn', span(t, reset - now)) : null].filter(Boolean).join(' · ') })
        ]
      }),
      jsx(Bar, { win }),
      verdict(t, win, isWeek)
    ]
  })
}

function Accounts({ t, accounts }) {
  if (!Array.isArray(accounts) || accounts.length < 2) return null
  return jsxs('div', {
    className: 'uc-accts',
    children: [
      jsxs('div', { className: 'uc-acct uc-hd', children: [jsx('span', { children: t('account') }), jsx('span', { children: t('five') }), jsx('span', { children: t('week') })] }),
      ...accounts.map((a, i) =>
        jsxs(
          'div',
          {
            className: 'uc-acct',
            children: [
              jsxs('span', {
                className: 'uc-name',
                children: [
                  jsx('i', { className: a.primary ? 'uc-dot on' : 'uc-dot' }),
                  String(a.label ?? '?'),
                  a.primary && jsx('span', { className: 'uc-tag', children: t('active') })
                ]
              }),
              jsx('span', { children: pct(a.five_hour) }),
              jsx('span', { children: pct(a.seven_day) })
            ]
          },
          `${a.label}-${i}`
        )
      )
    ]
  })
}

function openDashboard(url) {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) void api.os.openExternal(url)
}

/** Pet line once per 80/90 % crossing per reset window, and on an account switch. */
function usePetAlerts(t, data) {
  useEffect(() => {
    if (!data || !api?.pet?.visible?.get()) return
    const seen = api.storage.get('seen', {})
    const next = {}
    const w = windows(data)
    for (const [key, win, label] of [['five', w.five, t('fiveLong')], ['week', w.week, t('weekLong')]]) {
      const used = num(win?.used)
      if (used === null) continue
      const slot = `${key}:${win.resets_at ?? ''}`
      const stage = used >= 100 ? 100 : [...STAGES].reverse().find(s => used >= s) ?? 0
      next[slot] = Math.max(seen[slot] ?? 0, stage)
      if (stage > (seen[slot] ?? 0)) {
        const limit = stage >= 100
        api.pet.say(limit ? t('petLimit', label) : t('petCross', label, Math.round(used)), { id: key, tone: limit ? 'error' : 'wait', ttlMs: 10000 })
      }
    }
    const primary = (data.accounts || []).find(a => a.primary)?.label ?? null
    if (primary && seen.primary && primary !== seen.primary) api.pet.say(t('petSwitch', primary), { id: 'account', ttlMs: 8000 })
    next.primary = primary ?? seen.primary ?? null
    api.storage.set('seen', next) // only current windows survive, old slots drop out
  }, [data, t])
}

function UsageChip() {
  const t = usePluginI18n(ID)
  const { data, error, dataUpdatedAt } = useSummary()
  usePetAlerts(t, data)
  const w = windows(data)
  const tone = [toneOf(w.five), toneOf(w.week)].includes('limit') ? 'limit' : [toneOf(w.five), toneOf(w.week)].includes('tight') ? 'tight' : 'ok'
  const mini = (label, win) =>
    jsxs('span', {
      className: 'uc-m',
      'data-tone': toneOf(win),
      children: [jsx('span', { className: 'uc-k', children: label }), jsx(Bar, { win, mini: true }), jsx('b', { className: 'uc-v', children: pct(win?.used) })]
    })

  return jsxs(Popover, {
    children: [
      jsx(PopoverTrigger, {
        asChild: true,
        children: jsxs('button', {
          type: 'button',
          className: 'uc-chip',
          'data-tone': tone,
          'aria-label': t('chip'),
          title: t('chip'),
          children: data ? [mini(t('five'), w.five), jsx('span', { className: 'uc-sep' }), mini(t('week'), w.week)] : jsx('span', { className: 'uc-k', children: `${t('title')} –` })
        })
      }),
      jsx(PopoverContent, {
        align: 'end',
        side: 'top',
        style: { width: 340 },
        children: jsxs('div', {
          className: 'uc-pop',
          children: [
            jsxs('div', {
              className: 'uc-head',
              children: [t('title'), dataUpdatedAt ? jsx('em', { children: t('read', span(t, (Date.now() - dataUpdatedAt) / 1000)) }) : null]
            }),
            !data && jsx('div', { className: 'uc-muted', children: error ? `${t('down')} ${error.message || ''}` : t('loading') }),
            data && jsx(WindowBlock, { t, win: w.five, label: t('fiveLong') }),
            data && jsx(WindowBlock, { t, win: w.week, label: t('weekLong'), isWeek: true }),
            data && jsx(Accounts, { t, accounts: data.accounts }),
            jsxs('div', {
              className: 'uc-actions',
              children: [
                jsx('button', { type: 'button', className: 'uc-btn', onClick: () => host.navigate(PAGE), children: t('page') }),
                data?.dashboard_url && jsx('button', { type: 'button', className: 'uc-btn', onClick: () => openDashboard(data.dashboard_url), children: `${t('openDashboard')} ↗` })
              ]
            })
          ]
        })
      })
    ]
  })
}

function money(v) {
  return num(v) === null ? '–' : `$${v.toFixed(2)}`
}

function UsageCard() {
  const t = usePluginI18n(ID)
  const { data, error } = useSummary()
  if (!data) return jsx('div', { className: 'uc-card uc-muted', children: error ? t('down') : t('loading') })
  const w = windows(data)
  const now = Date.now() / 1000
  const big = (label, win, small) =>
    jsxs('div', {
      'data-tone': toneOf(win),
      children: [
        jsx('div', { className: 'uc-lb', children: label }),
        jsxs('div', { className: 'uc-big', children: [pct(win?.used), small && jsx('small', { children: small })] }),
        jsx('div', { style: { marginTop: 10 }, children: jsx(Bar, { win }) })
      ]
    })
  const reset = num(w.five?.resets_at)
  const others = (data.accounts || []).filter(a => !a.primary).map(a => `${a.label} ${pct(a.five_hour)} / ${pct(a.seven_day)}`)
  const active = (data.accounts || []).find(a => a.primary)?.label
  return jsxs('div', {
    className: 'uc-card',
    children: [
      big(t('weekLong'), w.week, num(w.week?.forecast) !== null ? t('forecast', Math.round(w.week.forecast)) : null),
      big(t('fiveLong'), w.five, reset !== null && reset > now ? t('resetIn', span(t, reset - now)) : null),
      jsxs('div', {
        className: 'uc-foot',
        children: [
          jsx('span', { children: [active && `${t('active')}: ${active}`, ...others].filter(Boolean).join(' · ') }),
          jsx('button', { type: 'button', className: 'uc-link', onClick: () => host.navigate(PAGE), children: `${t('page')} →` })
        ]
      })
    ]
  })
}

const okUrl = v => typeof v === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(v.trim())

/** The full Usagecast dashboard in the page; until this computer knows its address, a setup row + the summary. */
function UsagePage() {
  const t = usePluginI18n(ID)
  const { data } = useSummary()
  const [url, setUrl] = useState(() => api.storage.get('url', ''))
  const [draft, setDraft] = useState(null)
  const src = okUrl(url) ? url.trim() : okUrl(data?.dashboard_url) ? data.dashboard_url : ''
  if (src && draft === null) {
    return jsxs('div', {
      className: 'uc-frame',
      children: [
        jsxs('div', {
          className: 'uc-bar',
          children: [
            jsx('button', { type: 'button', className: 'uc-btn', onClick: () => setDraft(src), children: t('change') }),
            jsx('button', { type: 'button', className: 'uc-btn', onClick: () => openDashboard(src), children: `${t('openDashboard')} ↗` })
          ]
        }),
        jsx('iframe', { src, title: 'Usagecast', referrerPolicy: 'no-referrer' }, src)
      ]
    })
  }
  const value = draft ?? ''
  const save = e => {
    e.preventDefault()
    if (!okUrl(value)) return
    api.storage.set('url', value.trim())
    setUrl(value.trim())
    setDraft(null)
  }
  return jsx(SummaryPage, {
    setup: jsxs('form', {
      className: 'uc-setup',
      onSubmit: save,
      children: [
        jsx('label', { htmlFor: 'uc-url', children: t('urlLabel') }),
        jsx('div', { className: 'uc-muted', children: t('urlHint') }),
        jsx('input', { id: 'uc-url', className: 'uc-input', type: 'url', placeholder: 'https://', value, onChange: e => setDraft(e.target.value) }),
        value && !okUrl(value) && jsx('div', { className: 'uc-err', children: t('badUrl') }),
        jsx('div', { className: 'uc-actions', children: jsx('button', { type: 'submit', className: 'uc-btn', disabled: !okUrl(value), children: t('save') }) })
      ]
    })
  })
}

function SummaryPage({ setup }) {
  const t = usePluginI18n(ID)
  const { data, error } = useSummary()
  const w = windows(data)
  const jobs = Array.isArray(data?.jobs) ? data.jobs : []
  return jsxs('div', {
    className: 'uc-page',
    children: [
      jsx('h1', { children: t('title') }),
      setup,
      !data && jsx('div', { className: 'uc-muted', children: error ? `${t('down')} ${error.message || ''}` : t('loading') }),
      data &&
        jsxs('div', {
          className: 'uc-grid',
          children: [
            jsxs('section', {
              className: 'uc-panel',
              children: [
                jsx('h3', { children: t('allAccounts') }),
                jsxs('div', {
                  'data-tone': toneOf(w.week),
                  children: [jsxs('div', { className: 'uc-hero', children: [pct(w.week?.used), jsx('small', { children: t('ofWeek') })] }), verdict(t, w.week, true)]
                }),
                jsx(WindowBlock, { t, win: w.week, label: t('weekLong'), isWeek: true }),
                jsx(WindowBlock, { t, win: w.five, label: t('fiveLong') }),
                jsx(Accounts, { t, accounts: data.accounts })
              ]
            }),
            jsxs('section', {
              className: 'uc-panel',
              children: [
                jsx('h3', { children: t('thisWeek') }),
                jsxs('div', {
                  className: 'uc-kpis',
                  children: [
                    jsxs('div', { className: 'uc-kpi', children: [jsx('b', { children: money(data.week_cost_usd) }), jsx('span', { children: t('cost') })] }),
                    jsxs('div', { className: 'uc-kpi', children: [jsx('b', { children: num(data.agents) ?? '–' }), jsx('span', { children: t('agents') })] })
                  ]
                }),
                jsx('h3', { children: t('jobs') }),
                jobs.length
                  ? jsx('div', {
                      children: jobs.map((j, i) =>
                        jsxs(
                          'div',
                          {
                            className: 'uc-job',
                            children: [
                              jsx('span', { className: 'uc-name', children: String(j.name ?? '?') }),
                              jsx(Bar, { win: { used: j.pct }, mini: true }),
                              jsx('span', { children: num(j.pct) === null ? '' : pct(j.pct) })
                            ]
                          },
                          `${j.name}-${i}`
                        )
                      )
                    })
                  : jsx('div', { className: 'uc-muted', children: t('noJobs') }),
                data.dashboard_url &&
                  jsx('div', { className: 'uc-actions', children: jsx('button', { type: 'button', className: 'uc-btn', onClick: () => openDashboard(data.dashboard_url), children: `${t('openDashboard')} ↗` }) })
              ]
            })
          ]
        })
    ]
  })
}

export default {
  id: ID,
  name: 'Usagecast',
  description: 'Plan usage in the title bar, a ::usage chat card and a usage page.',
  register(ctx) {
    api = ctx
    ctx.i18n.register(STRINGS)
    const style = document.createElement('style')
    style.dataset.plugin = ID
    style.textContent = CSS
    document.head.appendChild(style)
    ctx.onDispose(() => style.remove())

    // The status bar, not the title bar: the redesign parks plugin title bar slots out of sight.
    ctx.register({ id: 'chip', area: STATUSBAR_AREAS.right, order: 10, render: () => jsx(UsageChip, {}) })
    ctx.register({ id: 'card', area: TRANSCRIPT_DIRECTIVE_AREA, data: { name: 'usage', render: () => jsx(UsageCard, {}) } })
    ctx.register({ id: 'page', area: ROUTES_AREA, data: { path: PAGE }, render: () => jsx(UsagePage, {}) })
    ctx.register({ id: 'nav', area: SIDEBAR_NAV_AREA, data: { path: PAGE, label: 'Usage', codicon: 'dashboard' } })
  }
}
