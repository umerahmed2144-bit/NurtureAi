import { useNavigate } from 'react-router-dom'
import { Sparkline } from '../../components/Sparkline'
import { useDemo } from '../../store/useDemoStore'
import { computeAreas, ownChanges, referralSignal } from '../../logic/patterns'
import { ScreenHeader } from '../../components/ScreenHeader'
import { EmptyState } from '../../components/EmptyState'
import { accentVars, Card, StatusBadge, TrendArrow } from '../../components/ui'
import { DOMAIN_META } from '../../data/domains'
import { useT } from '../../components/lang'

export function Dashboard() {
  const navigate = useNavigate()
  const { activeChild, observationsFor, assessmentFor, activePlan } = useDemo()
  const { t, grade, lang } = useT()
  if (!activeChild) return <EmptyState title={t('No child selected')} body={t('Choose or create a child profile to see this.')} />

  const obs = observationsFor(activeChild.id).sort((a, b) => a.date.localeCompare(b.date))
  const areas = computeAreas(activeChild, obs, assessmentFor(activeChild.id))
  // A child in special-needs mode already has professionals, so no referral nudge.
  const ref = activePlan ? { triggered: false, message: '' } : referralSignal(areas, obs, lang)

  const readingSeries = obs.map((o) => o.readingMinutes)
  const readingTrend = areas.find((a) => a.key === 'reading')?.trend ?? 'flat'
  const changes = activePlan ? ownChanges(obs) : []
  const unmeasured = areas.filter((a) => !a.measured)

  return (
    <div className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={t('Development profile')} subtitle={`${t(activeChild.name)} · ${grade(activeChild.grade)}`} />

      {activePlan && (
        <div className="px-5">
          <Card onClick={() => navigate('/app/plan')} className="flex items-start gap-3 p-4" style={{ background: 'var(--color-sky-soft)' }}>
            <span className="text-xl">🧩</span>
            <p className="text-[12px] font-semibold leading-snug text-[var(--color-ink-soft)]">
              {t('Special-needs mode is on: {name} is compared only with {name}, with no labels. Goals are in the support plan.', { name: t(activeChild.name) })}
            </p>
          </Card>
        </div>
      )}

      {obs.length >= 2 && !activePlan && (
        <div className="px-5">
          <Card className="p-5">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[13px] font-bold text-[var(--color-muted)]">{t('Reading minutes / day')}</p>
              <span className="text-xs font-extrabold" style={{ color: readingTrend === 'up' ? 'var(--color-status-strong)' : 'var(--color-ink-soft)' }}>
                {readingTrend === 'up' ? t('trending up ↑') : readingTrend === 'down' ? t('trending down ↓') : t('steady →')}
              </span>
            </div>
            <Sparkline values={readingSeries} />
            <div className="mt-1 flex justify-between text-[10px] font-bold text-[var(--color-muted)]">
              <span>{t('first check-in')}</span>
              <span>{t('latest')}</span>
            </div>
          </Card>
        </div>
      )}

      {!activePlan && unmeasured.length > 0 && (
        <div className="px-5">
          <Card className="p-4">
            <p className="text-[15px] font-bold">{t('{n} areas have no information yet', { n: unmeasured.length })}</p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--color-ink-soft)]">{t('We don’t guess. Answer the quick questions or log a check-in and they fill in.')}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => navigate('/app/assessment')} className="min-h-[44px] flex-1 rounded-full bg-[var(--color-ink)] px-3 text-[13px] font-bold text-white">{t('Quick questions')}</button>
              <button onClick={() => navigate('/app/log')} className="min-h-[44px] flex-1 rounded-full bg-[var(--color-canvas)] px-3 text-[13px] font-bold">{t('Log a check-in')}</button>
            </div>
          </Card>
        </div>
      )}

      {activePlan && (
        <div className="px-5">
          <p className="mb-3 text-[17px] font-semibold">{t('Then and now')}</p>
          {changes.length === 0 ? (
            <Card className="p-4">
              <p className="text-[14px] font-semibold text-[var(--color-ink-soft)]">{t('After four check-ins, this shows where {name} started and where things are now.', { name: t(activeChild.name) })}</p>
              <button onClick={() => navigate('/app/log')} className="mt-3 min-h-[44px] w-full rounded-full bg-[var(--color-ink)] text-[14px] font-bold text-white">{t('Log a check-in')}</button>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {changes.map((c) => (
                <Card key={c.key} className="p-4">
                  <p className="text-[15px] font-bold">{DOMAIN_META[c.key].emoji} {t(DOMAIN_META[c.key].label)}</p>
                  <div className="relative mt-3 h-3 rounded-full bg-[var(--color-line)]">
                    <div className="absolute inset-y-0 start-0 rounded-full" style={{ width: `${c.now}%`, background: 'var(--color-sky)' }} />
                    <div className="absolute -top-1 h-5 w-1 rounded bg-[var(--color-ink)]" style={{ insetInlineStart: `${c.start}%` }} />
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-[var(--color-ink-soft)]">{t('Black line: first check-ins. Blue bar: latest check-ins.')}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {!activePlan && unmeasured.length < areas.length && (
      <div className="px-5">
        <p className="mb-3 text-[17px] font-semibold">{t('Areas at a glance')}</p>
        <div className="flex flex-col gap-3">
          {areas.filter((a) => a.measured).map((a) => {
            const { color, soft } = accentVars(DOMAIN_META[a.key].accent)
            return (
              <Card key={a.key} className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl text-xl"
                    style={{ background: soft }}
                  >
                    {a.emoji}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-[15px] font-bold">{t(a.label)}</p>
                      <TrendArrow trend={a.trend} />
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={a.status} />
                    </div>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-line)]">
                  <div className="h-full rounded-full" style={{ width: `${a.score}%`, background: color }} />
                </div>
                <p className="mt-2 text-xs font-semibold leading-snug text-[var(--color-muted)]">{t(a.blurb)}</p>
              </Card>
            )
          })}
        </div>
      </div>
      )}

      {ref.triggered && (
        <div className="px-5">
          <Card
            className="border-2 p-4"
            style={{ borderColor: 'var(--color-status-monitor)', background: 'var(--color-mango-soft)' }}
          >
            <p className="mb-1 flex items-center gap-2 text-[15px] font-bold">{t('💛 A gentle suggestion')}</p>
            <p className="text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">{ref.message}</p>
            <button
              onClick={() => navigate('/app/directory')}
              className="mt-3 rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-[13px] font-bold text-white"
            >
              {t('Explore support options →')}
            </button>
          </Card>
        </div>
      )}
    </div>
  )
}
