import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useDemo } from '../../store/useDemoStore'
import { ScreenHeader } from '../../components/ScreenHeader'
import { EmptyState } from '../../components/EmptyState'
import { accentVars, Card, SectionTitle } from '../../components/ui'
import { useT } from '../../components/lang'
import { BEFORE_OPTS, HELPED_OPTS, ROUTINES, WHAT_OPTS } from '../../data/classroom'
import { shareText } from '../../logic/share'
import type { TriggerLog } from '../../data/types'

const DAY = 86400000

function mostCommon<T extends string>(xs: T[]): [T | undefined, number] {
  const m = new Map<T, number>()
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1))
  let best: T | undefined
  let n = 0
  m.forEach((v, k) => { if (v > n) { best = k; n = v } })
  return [best, n]
}

function Chips({ options, value, onPick, accent }: { options: readonly string[]; value: string; onPick: (v: string) => void; accent: string }) {
  const { t } = useT()
  const { color, soft } = accentVars(accent)
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onPick(o)}
          className="rounded-full border-2 px-3 py-1.5 text-[12px] font-bold"
          style={{ borderColor: value === o ? color : 'var(--color-line)', background: value === o ? soft : 'var(--color-surface)', color: value === o ? color : 'var(--color-ink-soft)' }}
        >
          {t(o)}
        </button>
      ))}
    </div>
  )
}

