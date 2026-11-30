import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDemo } from '../../store/useDemoStore'
import { computeAreas } from '../../logic/patterns'
import { activityVars, recommendActivities } from '../../logic/recommend'
import { ScreenHeader } from '../../components/ScreenHeader'
import { EmptyState } from '../../components/EmptyState'
import { accentVars, Card, Tag } from '../../components/ui'
import { temperamentTip } from '../../data/profile'
import { useT } from '../../components/lang'

export function Activities() {
  const { activeChild, observationsFor, assessmentFor, activePlan } = useDemo()
  const [open, setOpen] = useState<string | null>(null)
  const { t } = useT()
  if (!activeChild) return <EmptyState title={t('No child selected')} body={t('Choose or create a child profile to see this.')} />

  const areas = computeAreas(activeChild, observationsFor(activeChild.id), assessmentFor(activeChild.id))
  const recs = recommendActivities(activeChild, areas, 4, !!activePlan)
  const name = t(activeChild.name)

  return (
    <div className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={t('Recommended activities')}
        subtitle={t('Personalized for {name}', { name: t(activeChild.name) })}
      />

      <div className="px-5">
        <div
          className="flex items-start gap-3 rounded-2xl p-4"
          style={{ background: 'var(--color-grape-soft)' }}
        >
          <span className="text-lg">✨</span>
          <p className="text-[12px] font-semibold leading-snug" style={{ color: 'var(--color-grape)' }}>
            {t('These aren’t generic worksheets. NurtureAI built each one from what {name} loves and what you want help with.', { name: t(activeChild.name) })}
          </p>
        </div>
        {activePlan && (
          <div className="mt-3 flex items-start gap-3 rounded-2xl p-4" style={{ background: 'var(--color-sky-soft)' }}>
            <span className="text-lg">🧩</span>
            <p className="text-[12px] font-semibold leading-snug text-[var(--color-ink-soft)]">
              {t('Made shorter for {name}: three steps, one picture each, five minutes at most.', { name: t(activeChild.name) })}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 px-5">
        {recs.map((r) => {
          const { color, soft } = accentVars(r.accent)
          const isOpen = open === r.id
          const { title, body: v } = activityVars(r, name, t)
          return (
            <Card key={r.id} className="overflow-hidden">
              <button onClick={() => setOpen(isOpen ? null : r.id)} className="flex w-full items-center gap-4 p-4 text-start">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl" style={{ background: soft }}>
                  {r.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <Tag accent={r.accent}>{t('{n} min', { n: r.durationMin })}</Tag>
                    {r.matchedInterest && <Tag accent="grass">❤ {t(r.matchedInterest)}</Tag>}
                  </div>
                  <p className="text-[15px] font-bold leading-tight">{t(r.title, title)}</p>
                </div>
                <span className="text-xl text-[var(--color-muted)]" style={{ color: isOpen ? color : undefined }}>
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--color-line)] px-4 pb-4 pt-3">
                      <p className="text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">
                        {t(r.description, v)}
                      </p>

                      <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-muted)]">
                        {t('Steps')}
                      </p>
                      <ol className="mt-1.5 flex flex-col gap-1.5">
                        {r.steps.map((s, i) => (
                          <li key={i} className="flex gap-2 text-[13px] font-semibold text-[var(--color-ink-soft)]">
                            <span
                              className={r.stepIcons ? 'shrink-0 text-2xl leading-none' : 'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white'}
                              style={r.stepIcons ? undefined : { background: color }}
                            >
                              {r.stepIcons?.[i] ?? i + 1}
                            </span>
                            {t(s, v)}
                          </li>
                        ))}
                      </ol>

                      {temperamentTip(activeChild.temperament) && (
                        <p className="mt-3 text-[13px] font-semibold leading-snug"><b>{t('How to start')}:</b> {t(temperamentTip(activeChild.temperament)!, v)}</p>
                      )}
                      <div className="mt-3 rounded-2xl p-3" style={{ background: soft }}>
                        <p className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color }}>
                          {t('Why this, for {name}', { name: t(activeChild.name) })}
                        </p>
                        <p className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">
                          {t(r.parentExplanation, v)}
                        </p>
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
