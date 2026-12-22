/**
 * Usagecast for Hermes Desktop: status bar chip + popover, pet messages, ::usage chat card and the
 * whole dashboard as a page, all in the app's own look (core page classes, SDK components, core tokens).
 * Data comes from this package's backend half (dashboard/plugin_api.py), which forwards Usagecast's
 * summary, its read-only pages and its stylesheet, so the app never needs its own route to Usagecast.
 *
 * Plain ESM, loaded uncompiled: UI is jsx() calls. Only @hermes/plugin-sdk and react resolve.
 */
import {
  Badge,
  Button,
  Codicon,
  ErrorState,
  host,
  Loader,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  STATUSBAR_AREAS,
  StatusDot,
  TRANSCRIPT_DIRECTIVE_AREA,
  useI18n,
  usePluginI18n,
  useQuery,
  useQueryClient
} from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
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
    used: v => `${v} used`,
    resetIn: v => `resets in ${v}`,
    onTrack: 'On track',
    tight: 'Tight',
    limit: 'Limit reached',
    tooFast: 'Too fast',
    forecast: v => `forecast ${v} %`,
    active: 'active',
    page: 'Usage',
    openDashboard: 'Open Usagecast',
    down: 'Usagecast is not reachable.',
    loading: 'Reading usage…',
    read: v => `read ${v} ago`,
    title: 'Usage',
    plan: 'Plan allowance',
    back: 'Back',
    chip: 'Usage (Usagecast)',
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
    used: v => `${v} verbraucht`,
    resetIn: v => `setzt in ${v} zurück`,
    onTrack: 'Im Plan',
    tight: 'Knapp',
    limit: 'Limit erreicht',
    tooFast: 'Zu schnell',
    forecast: v => `Prognose ${v} %`,
    active: 'aktiv',
    page: 'Usage',
    openDashboard: 'Usagecast öffnen',
    down: 'Usagecast ist nicht erreichbar.',
    loading: 'Lese Usage…',
    read: v => `gelesen vor ${v}`,
    title: 'Usage',
    plan: 'Tarif-Kontingent',
    back: 'Zurück',
    chip: 'Usage (Usagecast)',
    petCross: (w, p) => `${w} bei ${p} %.`,
    petLimit: w => `${w} ist voll.`,
    petSwitch: a => `Läuft jetzt auf ${a}.`,
    d: v => `${v} T`,
    h: v => `${v} h`,
    m: v => `${v} min`,
    s: v => `${v} s`
  }
}

