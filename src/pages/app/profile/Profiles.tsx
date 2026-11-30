import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useDemo } from '../../../store/useDemoStore'
import { useT } from '../../../components/lang'
import { accentVars, Card } from '../../../components/ui'
import { ScreenHeader } from '../../../components/ScreenHeader'
import { Confetti } from '../../../components/motion'
import { computeAreas } from '../../../logic/patterns'
import { activityVars, recommendActivities } from '../../../logic/recommend'
import { BEST_TIMES, interestEmoji, temperamentTip } from '../../../data/profile'
import type { Child } from '../../../data/types'

export function Profiles() {
  const navigate = useNavigate()
  const { children, customChildren, activeChild, plans, saved, setActiveChild, removeProfile, clearProfiles } = useDemo()
  const { t, grade } = useT()
  const [undo, setUndo] = useState<{ name: string; run: () => void } | null>(null)
  const [asking, setAsking] = useState<string | null>(null) // profile id, or 'all'
  const samples = children.filter((c) => !c.custom)

  useEffect(() => {
    if (!undo) return
    const id = setTimeout(() => setUndo(null), 7000)
    return () => clearTimeout(id)
  }, [undo])

  const open = (id: string) => { setActiveChild(id); navigate('/app') }
  const remove = (c: Child) => { const run = removeProfile(c.id); setAsking(null); setUndo({ name: c.name, run }) }

  const row = (c: Child) => (
    <Card key={c.id} className="p-3">
      <div className="flex items-center gap-3">
        <button onClick={() => open(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-start">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl" style={{ background: accentVars(c.accent).soft }} aria-hidden>{c.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-bold"><bdi>{t(c.name)}</bdi></span>
            <span className="block truncate text-[13px] font-semibold text-[var(--color-ink-soft)]">
              {t('Age {n}', { n: c.age })} · {grade(c.grade)}{plans[c.id] ? ` · 🧩` : ''}
            </span>
            <span className="text-[15px]" aria-hidden>{c.interests.map(interestEmoji).join(' ')}</span>
          </span>
          {activeChild?.id === c.id && <span className="shrink-0 rounded-full bg-[var(--color-grass-soft)] px-2.5 py-1 text-[12px] font-extrabold text-[#1a7a48]">{t('Open now')}</span>}
        </button>
      </div>
      {c.custom && (asking === c.id ? (
        <div className="mt-2 flex items-center gap-2 rounded-2xl bg-[var(--color-coral-soft)] p-2 ps-3">
          <span className="flex-1 text-[13px] font-bold">{t('Delete this profile?')}</span>
          <button onClick={() => setAsking(null)} className="min-h-[40px] px-3 text-[13px] font-bold">{t('Keep')}</button>
          <button onClick={() => remove(c)} className="min-h-[40px] rounded-full bg-[#c0392b] px-4 text-[13px] font-bold text-white">{t('Delete')}</button>
        </div>
      ) : (
        <div className="mt-2 flex gap-2">
          <button onClick={() => navigate(`/app/profiles/${c.id}/edit`)} className="min-h-[40px] flex-1 rounded-full bg-[var(--color-canvas)] text-[13px] font-bold">{t('Edit')}</button>
          <button onClick={() => setAsking(c.id)} className="min-h-[40px] flex-1 rounded-full bg-[var(--color-canvas)] text-[13px] font-bold">{t('Delete')}</button>
        </div>
      ))}
    </Card>
  )

  return (
    <div className="flex flex-col gap-5 pb-10">
      <ScreenHeader title={t('Profiles')} subtitle={t('Every child gets their own plan')} />

      <div className="flex flex-col gap-3 px-5">
        <button onClick={() => navigate('/app/profiles/new')} className="flex items-center gap-4 rounded-[1.75rem] bg-[var(--color-brand)] p-5 text-start text-white">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-3xl font-bold text-[var(--color-brand)]" aria-hidden>+</span>
          <span><span className="block font-display text-[20px] font-semibold leading-tight">{t('Make a profile')}</span><span className="text-[14px] font-semibold">{t('Four short steps, then see the plan')}</span></span>
        </button>
        {!saved && <p className="rounded-2xl bg-[var(--color-mango-soft)] p-3 text-[13px] font-bold">{t('This browser is blocking storage, so profiles will be lost when you close the page.')}</p>}
      </div>

      {customChildren.length > 0 && (
        <section className="flex flex-col gap-3 px-5">
          <h2 className="text-[17px]">{t('Made on this device')}</h2>
          {customChildren.map(row)}
          {asking === 'all' ? (
            <div className="rounded-2xl bg-[var(--color-coral-soft)] p-4">
              <p className="text-[14px] font-bold">{t('Delete every profile made here ({n})? This can’t be undone.', { n: customChildren.length })}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setAsking(null)} className="min-h-[44px] flex-1 rounded-full bg-white text-[14px] font-bold">{t('Keep')}</button>
                <button onClick={() => { clearProfiles(); setAsking(null); setUndo(null) }} className="min-h-[44px] flex-1 rounded-full bg-[#c0392b] text-[14px] font-bold text-white">{t('Delete all')}</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setAsking('all')} className="min-h-[44px] text-[14px] font-bold text-[var(--color-ink-soft)] underline underline-offset-4">{t('Clear for the next visitor')}</button>
          )}
        </section>
      )}

      <section className="px-5">
        <Card className="flex items-center gap-4 p-4">
          <img src="/qr-profile.svg" alt={t('QR code to make a profile on your own phone')} className="h-28 w-28 shrink-0" />
          <div><p className="text-[16px] font-bold leading-tight">{t('Prefer your own phone?')}</p><p className="mt-1 text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">{t('Scan to make a profile there. It stays on your phone.')}</p></div>
        </Card>
      </section>

      <section className="flex flex-col gap-3 px-5">
        <h2 className="text-[17px]">{t('Sample children')}</h2>
        {samples.map(row)}
      </section>

      {undo && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} role="status" className="sticky bottom-9 z-20 mx-5 flex items-center justify-between rounded-full bg-[var(--color-ink)] py-2 pe-2 ps-5 text-[14px] font-bold text-white">
          <span className="truncate">{t('{name} deleted', { name: undo.name })}</span>
          <button onClick={() => { undo.run(); setUndo(null) }} className="min-h-[40px] rounded-full bg-white px-4 text-[var(--color-ink)]">{t('Undo')}</button>
        </motion.div>
      )}
    </div>
  )
}