export function SupportPlan() {
  const navigate = useNavigate()
  const { activeChild, activePlan, updateGoal, addTrigger, largeText, setLargeText } = useDemo()
  const { t, lang } = useT()
  const [routineKey, setRoutineKey] = useState(ROUTINES[0].key)
  const [logOpen, setLogOpen] = useState(false)
  const [draft, setDraft] = useState({ before: '', what: '', helped: '' })
  const [report, setReport] = useState(false)
  const [msg, setMsg] = useState('')
  const [speak, setSpeak] = useState('')

  if (!activeChild) return <EmptyState title={t('No child selected')} body={t('Choose or create a child profile to see this.')} />
  if (!activePlan)
    return (
      <EmptyState
        title={t('No support plan')}
        body={t('Special-needs mode is for children with a diagnosis or who are being assessed. You can switch it on in the child’s profile.')}
        action={<button onClick={() => navigate('/app/profiles/new')} className="rounded-full bg-[var(--color-ink)] px-6 py-3 text-sm font-bold text-white">{t('Create a profile →')}</button>}
      />
    )

  const name = t(activeChild.name)
  const big = largeText
  const fs = (n: number) => `${big ? Math.round(n * 1.25) : n}px`
  const routine = ROUTINES.find((r) => r.key === routineKey) ?? ROUTINES[0]
  const plan = activePlan
  const daysPractised = plan.goals.reduce((s, g) => s + g.days.filter(Boolean).length, 0)
  const recent = plan.triggers.filter((x) => Date.now() - new Date(x.date).getTime() < 7 * DAY).length
  const earlier = plan.triggers.filter((x) => { const a = Date.now() - new Date(x.date).getTime(); return a >= 7 * DAY && a < 14 * DAY }).length
  const [topBefore, nBefore] = mostCommon(plan.triggers.map((x) => x.before))
  const [topHelped, nHelped] = mostCommon(plan.triggers.map((x) => x.helped))

  const readAloud = () => {
    const synth = window.speechSynthesis
    const want = lang === 'ur' ? 'ur' : 'en'
    const voice = synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith(want))
    // Roman Urdu read by an English voice is gibberish, so it is not attempted.
    if (!synth || lang === 'roman' || !voice) return setSpeak(t('This device has no voice for this language. Read it together instead.'))
    setSpeak('')
    const u = new SpeechSynthesisUtterance(routine.story.map((x) => t(x)).join(' '))
    u.voice = voice
    u.lang = voice.lang
    u.rate = 0.85
    synth.cancel()
    synth.speak(u)
  }

  const shareNote = async () => {
    const lines = [
      t('{name}: this week at home', { name }),
      t('Practised goals on {n} of {total} possible days.', { n: daysPractised, total: plan.goals.length * 7 }),
      ...plan.goals.map((g) => `${t(g.text)}: ${t('{a} → {b} of {n}', { a: g.baseline, b: g.current, n: g.target })}`),
      t('Hard moments: {a} this week, {b} the week before.', { a: recent, b: earlier }),
      ...(topHelped ? [t('What helped most: {h}.', { h: t(topHelped) })] : []),
    ]
    setMsg((await shareText(lines.join('\n'))) ? t('Note ready to send') : t('Could not share on this device'))
  }

  const saveLog = () => {
    const log: TriggerLog = { id: `t-${Date.now()}`, date: new Date().toISOString(), ...draft }
    addTrigger(activeChild.id, log)
    setDraft({ before: '', what: '', helped: '' })
    setLogOpen(false)
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <ScreenHeader
        title={t('{name}’s support plan', { name })}
        subtitle={t('Progress against {name}’s own starting point', { name })}
        right={
          <button
            onClick={() => setLargeText(!big)}
            className="flex h-10 items-center justify-center rounded-full px-3 text-[13px] font-extrabold shadow-[var(--shadow-card)]"
            style={{ background: big ? 'var(--color-ink)' : 'var(--color-surface)', color: big ? '#fff' : 'var(--color-ink)' }}
            aria-pressed={big}
            title={t('Larger text')}
          >
            A<span className="text-[17px]">A</span>
          </button>
        }
      />

      {/* who said what: needs come from the parent and professionals */}
      <div className="px-5">
        <div className="rounded-2xl p-4" style={{ background: 'var(--color-sky-soft)' }}>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {plan.needs.map((n) => (
              <span key={n} className="rounded-full bg-white px-3 py-1 text-[12px] font-bold" style={{ color: 'var(--color-sky)' }}>{t(n)}</span>
            ))}
          </div>
          <p className="font-semibold leading-snug text-[var(--color-ink-soft)]" style={{ fontSize: fs(12) }}>
            {t('Shared by you and {name}’s professionals. NurtureAI never diagnoses, and never compares {name} with other children.', { name })}
          </p>
          {plan.therapist && <p className="mt-1 font-bold" style={{ fontSize: fs(12), color: 'var(--color-sky)' }}>🤝 {t('Working with {who}', { who: t(plan.therapist) })}</p>}
        </div>
      </div>

      {/* 1. therapy goals */}
      <div className="px-5">
        <SectionTitle>{t('Therapy goals at home')}</SectionTitle>
        <div className="flex flex-col gap-3">
          {plan.goals.map((g) => {
            const today = g.days[g.days.length - 1]
            const pct = (v: number) => `${(v / g.target) * 100}%`
            return (
              <Card key={g.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{g.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug" style={{ fontSize: fs(15) }}>{t(g.text)}</p>
                    <p className="font-semibold text-[var(--color-muted)]" style={{ fontSize: fs(11) }}>{t('Set by {who}', { who: t(g.from) })}</p>
                  </div>
                </div>
                {/* own-baseline progress */}
                <div className="relative mt-3 h-3 rounded-full bg-[var(--color-line)]">
                  <div className="absolute inset-y-0 start-0 rounded-full" style={{ width: pct(g.current), background: 'var(--color-sky)' }} />
                  <div className="absolute -top-1 h-5 w-1 rounded bg-[var(--color-ink-soft)]" style={{ insetInlineStart: pct(g.baseline) }} title={t('Starting point')} />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-semibold text-[var(--color-muted)]" style={{ fontSize: fs(11) }}>
                  <span>{t('Started at {a} of {n}', { a: g.baseline, n: g.target })}</span>
                  <span className="font-extrabold" style={{ color: 'var(--color-sky)' }}>{t('Now {a} of {n}', { a: g.current, n: g.target })}</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex gap-1" title={t('Last 7 days')}>
                    {g.days.map((d, i) => (
                      <span key={i} className="h-3 w-3 rounded-full" style={{ background: d ? 'var(--color-grass)' : 'var(--color-line)' }} />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateGoal(activeChild.id, g.id, { current: Math.max(0, g.current - 1) })}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-canvas)] font-bold"
                      aria-label={t('Less')}
                    >−</button>
                    <button
                      onClick={() => updateGoal(activeChild.id, g.id, { current: Math.min(g.target, g.current + 1) })}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-canvas)] font-bold"
                      aria-label={t('More')}
                    >+</button>
                    <button
                      onClick={() => updateGoal(activeChild.id, g.id, { days: [...g.days.slice(0, -1), !today] })}
                      className="rounded-full px-3 py-1.5 font-bold"
                      style={{ fontSize: fs(12), background: today ? 'var(--color-grass)' : 'var(--color-grass-soft)', color: today ? '#fff' : 'var(--color-grass)' }}
                    >
                      {today ? t('✓ Practised today') : t('Practised today?')}
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>

      {/* 2. visual schedule + social story */}
      <div className="px-5">
        <SectionTitle>{t('Picture schedule and story')}</SectionTitle>
        <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
          {ROUTINES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRoutineKey(r.key)}
              className="shrink-0 rounded-full px-3.5 py-2 text-[13px] font-bold"
              style={{ background: routineKey === r.key ? 'var(--color-mango)' : 'var(--color-surface)', color: routineKey === r.key ? '#fff' : 'var(--color-ink-soft)', boxShadow: 'var(--shadow-card)' }}
            >
              {r.emoji} {t(r.label)}
            </button>
          ))}
        </div>
        <Card className="p-4">
          <div className="grid grid-cols-5 gap-1.5">
            {routine.steps.map((s, i) => (
              <motion.div
                key={routine.key + i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--color-mango-soft)] px-1 py-2 text-center"
              >
                <span className="text-[10px] font-extrabold text-[var(--color-mango)]">{i + 1}</span>
                <span className="text-2xl">{s.emoji}</span>
                <span className="font-bold leading-tight" style={{ fontSize: fs(10) }}>{t(s.text)}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-[var(--color-canvas)] p-3">
            <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-muted)]">{t('Social story')}</p>
            {routine.story.map((line, i) => (
              <p key={i} className="font-semibold leading-relaxed" style={{ fontSize: fs(14) }}>{t(line)}</p>
            ))}
          </div>
          <button onClick={readAloud} className="mt-3 w-full rounded-full bg-[var(--color-mango)] py-3 text-[14px] font-bold text-white">
            🔊 {t('Read it aloud')}
          </button>
          {speak && <p role="status" className="mt-2 text-center text-[13px] font-bold text-[var(--color-ink-soft)]">{speak}</p>}
        </Card>
      </div>

      {/* 3. hard moments log */}
      <div className="px-5">
        <SectionTitle
          action={<button onClick={() => setLogOpen(!logOpen)} className="text-[13px] font-extrabold text-[var(--color-brand)]">{logOpen ? t('Close') : t('+ Log one')}</button>}
        >
          {t('Hard moments')}
        </SectionTitle>
        <AnimatePresence>
          {logOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-3 overflow-hidden">
              <Card className="flex flex-col gap-3 p-4">
                <div><p className="mb-1.5 text-[12px] font-extrabold">{t('What happened before?')}</p><Chips options={BEFORE_OPTS} value={draft.before} onPick={(v) => setDraft({ ...draft, before: v })} accent="mango" /></div>
                <div><p className="mb-1.5 text-[12px] font-extrabold">{t('What did {name} do?', { name })}</p><Chips options={WHAT_OPTS} value={draft.what} onPick={(v) => setDraft({ ...draft, what: v })} accent="coral" /></div>
                <div><p className="mb-1.5 text-[12px] font-extrabold">{t('What helped?')}</p><Chips options={HELPED_OPTS} value={draft.helped} onPick={(v) => setDraft({ ...draft, helped: v })} accent="grass" /></div>
                <button
                  disabled={!draft.before || !draft.what || !draft.helped}
                  onClick={saveLog}
                  className="rounded-full bg-[var(--color-ink)] py-3 text-[14px] font-bold text-white disabled:opacity-40"
                >
                  {t('Save (3 taps)')}
                </button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
        <Card className="p-4">
          <div className="flex items-baseline justify-between">
            <p className="font-bold" style={{ fontSize: fs(14) }}>{t('{n} this week', { n: recent })}</p>
            <p className="text-[12px] font-semibold text-[var(--color-muted)]">{t('{n} the week before', { n: earlier })}</p>
          </div>
          {topBefore && nBefore >= 2 && (
            <div className="mt-3 flex items-start gap-3 rounded-2xl p-3" style={{ background: 'var(--color-grape-soft)' }}>
              <span>✨</span>
              <p className="font-semibold leading-snug" style={{ fontSize: fs(12), color: 'var(--color-grape)' }}>
                {t('“{before}” came before {n} of the last {total} hard moments.', { before: t(topBefore), n: nBefore, total: plan.triggers.length })}{' '}
                {topHelped && nHelped >= 2 && t('“{helped}” helped most often. Try it before, not just after.', { helped: t(topHelped) })}
              </p>
            </div>
          )}
          <div className="mt-3 flex flex-col gap-1.5">
            {plan.triggers.slice(0, 4).map((x) => {
              const d = Math.max(0, Math.round((Date.now() - new Date(x.date).getTime()) / DAY))
              return (
                <p key={x.id} className="font-semibold text-[var(--color-ink-soft)]" style={{ fontSize: fs(12) }}>
                  <span className="text-[var(--color-muted)]">{d === 0 ? t('today') : d === 1 ? t('yesterday') : t('{n} days ago', { n: d })}:</span> {t(x.before)} → {t(x.what)} → {t(x.helped)}
                </p>
              )
            })}
          </div>
        </Card>
      </div>

      {/* 4. share with the therapist */}
      <div className="px-5">
        <button onClick={() => setReport(!report)} className="w-full rounded-full bg-[var(--color-sky)] py-3.5 font-display text-[15px] font-medium text-white">
          {report ? t('Hide the note') : t('Prepare a note for {who}', { who: t(plan.therapist?.split(',')[0] ?? 'the therapist') })}
        </button>
        <AnimatePresence>
          {report && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Card className="mt-3 p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: 'var(--color-sky)' }}>{t('This week at home')}</p>
                <ul className="mt-2 flex list-disc flex-col gap-1 ps-5 font-semibold" style={{ fontSize: fs(13) }}>
                  <li>{t('Practised goals on {n} of {total} possible days.', { n: daysPractised, total: plan.goals.length * 7 })}</li>
                  {plan.goals.map((g) => (
                    <li key={g.id}>{t(g.text)}: {t('{a} → {b} of {n}', { a: g.baseline, b: g.current, n: g.target })}</li>
                  ))}
                  <li>{t('Hard moments: {a} this week, {b} the week before.', { a: recent, b: earlier })}</li>
                  {topHelped && <li>{t('What helped most: {h}.', { h: t(topHelped) })}</li>}
                </ul>
                <button onClick={shareNote} className="mt-3 min-h-[44px] w-full rounded-full bg-[var(--color-ink)] text-[14px] font-bold text-white">{t('Share this note')}</button>
                {msg && <p role="status" className="mt-2 text-center text-[13px] font-bold">{msg}</p>}
                <p className="mt-3 text-[11px] font-semibold text-[var(--color-muted)]">{t('You choose whether to send it. It saves time in the session for what matters.')}</p>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