// Theme vars only; orange/red are the app's own status inks. The page itself wears core's redesign
// classes (portal-page-header, portal-section, portal-card); the last block is the classic-shell fallback.
const CSS = `
.uc-chip{display:inline-flex;align-items:center;gap:8px;height:22px;padding:0 8px;border:0;border-radius:4px;background:none;
  color:var(--ui-text-secondary);font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer;-webkit-app-region:no-drag}
.uc-chip:hover,.uc-chip[data-state=open]{background:var(--ui-control-hover-background)}
.uc-chip:focus-visible{outline:2px solid var(--ui-accent);outline-offset:1px}
.uc-m{display:inline-flex;align-items:center;gap:5px}
.uc-k{color:var(--ui-text-quaternary)}
.uc-sep{width:1px;height:12px;background:var(--ui-stroke-secondary)}
.uc-track{position:relative;display:block;height:6px;border-radius:999px;background:var(--ui-stroke-tertiary)}
.uc-mini{width:26px;height:4px}
.uc-fill{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:var(--ui-text-tertiary)}
.uc-fc{position:absolute;top:0;bottom:0;border-radius:inherit;background:repeating-linear-gradient(90deg,var(--ui-stroke-primary) 0 3px,transparent 3px 6px)}
.uc-now{position:absolute;top:-3px;width:2px;height:12px;border-radius:1px;background:var(--ui-text-tertiary)}
[data-tone=tight] .uc-fill{background:var(--ui-orange)} [data-tone=limit] .uc-fill{background:var(--ui-red)}
[data-tone=tight] .uc-v{color:var(--ui-orange)} [data-tone=limit] .uc-v{color:var(--ui-red)}
.uc-pop{display:flex;flex-direction:column;gap:12px;padding:4px;font-size:12px;color:var(--ui-text-secondary)}
.uc-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.uc-head b{font-weight:500;color:var(--ui-text-primary)}
.uc-head em{font-style:normal;font-size:11px;color:var(--ui-text-tertiary)}
.uc-sect{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--ui-stroke-tertiary);padding-top:8px}
.uc-win{display:flex;flex-direction:column;gap:6px}
.uc-line{display:flex;justify-content:space-between;align-items:baseline;gap:8px;min-width:0}
.uc-line>span:first-child{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.uc-r{flex:none;color:var(--ui-text-primary);font-variant-numeric:tabular-nums}
.uc-r i{font-style:normal;color:var(--ui-text-tertiary)}
.uc-verdict{font-size:11px;color:var(--ui-text-tertiary)}
.uc-verdict b{font-weight:500;color:var(--ui-text-secondary)}
[data-tone=tight] .uc-verdict b{color:var(--ui-orange)} [data-tone=limit] .uc-verdict b{color:var(--ui-red)}
.uc-name{display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.uc-muted{color:var(--ui-text-tertiary)}
.uc-actions{display:flex;gap:6px}
.uc-card{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:4px 0;padding:14px 16px;border-radius:var(--portal-radius-settings-card,8px);
  background:var(--ui-bg-card);color:var(--ui-text-secondary);font-size:12px}
.uc-lb{color:var(--ui-text-tertiary);margin-bottom:4px}
.uc-big{font-size:26px;font-weight:300;line-height:1.1;color:var(--ui-text-primary);font-variant-numeric:tabular-nums}
.uc-big small{margin-left:6px;font-size:12px;font-weight:400;color:var(--ui-text-tertiary)}
.uc-foot{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:10px;border-top:1px solid var(--ui-stroke-tertiary);color:var(--ui-text-tertiary)}
.uc-page{position:relative;display:flex;flex-direction:column;height:100%;min-width:0;overflow:hidden}
.uc-stage{flex:1;min-height:0;display:flex;flex-direction:column;gap:28px;padding-block:var(--portal-page-top,28px) var(--portal-page-end-space,40px)}
.uc-state{display:grid;place-items:center;flex:1;min-height:200px}
.uc-stage{gap:20px}
.uc-bar{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px}
.uc-host{display:block;min-width:0;transition:opacity .15s}
.uc-host[data-busy]{opacity:.55}
:root:not([data-shell=portal]) .uc-stage{padding:28px 36px 40px;max-width:760px}
:root:not([data-shell=portal]) .uc-page h1{margin:0;font-size:24px;font-weight:400;color:var(--ui-text-primary)}
:root:not([data-shell=portal]) .uc-page .portal-page-header-description{margin-top:6px;color:var(--ui-text-tertiary)}
:root:not([data-shell=portal]) .uc-page .portal-page-header-title{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px}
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

/** Core's allowance wording: "45 % used · resets in 2 h", the reset in the quiet ink. */
function usedLine(t, win) {
  const now = Date.now() / 1000
  const reset = num(win?.resets_at)
  return jsxs('span', {
    className: 'uc-r',
    children: [t('used', pct(win?.used)), reset !== null && reset > now && jsx('i', { children: ` · ${t('resetIn', span(t, reset - now))}` })]
  })
}

function WindowBlock({ t, win, label, isWeek }) {
  return jsxs('div', {
    className: 'uc-win',
    'data-tone': toneOf(win),
    children: [jsxs('div', { className: 'uc-line', children: [jsx('span', { children: label }), usedLine(t, win)] }), jsx(Bar, { win }), verdict(t, win, isWeek)]
  })
}

function AccountLine({ t, a }) {
  return jsxs('div', {
    className: 'uc-line',
    children: [
      jsxs('span', {
        className: 'uc-name',
        children: [
          jsx(StatusDot, { tone: a.primary ? 'good' : 'muted' }),
          String(a.label ?? '?'),
          a.primary && jsx(Badge, { size: 'xs', variant: 'muted', children: t('active') })
        ]
      }),
      jsx('span', { className: 'uc-r', children: `${t('five')} ${pct(a.five_hour)} · ${t('week')} ${pct(a.seven_day)}` })
    ]
  })
}

const manyAccounts = data => (Array.isArray(data?.accounts) && data.accounts.length > 1 ? data.accounts : null)

function openDashboard(url) {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) void api.os.openExternal(url)
}

function OpenButton({ t, url, size = 'sm' }) {
  if (!url) return null
  return jsxs(Button, { size, variant: 'outline', onClick: () => openDashboard(url), children: [t('openDashboard'), jsx(Codicon, { name: 'link-external', size: '0.75rem' })] })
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
  const tones = [toneOf(w.five), toneOf(w.week)]
  const tone = tones.includes('limit') ? 'limit' : tones.includes('tight') ? 'tight' : 'ok'
  const accounts = manyAccounts(data)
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
        style: { width: 300 },
        children: jsxs('div', {
          className: 'uc-pop',
          children: [
            jsxs('div', {
              className: 'uc-head',
              children: [jsx('b', { children: t('plan') }), dataUpdatedAt ? jsx('em', { children: t('read', span(t, (Date.now() - dataUpdatedAt) / 1000)) }) : null]
            }),
            !data && jsx('div', { className: 'uc-muted', children: error ? t('down') : t('loading') }),
            data && jsx(WindowBlock, { t, win: w.five, label: t('fiveLong') }),
            data && jsx(WindowBlock, { t, win: w.week, label: t('weekLong'), isWeek: true }),
            accounts && jsx('div', { className: 'uc-sect', children: accounts.map((a, i) => jsx(AccountLine, { t, a }, `${a.label}-${i}`)) }),
            jsx('div', {
              className: 'uc-sect',
              children: jsxs('div', {
                className: 'uc-actions',
                children: [
                  jsx(Button, { size: 'xs', variant: 'ghost', onClick: () => host.navigate(PAGE), children: t('page') }),
                  jsx(OpenButton, { t, url: data?.dashboard_url, size: 'xs' })
                ]
              })
            })
          ]
        })
      })
    ]
  })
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
          jsxs(Button, { size: 'micro', variant: 'ghost', onClick: () => host.navigate(PAGE), children: [t('page'), jsx(Codicon, { name: 'arrow-right', size: '0.75rem' })] })
        ]
      })
    ]
  })
}

// The read-only dashboard pages; same list as READ_PAGES in dashboard/plugin_api.py. Everything else opens outside.
const READ_PAGES = /^\/(|history|details|sessions|projects|s\/[^/]+)$/
const BASE = 'http://usagecast.invalid' // resolves the dashboard's relative links

// Usagecast's own stylesheet runs in the page's shadow root; these tokens put it in the app's colours, type and radii.
// Its viewport media queries become container queries, because the page is narrower than the window.
const EMBED_CSS = `
:host{display:block;container:uc/inline-size;color-scheme:inherit;
  --bg:transparent;--side:transparent;--card:var(--ui-bg-card);--raise:var(--ui-bg-elevated,var(--ui-bg-card));
  --line:var(--ui-stroke-tertiary);--line2:var(--ui-stroke-secondary);--soft:var(--ui-stroke-secondary);
  --ink:var(--ui-text-primary);--ink2:var(--ui-text-secondary);--mute:var(--ui-text-tertiary);--faint:var(--ui-text-quaternary);
  --acc:var(--ui-accent);--acc-ink:var(--ui-accent);--wash:color-mix(in srgb,var(--ui-accent) 12%,transparent);
  --track:var(--ui-stroke-tertiary);--fill:var(--ui-text-quaternary);--tint:var(--ui-bg-tertiary);--seg:var(--ui-bg-tertiary);
  --c0:var(--ui-accent);--c1:color-mix(in srgb,var(--ui-accent) 50%,transparent);--c2:var(--ui-text-tertiary);
  --c3:var(--ui-text-secondary);--c4:var(--ui-stroke-primary);--c5:var(--ui-stroke-secondary);
  --h0:var(--ui-stroke-tertiary);--h1:color-mix(in srgb,var(--ui-accent) 25%,transparent);--h2:color-mix(in srgb,var(--ui-accent) 50%,transparent);
  --h3:color-mix(in srgb,var(--ui-accent) 75%,transparent);--h4:var(--ui-accent);
  --shc:transparent;--r:var(--portal-radius-settings-card,8px);
  --sans:var(--font-sans,system-ui,sans-serif);--display:var(--font-sans,system-ui,sans-serif);--mono:var(--font-mono,ui-monospace,monospace)}
