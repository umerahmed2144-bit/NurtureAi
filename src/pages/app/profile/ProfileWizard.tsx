import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useDemo } from '../../../store/useDemoStore'
import { useT } from '../../../components/lang'
import { accentVars } from '../../../components/ui'
import { DOMAIN_META } from '../../../data/domains'
import { DEFAULT_GOAL, SUPPORT_NEEDS } from '../../../data/classroom'
import { AVATARS, BEST_TIMES, INTERESTS, LANGUAGES, LIMITS, TEMPERAMENTS, gradeForAge, interestEmoji } from '../../../data/profile'
import type { BestTime, Child, DomainKey, SupportPlan, Temperament } from '../../../data/types'

interface Draft {
  name: string
  avatar: string
  age: number
  interests: string[]
  temperament: Temperament | ''
  goals: DomainKey[]
  bestTime: BestTime | ''
  languages: string[]
  needs: string[]
  consent: boolean
}

const EMPTY: Draft = {
  name: '', avatar: AVATARS[0].emoji, age: 7, interests: [], temperament: '', goals: [], bestTime: '', languages: ['Urdu'], needs: [], consent: false,
}
const STEPS = 4
// Session storage: a half-finished profile survives a refresh, and is gone when the tab closes.
const DRAFT_KEY = 'nurtureai.profileDraft'

function loadDraft(): { draft: Draft; step: number } | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as { draft: Draft; step: number } | null
    return d && typeof d.draft?.name === 'string' && Array.isArray(d.draft.interests) ? { draft: { ...EMPTY, ...d.draft }, step: Math.min(Math.max(0, d.step | 0), STEPS - 1) } : null
  } catch {
    return null
  }
}
const dropDraft = () => {
  try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* storage unavailable */ }
}

const fromChild = (c: Child, plan?: SupportPlan): Draft => ({
  name: c.name, avatar: c.emoji, age: c.age, interests: c.interests, temperament: c.temperament ?? '', goals: c.concerns,
  bestTime: c.bestTime ?? '', languages: c.languages, needs: plan?.needs ?? [], consent: true,
})

// Goals and logs already recorded are kept; a newly added need brings its own first goal.
function planFor(needs: string[], old?: SupportPlan): SupportPlan | undefined {
  if (!needs.length) return undefined
  const goals = [...(old?.goals ?? [])]
  needs.filter((n) => !old?.needs.includes(n)).forEach((n) => {
    if (goals.length >= 4) return
    const g = DEFAULT_GOAL[n] ?? DEFAULT_GOAL['Being assessed']
    if (goals.some((x) => x.text === g.text)) return
    goals.push({ id: `g-${n}`, ...g, from: 'Parent goal', baseline: 1, current: 1, target: 5, days: Array(7).fill(false) })
  })
  return { needs, therapist: old?.therapist, goals, triggers: old?.triggers ?? [] }
}

export function ProfileWizard() {
  const { id } = useParams()
  const { children, plans } = useDemo()
  const child = id ? children.find((c) => c.id === id) : undefined
  // Story children are read-only: the guided story depends on them.
  if (id && !child?.custom) return <Navigate to="/app/profiles" replace />
  return <Form key={id ?? 'new'} child={child} plan={child ? plans[child.id] : undefined} />
}