// The moment the visitor sees what their answers did.
export function ProfileReady() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { children, plans, observationsFor, assessmentFor } = useDemo()
  const { t } = useT()
  const child = children.find((c) => c.id === id)
  if (!child) return <Navigate to="/app/profiles" replace />
  const plan = plans[child.id]
  const areas = computeAreas(child, observationsFor(child.id), assessmentFor(child.id))
  const recs = recommendActivities(child, areas, 3, !!plan)
  const name = t(child.name)
  const tip = temperamentTip(child.temperament)
  const time = BEST_TIMES.find((x) => x.key === child.bestTime)
  const { soft } = accentVars(child.accent)

  return (
    <div className="relative flex flex-col gap-5 px-5 pb-10 pt-4">
      <Confetti />
      <div className="flex flex-col items-center gap-2 text-center">
        <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="flex h-24 w-24 items-center justify-center rounded-full text-5xl" style={{ background: soft }} aria-hidden>{child.emoji}</motion.span>
        <h1 className="text-[28px] leading-tight" dir="auto">{t('{name}’s plan is ready', { name })}</h1>
        <p className="text-[14px] font-semibold text-[var(--color-ink-soft)]">{t('Built from your answers, just now.')}</p>
      </div>

      <div className="flex flex-col gap-3">
        {recs.map((r, i) => {
          const v = activityVars(r, name, t)
          return (
            <motion.div key={r.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.12 }}>
              <Card className="flex items-center gap-4 p-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl" style={{ background: accentVars(r.accent).soft }} aria-hidden>{r.emoji}</span>
                <div className="min-w-0">
                  <p className="text-[16px] font-bold leading-tight" dir="auto">{t(r.title, v.title)}</p>
                  <p className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]" dir="auto">{t(r.parentExplanation, v.body)}</p>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <Card className="flex flex-col gap-3 p-4">
        {tip && <p className="text-[14px] font-semibold leading-snug" dir="auto"><b className="font-extrabold">{t('How to start')}:</b> {t(tip, { name })}</p>}
        <p className="text-[14px] font-semibold leading-snug"><b className="font-extrabold">{t('Best time of day')}:</b> {time ? `${time.emoji} ${t(time.label)}` : ''}</p>
        {plan && <p className="text-[14px] font-semibold leading-snug"><b className="font-extrabold">{t('Special-needs mode')}:</b> {t('shorter steps, one picture each, compared only with {name}.', { name })}</p>}
      </Card>

      <div className="flex flex-col gap-2.5">
        {plan ? (
          <button onClick={() => navigate('/app/plan')} className="rounded-full bg-[var(--color-ink)] py-4 font-display text-[16px] font-medium text-white">{t('Open the support plan')}</button>
        ) : (
          <button onClick={() => navigate('/app/assessment')} className="rounded-full bg-[var(--color-ink)] py-4 font-display text-[16px] font-medium text-white">{t('Answer 10 quick questions')}</button>
        )}
        <button onClick={() => navigate('/app')} className="rounded-full bg-[var(--color-surface)] py-4 font-display text-[16px] font-medium shadow-[var(--shadow-card)]">{t('Explore the app')}</button>
        <Link to="/feedback" className="py-2 text-center text-[14px] font-bold text-[var(--color-brand-strong)] underline underline-offset-4">{t('Tell us what you think')}</Link>
        <Link to="/app/profiles" className="py-1 text-center text-[14px] font-bold text-[var(--color-ink-soft)] underline underline-offset-4">{t('Done? Back to profiles')}</Link>
      </div>
    </div>
  )
}