main.uc-embed{display:block;width:auto;max-width:none;padding:0;font:var(--portal-type-ui-size,13px)/1.5 var(--sans);color:var(--ink2)}
main.uc-embed>:first-child{margin-top:0}
h2{font-size:13px}
.sec>h2{font-size:15px}
.chips a.on,.btn.primary{color:var(--background,Canvas)}
`

const toText = html => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.trim()

/** Usagecast escapes what it prints; this is the second lock before its HTML goes live in the app. */
function clean(html) {
  const tpl = document.createElement('template')
  tpl.innerHTML = html // safe: template content is inert (nothing runs or loads) and is cleaned below before it goes live
  // job pictures (/job/<name>.img) live on Usagecast and would resolve against the app: dropped
  tpl.content.querySelectorAll('script,style,link,meta,base,iframe,object,embed,frame,animate,set,img[src^="/"]').forEach(n => n.remove())
  for (const el of tpl.content.querySelectorAll('*')) {
    for (const { name, value } of [...el.attributes]) {
      const bad = /^on/i.test(name) || (/(^|:)(href|src|action|formaction)$/i.test(name) && /^\s*(javascript|data|vbscript):/i.test(value))
      if (bad) el.removeAttribute(name)
    }
  }
  return tpl.content
}

// Pages stay in memory for a while: a page seen or prefetched in the last minute opens from there, older ones show
// at once and refresh in the background.
const pageQuery = (u, lang) => ({
  queryKey: [ID, 'page', u, lang],
  queryFn: () => api.rest(`/page?${new URLSearchParams({ u, lang })}`, { timeoutMs: 65000 }),
  staleTime: 60_000,
  gcTime: 30 * 60_000
})

function usePage(u, lang) {
  return useQuery({
    ...pageQuery(u, lang),
    refetchInterval: 60_000,
    placeholderData: prev => prev, // keep the old page up while the next one loads
    retry: 1
  })
}

function useStyle() {
  return useQuery({ queryKey: [ID, 'style'], queryFn: () => api.rest('/style', { timeoutMs: 8000 }), staleTime: Infinity, retry: 1 })
}

/** The page body in a shadow root, so Usagecast's stylesheet and the app's never touch. */
function Embedded({ css, html, busy, onGo }) {
  const ref = useRef(null)
  const go = useRef(onGo)
  go.current = onGo

  useEffect(() => {
    const root = ref.current.shadowRoot || ref.current.attachShadow({ mode: 'open' })
    const open = [...root.querySelectorAll('details')].map(d => d.open) // the minute refresh keeps folds as they were
    const style = document.createElement('style')
    style.textContent = String(css).replaceAll(':root', ':host').replace(/@media \((max|min)-width/g, '@container uc ($1-width') + EMBED_CSS
    const main = document.createElement('main')
    main.className = 'uc-embed'
    main.append(clean(html))
    root.replaceChildren(style, main)
    const folds = root.querySelectorAll('details')
    if (folds.length === open.length) folds.forEach((d, i) => (d.open = open[i]))
    const chart = [...root.querySelectorAll('input[name=chart]')].find(r => r.value === api.storage.get('chart', ''))
    if (chart) chart.checked = true
  }, [css, html])

  useEffect(() => {
    const root = ref.current.shadowRoot || ref.current.attachShadow({ mode: 'open' })
    const click = e => {
      const a = e.composedPath().find(n => n.tagName === 'A' && n.hasAttribute('href'))
      if (!a || e.defaultPrevented || e.button !== 0) return
      e.preventDefault() // never let a dashboard link move the app itself
      const href = a.getAttribute('href')
      if (href.startsWith('#')) root.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ block: 'start' })
      else go.current(href)
    }
    const submit = e => {
      e.preventDefault()
      const f = e.target
      if ((f.method || 'get').toLowerCase() !== 'get') return
      const q = new URLSearchParams(new FormData(f)).toString()
      go.current(`${f.getAttribute('action') || '/'}${q ? `?${q}` : ''}`)
    }
    const change = e => e.target.name === 'chart' && api.storage.set('chart', e.target.value)
    root.addEventListener('click', click)
    root.addEventListener('change', change)
    root.addEventListener('submit', submit)
    return () => {
      root.removeEventListener('click', click)
      root.removeEventListener('change', change)
      root.removeEventListener('submit', submit)
    }
  }, [])

  return jsx('div', { ref, className: 'uc-host', 'data-busy': busy ? '' : undefined })
}

/** The whole dashboard inside the app: core page header, core segmented controls for page and period, Usagecast's content. */
function UsagePage() {
  const t = usePluginI18n(ID)
  const { locale } = useI18n()
  const [u, setU] = useState('/')
  const [trail, setTrail] = useState([])
  const lang = String(locale || 'en').slice(0, 2)
  const { data, error, isPlaceholderData } = usePage(u, lang)
  const style = useStyle()
  const dashboard = useSummary().data?.dashboard_url
  const outside = path => dashboard && openDashboard(dashboard.replace(/\/$/, '') + path)
  const scrollTop = () => document.querySelector('.uc-stage')?.scrollTo({ top: 0 })

  const go = href => {
    const url = new URL(href, `${BASE}${u}`)
    if (url.origin !== BASE) return openDashboard(url.href)
    const next = url.pathname + url.search
    if (!READ_PAGES.test(decodeURIComponent(url.pathname))) return outside(next) // settings, wrapped: Usagecast's own
    if (next === u) return
    setTrail(tr => [...tr.slice(-30), u])
    setU(next)
    scrollTop()
  }
  const back = () => {
    setU(trail.at(-1) ?? '/')
    setTrail(tr => tr.slice(0, -1))
    scrollTop()
  }
  const periodTo = k => {
    const url = new URL(u, BASE)
    url.searchParams.set('p', k)
    return url.pathname + url.search
  }
  const p = data?.p
  const navTo = href => (p ? `${href}?p=${encodeURIComponent(p)}` : href)
  const nav = Array.isArray(data?.nav) ? data.nav : []
  const periods = Array.isArray(data?.periods) ? data.periods : []
  const ready = data && typeof data.body === 'string' && style.data?.css

  // Once a page is in, fetch its neighbours (the other pages in this period, this page in the other periods) in the
  // background, so a switch opens from memory instead of waiting on the round trip through the gateway.
  const queryClient = useQueryClient()
  const shown = data && !isPlaceholderData ? `${u} ${p} ${lang}` : ''
  useEffect(() => {
    if (!shown) return
    const next = new Set([...nav.map(([href]) => navTo(href)), ...periods.map(([k]) => periodTo(k))].map(h => new URL(h, BASE)).map(x => x.pathname + x.search))
    next.delete(u)
    for (const n of next) queryClient.prefetchQuery(pageQuery(n, lang))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown])

  return jsx('section', {
    className: 'uc-page',
    'data-page-surface': '',
    'aria-label': t('title'),
    children: jsxs('div', {
      className: 'uc-stage page-stage',
      'data-scrolls': '',
      children: [
        jsx('header', {
          className: 'portal-page-header',
          children: jsx('div', {
            className: 'portal-page-header-block',
            children: jsxs('div', {
              className: 'portal-page-header-title',
              children: [
                jsx('h1', { children: data ? toText(data.title) : t('title') }),
                data?.sub && jsx('div', { className: 'portal-page-header-description', children: toText(data.sub) }),
                jsxs('div', {
                  className: 'portal-page-header-actions',
                  children: [
                    trail.length > 0 &&
                      jsxs(Button, { size: 'sm', variant: 'ghost', onClick: back, children: [jsx(Codicon, { name: 'arrow-left', size: '0.75rem' }), t('back')] }),
                    dashboard && jsx(OpenButton, { t, url: dashboard.replace(/\/$/, '') + u })
                  ]
                })
              ]
            })
          })
        }),
        nav.length > 0 &&
          jsxs('div', {
            className: 'uc-bar',
            children: [
              jsx(SegmentedControl, {
                sizing: 'content',
                value: data.active,
                options: nav.map(([id, label]) => ({ id, label })),
                onChange: href => go(navTo(href))
              }),
              periods.length > 0 && jsx(SegmentedControl, { sizing: 'content', value: p, options: periods.map(([id, label]) => ({ id, label })), onChange: k => go(periodTo(k)) })
            ]
          }),
        !ready &&
          jsx('div', {
            className: 'uc-state',
            children:
              error || style.error
                ? jsx(ErrorState, { title: t('down'), description: (error || style.error).message })
                : jsx(Loader, { label: t('loading') })
          }),
        ready && jsx(Embedded, { css: style.data.css, html: data.body, busy: isPlaceholderData, onGo: go })
      ]
    })
  })
}

export default {
  id: ID,
  name: 'Usagecast',
  description: 'Plan allowance in the status bar, a ::usage chat card and the whole Usagecast dashboard as a page.',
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
    ctx.register({ id: 'nav', area: SIDEBAR_NAV_AREA, data: { path: PAGE, label: 'Usage', codicon: 'pulse' } })
  }
}