function Form({ child, plan }: { child?: Child; plan?: SupportPlan }) {
  const navigate = useNavigate()
  const { saveProfile } = useDemo()
  const { t, rtl } = useT()
  const [boot] = useState(() => (child ? null : loadDraft()))
  const [d, setD] = useState<Draft>(boot?.draft ?? (child ? fromChild(child, plan) : EMPTY))
  const [step, setStep] = useState(boot?.step ?? 0)
  const [error, setError] = useState('')
  const [custom, setCustom] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const done = useRef(false)

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setError(''); setD((x) => ({ ...x, [k]: v })) }

  useEffect(() => {
    if (child || done.current) return
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ draft: d, step })) } catch { /* storage unavailable */ }
  }, [d, step, child])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'center' })
  }, [step])

  const problem = (s: number): string => {
    if (s === 0 && !d.name.trim()) return t('Please add a first name or nickname.')
    if (s === 1 && !d.interests.length) return t('Pick at least one thing they love.')
    if (s === 2 && !d.temperament) return t('Choose the one that sounds most like them.')
    if (s === 2 && !d.goals.length) return t('Pick one or two things to work on.')
    if (s === 2 && !d.bestTime) return t('Choose the best time of day.')
    if (s === 3 && !d.consent) return t('Please confirm to continue.')
    return ''
  }

  const addCustom = () => {
    const v = custom.trim().replace(/\s+/g, ' ').slice(0, LIMITS.customInterest)
    if (!v) return
    const label = v.charAt(0).toUpperCase() + v.slice(1)
    const known = INTERESTS.find((i) => i.key.toLowerCase() === v.toLowerCase() || t(i.key) === v)?.key ?? label
    if (d.interests.some((i) => i.toLowerCase() === known.toLowerCase())) return setCustom('')
    if (d.interests.length >= LIMITS.interests) return setError(t('Five is plenty. Remove one to add another.'))
    set('interests', [...d.interests, known])
    setCustom('')
  }

  const toggleInterest = (k: string) => {
    if (d.interests.includes(k)) return set('interests', d.interests.filter((x) => x !== k))
    if (d.interests.length >= LIMITS.interests) return setError(t('Five is plenty. Remove one to add another.'))
    set('interests', [...d.interests, k])
  }

  const toggleGoal = (k: DomainKey) => {
    if (d.goals.includes(k)) return set('goals', d.goals.filter((x) => x !== k))
    // a third choice replaces the oldest, so the parent is never stuck
    set('goals', [...d.goals, k].slice(-LIMITS.goals))
  }

  const next = () => {
    const p = problem(step)
    if (p) {
      // bring the unanswered part into view, it may be below the fold
      const id = step === 3 ? 'pconsent' : step === 2 ? (!d.temperament ? 'ptemper' : !d.goals.length ? 'pgoals' : 'ptime') : step === 0 ? 'pname' : ''
      if (id) document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return setError(p)
    }
    setError('')
    if (step < STEPS - 1) return setStep(step + 1)
    const bad = [0, 1, 2].find((s) => problem(s))
    if (bad !== undefined) { setStep(bad); return setError(problem(bad)) }
    const id = child?.id ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    done.current = true
    dropDraft()
    saveProfile(
      {
        id,
        name: d.name.trim().replace(/\s+/g, ' ').slice(0, LIMITS.name),
        emoji: d.avatar,
        accent: AVATARS.find((a) => a.emoji === d.avatar)?.accent ?? 'brand',
        age: d.age,
        grade: gradeForAge(d.age),
        languages: d.languages,
        schoolType: child?.schoolType ?? 'Home / other',
        interests: d.interests,
        concerns: d.goals,
        createdAt: child?.createdAt ?? new Date().toISOString(),
        temperament: d.temperament || undefined,
        bestTime: d.bestTime || undefined,
        custom: true,
      },
      planFor(d.needs, plan),
    )
    navigate(`/app/profiles/${id}/ready`, { replace: true })
  }

  const back = () => {
    setError('')
    if (step) return setStep(step - 1)
    if (!child) dropDraft()
    done.current = true
    navigate('/app/profiles')
  }

  const name = d.name.trim() || t('your child')
  const titles = [
    t('Who are we helping?'),
    t('What does {name} love?', { name }),
    t('What is {name} like?', { name }),
    t('Anything else that helps?'),
  ]
  const turningOff = child && plan && !d.needs.length

  return (
    <form
      className="flex min-h-full flex-col"
      onSubmit={(e) => { e.preventDefault(); next() }}
      noValidate
    >
      <div className="flex items-center gap-3 px-5 pb-1 pt-2">
        <button type="button" onClick={back} aria-label={t('Back')} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-surface)] text-lg shadow-[var(--shadow-card)]">{rtl ? '›' : '‹'}</button>
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step + 1} aria-label={t('Step {n} of {total}', { n: step + 1, total: STEPS })}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className="h-2 flex-1 rounded-full transition-colors" style={{ background: i <= step ? 'var(--color-brand)' : 'var(--color-line)' }} />
          ))}
        </div>
        <span className="text-[13px] font-bold text-[var(--color-muted)]">{step + 1}/{STEPS}</span>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-5 pb-5 pt-3">
        <h1 ref={heading} tabIndex={-1} className="text-[26px] leading-[1.15] outline-none">{titles[step]}</h1>

        {step === 0 && (
          <>
            <div className="flex flex-col items-center gap-2">
              <span className="flex h-24 w-24 items-center justify-center rounded-full text-5xl" style={{ background: accentVars(AVATARS.find((a) => a.emoji === d.avatar)?.accent ?? 'brand').soft }} aria-hidden>{d.avatar}</span>
            </div>
            <Field label={t('First name or nickname')} htmlFor="pname" hint={t('A nickname is fine. No surname, no photo.')}>
              <input
                id="pname"
                value={d.name}
                onChange={(e) => set('name', e.target.value.slice(0, LIMITS.name))}
                maxLength={LIMITS.name}
                autoComplete="off"
                aria-invalid={!!error}
                dir="auto"
                className="w-full rounded-2xl border-2 bg-[var(--color-surface)] px-4 py-3.5 text-[17px] font-bold outline-none focus:border-[var(--color-brand)]"
                style={{ borderColor: error ? 'var(--color-coral)' : 'var(--color-line)' }}
              />
            </Field>
            <Field label={t('Pick an avatar')}>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((a) => (
                  <button key={a.emoji} type="button" aria-pressed={d.avatar === a.emoji} aria-label={t('Avatar {e}', { e: a.emoji })} onClick={() => set('avatar', a.emoji)}
                    className="flex aspect-square items-center justify-center rounded-2xl text-2xl"
                    style={{ background: accentVars(a.accent).soft, outline: d.avatar === a.emoji ? `3px solid ${accentVars(a.accent).color}` : 'none' }}>
                    {a.emoji}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={t('Age')}>
              <div className="grid grid-cols-9 gap-1" role="group" aria-label={t('Age')}>
                {Array.from({ length: LIMITS.maxAge - LIMITS.minAge + 1 }, (_, i) => i + LIMITS.minAge).map((n) => (
                  <button key={n} type="button" aria-pressed={d.age === n} onClick={() => set('age', n)}
                    className="flex h-12 items-center justify-center rounded-xl text-[16px] font-extrabold"
                    style={{ background: d.age === n ? 'var(--color-brand)' : 'var(--color-surface)', color: d.age === n ? '#fff' : 'var(--color-ink)' }}>
                    {n}
                  </button>
                ))}
              </div>
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <p className="-mt-3 text-[14px] font-semibold text-[var(--color-ink-soft)]">{t('Choose up to five. Every activity is built around these.')}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {INTERESTS.map((i) => (
                <Tile key={i.key} on={d.interests.includes(i.key)} onClick={() => toggleInterest(i.key)} emoji={i.emoji} label={t(i.key)} accent="mango" />
              ))}
              {d.interests.filter((k) => !INTERESTS.some((i) => i.key === k)).map((k) => (
                <Tile key={k} on onClick={() => toggleInterest(k)} emoji={interestEmoji(k)} label={k} accent="mango" />
              ))}
            </div>
            <Field label={t('Something else?')} htmlFor="pcustom">
              <div className="flex gap-2">
                <input id="pcustom" value={custom} onChange={(e) => { setError(''); setCustom(e.target.value.slice(0, LIMITS.customInterest)) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
                  placeholder={t('e.g. kites, trains, cats')} autoComplete="off" dir="auto"
                  className="min-w-0 flex-1 rounded-2xl border-2 border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 text-[16px] font-bold outline-none placeholder:font-semibold placeholder:text-[var(--color-muted)] focus:border-[var(--color-brand)]" />
                <button type="button" onClick={addCustom} disabled={!custom.trim()} className="rounded-2xl bg-[var(--color-brand-soft)] px-5 text-[15px] font-bold text-[var(--color-brand-strong)] disabled:opacity-40">{t('Add')}</button>
              </div>
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <Field label={t('Most like {name}', { name })}>
              <div id="ptemper" className="grid grid-cols-2 gap-2.5">
                {TEMPERAMENTS.map((x) => <Tile key={x.key} on={d.temperament === x.key} onClick={() => set('temperament', x.key)} emoji={x.emoji} label={t(x.label)} accent="grape" />)}
              </div>
            </Field>
            <Field label={t('What would you like help with? Pick one or two.')}>
              <div id="pgoals" className="grid grid-cols-3 gap-2.5">
                {(Object.keys(DOMAIN_META) as DomainKey[]).map((k) => <Tile key={k} on={d.goals.includes(k)} onClick={() => toggleGoal(k)} emoji={DOMAIN_META[k].emoji} label={t(DOMAIN_META[k].short)} accent="grass" />)}
              </div>
            </Field>
            <Field label={t('Best time of day')}>
              <div id="ptime" className="grid grid-cols-3 gap-2.5">
                {BEST_TIMES.map((x) => <Tile key={x.key} on={d.bestTime === x.key} onClick={() => set('bestTime', x.key)} emoji={x.emoji} label={t(x.label)} accent="sky" />)}
              </div>
            </Field>
          </>
        )}

        {step === 3 && (
          <>
            <Field label={t('Languages at home')}>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => <Chip key={l} on={d.languages.includes(l)} label={t(l)} accent="sky" onClick={() => set('languages', d.languages.includes(l) ? d.languages.filter((x) => x !== l) : [...d.languages, l])} />)}
              </div>
            </Field>
            <Field label={t('Extra support needs (optional)')} hint={t('Only what a professional has told you, or if your child is being assessed. NurtureAI never diagnoses.')}>
              <div className="flex flex-wrap gap-2">
                {SUPPORT_NEEDS.map((n) => <Chip key={n} on={d.needs.includes(n)} label={t(n)} accent="grape" onClick={() => set('needs', d.needs.includes(n) ? d.needs.filter((x) => x !== n) : [...d.needs, n])} />)}
              </div>
            </Field>
            {turningOff && <p className="rounded-2xl bg-[var(--color-coral-soft)] p-3 text-[13px] font-bold">{t('Saving will turn off special-needs mode and remove its goals and logs.')}</p>}
            <button id="pconsent" type="button" role="checkbox" aria-checked={d.consent} onClick={() => set('consent', !d.consent)} className="flex items-start gap-3 rounded-2xl bg-[var(--color-brand-soft)] p-4 text-start">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--color-brand)] text-sm text-white" style={{ background: d.consent ? 'var(--color-brand)' : '#fff' }} aria-hidden>{d.consent ? '✓' : ''}</span>
              <span className="text-[13px] font-semibold leading-snug">{t('I’m the parent or guardian, or I’m trying this with a made-up child. This demo keeps the profile on this device only, and I can delete it at any time.')}</span>
            </button>
          </>
        )}
      </div>

      <div className="sticky bottom-0 z-10 border-t border-[var(--color-line)] bg-[var(--color-canvas)] px-5 pb-5 pt-3">
        <p role="alert" className="min-h-[22px] text-center text-[13px] font-bold text-[#c0392b]">{error}</p>
        <button type="submit" className="w-full rounded-full bg-[var(--color-ink)] py-4 font-display text-[16px] font-medium text-white">
          {step < STEPS - 1 ? t('Continue') : child ? t('Save changes') : t('Create profile')}
        </button>
      </div>
    </form>
  )
}

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      {htmlFor ? <label htmlFor={htmlFor} className="text-[15px] font-bold">{label}</label> : <p className="text-[15px] font-bold">{label}</p>}
      {hint && <p className="text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  )
}

function Tile({ on, onClick, emoji, label, accent }: { on: boolean; onClick: () => void; emoji: string; label: string; accent: string }) {
  const { color, soft } = accentVars(accent)
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className="flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-2 text-center"
      style={{ borderColor: on ? color : 'transparent', background: on ? soft : 'var(--color-surface)' }}>
      <span className="text-2xl" aria-hidden>{emoji}</span>
      <span className="w-full text-[13px] font-bold leading-tight [overflow-wrap:anywhere]">{label}</span>
    </button>
  )
}

function Chip({ on, label, accent, onClick }: { on: boolean; label: string; accent: string; onClick: () => void }) {
  const { color, soft } = accentVars(accent)
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="min-h-[44px] rounded-full border-2 px-4 text-[14px] font-bold" style={{ borderColor: on ? color : 'var(--color-line)', background: on ? soft : 'var(--color-surface)' }}>
      {label}
    </button>
  )
}
