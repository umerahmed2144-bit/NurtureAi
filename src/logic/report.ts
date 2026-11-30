import type { Child, DevelopmentArea, Observation, SupportPlan, WeeklyReport } from '../data/types'
import { referralSignal } from './patterns'
import type { Lang } from '../data/strings'
import { tr } from '../i18n'

const DAY = 86400000
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

// A report needs enough check-ins to compare; until then the screen says how many are left.
export const REPORT_MIN = 4

// Assemble the plain-language weekly report from the same underlying data.
export function buildWeeklyReport(
  child: Child,
  areas: DevelopmentArea[],
  observations: Observation[],
  lang: Lang = 'en',
  plan: SupportPlan | null = null,
): WeeklyReport {
  if (plan) return buildSupportReport(child, plan, lang)

  const T = (en: string, vars?: Record<string, string | number>) => tr(lang, en, vars)
  const name = T(child.name)
  const sorted = [...observations].sort((a, b) => a.date.localeCompare(b.date))
  const half = Math.floor(sorted.length / 2) || 1
  const early = sorted.slice(0, half)
  const late = sorted.slice(half)

  const readEarly = avg(early.map((o) => o.readingMinutes))
  const readLate = avg(late.map((o) => o.readingMinutes))
  const readDelta = readLate - readEarly
  const readPct = readEarly ? Math.round((readDelta / readEarly) * 100) : 0

  const screenLate = avg(late.map((o) => o.screenHours))
  const screenEarly = avg(early.map((o) => o.screenHours))
  const screenDelta = screenLate - screenEarly

  const wins: string[] = []
  const watch: string[] = []
  const area = (key: string) => areas.find((a) => a.key === key && a.measured)

  const reading = area('reading')
  if (reading && reading.trend === 'up')
    wins.push(readPct > 0 ? T('Reading practice is up about {n}% over the period.', { n: readPct }) : T('Reading practice is up over the period.'))
  if (area('language')?.status === 'strong') wins.push(T('Language stays a clear strength.'))
  const social = area('social')
  if (social && (social.status === 'strong' || social.status === 'developing'))
    wins.push(T('Mood and social engagement have been positive.'))

  if (reading && reading.status !== 'strong')
    watch.push(T('Independent reading is still growing, keep the short daily sessions going.'))
  const attention = area('attention')
  if (attention && (attention.status === 'monitor' || attention.status === 'attention'))
    watch.push(T('Focus varies from task to task; short timed rounds can help.'))
  const screen = area('screen_habits')
  if (screen && screen.status !== 'strong')
    watch.push(screenDelta < 0 ? T('Screen time is on the higher side but trending down.') : T('Screen time is on the higher side.'))

  if (!wins.length) wins.push(T('Steady, consistent check-ins, that itself builds the picture.'))
  if (!watch.length) watch.push(T('Nothing pressing to watch this week.'))

  const ref = referralSignal(areas, observations, lang)
  const headline =
    readDelta > 1
      ? T('{name} kept building steady habits this period, reading is moving in the right direction.', { name })
      : readDelta < -1
        ? T('{name} read a little less this period. Short, fun sessions can bring it back.', { name })
        : T('{name} kept a steady rhythm this period.', { name })

  return {
    childName: child.name,
    rangeLabel: rangeLabel(sorted, lang),
    headline,
    wins,
    watch,
    focusNext: T('Pick one activity made for {name}, and log a quick check-in a few times this week.', { name }),
    metrics: [
      {
        label: T('Avg reading / day'),
        value: T('{n} min', { n: Math.round(readLate) }),
        delta: T('{n} min', { n: `${readDelta >= 0 ? '+' : ''}${Math.round(readDelta)}` }),
        positive: readDelta >= 0,
      },
      {
        label: T('Focused sessions'),
        value: `${late.filter((o) => o.focus === 'good').length}/${late.length || 1}`,
        delta: T('latest check-ins'),
        positive: true,
      },
      {
        label: T('Avg screen / day'),
        value: T('{n} h', { n: screenLate.toFixed(1) }),
        delta: T('{n} h', { n: `${screenDelta <= 0 ? '' : '+'}${screenDelta.toFixed(1)}` }),
        positive: screenDelta <= 0,
      },
      {
        label: T('Check-ins logged'),
        value: `${observations.length}`,
        delta: T('total'),
        positive: true,
      },
    ],
    referral: ref.triggered ? ref.message : undefined,
  }
}

// Special-needs mode: goals against the child's own start, and what helped. No norms, no labels.
function buildSupportReport(child: Child, plan: SupportPlan, lang: Lang): WeeklyReport {
  const T = (en: string, vars?: Record<string, string | number>) => tr(lang, en, vars)
  const name = T(child.name)
  const age = (iso: string) => (Date.now() - new Date(iso).getTime()) / DAY
  const practised = plan.goals.reduce((n, g) => n + g.days.filter(Boolean).length, 0)
  const ahead = plan.goals.filter((g) => g.current > g.baseline)
  const hardNow = plan.triggers.filter((x) => age(x.date) < 7).length
  const hardBefore = plan.triggers.filter((x) => age(x.date) >= 7 && age(x.date) < 14).length
  const count = new Map<string, number>()
  plan.triggers.forEach((x) => count.set(x.helped, (count.get(x.helped) ?? 0) + 1))
  const helped = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
  const least = [...plan.goals].sort((a, b) => a.days.filter(Boolean).length - b.days.filter(Boolean).length)[0]

  const wins = ahead.map((g) => T('{goal}: from {a} to {b} of {n}', { goal: T(g.text), a: g.baseline, b: g.current, n: g.target }))
  if (!wins.length) wins.push(T('The plan is set up. Every practice from today counts.'))
  const watch = [T('Hard moments: {a} this week, {b} the week before.', { a: hardNow, b: hardBefore })]
  if (helped) watch.push(T('What helped most: {h}.', { h: T(helped) }))

  return {
    childName: child.name,
    rangeLabel: T('This week'),
    headline: T('{name}, compared only with {name}.', { name }),
    wins,
    watch,
    focusNext: least ? T('Give a little practice to: {goal}', { goal: T(least.text) }) : T('Add one small goal to begin.'),
    metrics: [
      { label: T('Goals moving forward'), value: `${ahead.length}/${plan.goals.length}`, delta: T('since the start'), positive: true },
      { label: T('Practice this week'), value: `${practised}`, delta: T('times'), positive: true },
    ],
  }
}

function rangeLabel(obs: Observation[], lang: Lang): string {
  if (!obs.length) return tr(lang, 'This week')
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short' })
  return `${fmt(obs[0].date)} – ${fmt(obs[obs.length - 1].date)}`
}
