import { useNavigate } from 'react-router-dom'
import { useDemo } from '../../store/useDemoStore'
import { useT } from '../../components/lang'
import { ADVENTURE_LINE, GREETING } from '../../data/strings'
import { computeAreas } from '../../logic/patterns'
import { activityFor, activityVars, recommendActivities } from '../../logic/recommend'
import { accentVars, Card } from '../../components/ui'
import { EmptyState } from '../../components/EmptyState'
import { CLASSROOM, STUDENTS, chipByKey } from '../../data/classroom'

const TILES = [
  { to: '/app/dashboard', emoji: '📊', label: 'Development', sub: 'Dashboard', accent: 'brand' },
  { to: '/app/activities', emoji: '🎯', label: 'Activities', sub: 'For today', accent: 'mango' },
  { to: '/app/log', emoji: '📝', label: 'Check-in', sub: 'Under 1 min', accent: 'grass' },
  { to: '/app/report', emoji: '📄', label: 'Weekly report', sub: 'AI summary', accent: 'grape' },
  { to: '/app/assessment', emoji: '🧭', label: 'Assessment', sub: 'Quick questions', accent: 'sky' },
  { to: '/app/directory', emoji: '🩺', label: 'Find support', sub: 'Professionals', accent: 'coral' },
  { to: '/app/school', emoji: '🧑‍🏫', label: 'Teacher view', sub: 'For schools', accent: 'sun' },
]
const PLAN_TILE = { to: '/app/plan', emoji: '🧩', label: 'Support plan', sub: 'Special-needs mode', accent: 'sky' }

export function Home() {
  const navigate = useNavigate()
  const { activeChild, observationsFor, assessmentFor, activePlan, notesFor, sharing, setSharing, summaries } = useDemo()
  const { t, lang } = useT()

  if (!activeChild)
    return (
      <EmptyState
        title={t('No child yet')}
        body={t('Add your child’s profile and NurtureAI will start their learning journey.')}
        expr="wave"
        action={
          <button
            onClick={() => navigate('/app/profiles/new')}
            className="rounded-full bg-[var(--color-ink)] px-6 py-3 text-sm font-bold text-white shadow-[var(--shadow-soft)]"
          >
            {t('Create a profile →')}
          </button>
        }
      />
    )
  const obs = observationsFor(activeChild.id)
  const areas = computeAreas(activeChild, obs, assessmentFor(activeChild.id))
  const topPick = recommendActivities(activeChild, areas, 1, !!activePlan)[0]
  const name = t(activeChild.name)
  const vars = activityVars(topPick, name, t).title
  const { color, soft } = accentVars(activeChild.accent)
  const student = STUDENTS.find((x) => x.linkedChildId === activeChild.id)
  const schoolNote = student ? notesFor(student.id)[0] : undefined
  const chip = schoolNote ? chipByKey(schoolNote.noteKey) : undefined
  const noteIdea = chip ? activityFor(chip.domain, activeChild, areas, !!activePlan) : undefined
  const shared = sharing[activeChild.id] !== false
  const practised = activePlan ? activePlan.goals.reduce((n, g) => n + g.days.filter(Boolean).length, 0) : 0
  const tiles = activePlan ? [PLAN_TILE, ...TILES] : TILES

  return (
    <div className="flex flex-col gap-5 px-5 pb-6 pt-2">
      {/* greeting row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/app/profiles')}
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-2xl"
            style={{ background: soft }}
            title={t('Switch child')}
            aria-label={t('Switch child')}
          >
            {activeChild.emoji}
          </button>
          <div>
            <p className="text-[13px] font-bold text-[var(--color-muted)]">{GREETING[lang](t(activeChild.name))}</p>
            <p className="flex items-center gap-1.5 text-[13px] font-extrabold" style={{ color }}>
              ⚡ {t('{name} · {n} check-ins', { name, n: obs.length })}
            </p>
          </div>
        </div>
        <button className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          🔔
        </button>
      </div>

      <h1 className="text-[30px] leading-[1.1]">
        {lang === 'en' ? (
          <>
            {ADVENTURE_LINE.en} <span style={{ color }}>awaits</span>
          </>
        ) : (
          ADVENTURE_LINE[lang]
        )}
      </h1>

      {/* search (decorative) */}
      <div className="flex items-center gap-2 rounded-full bg-[var(--color-surface)] px-4 py-3 shadow-[var(--shadow-card)]">
        <span className="text-[var(--color-muted)]">🔍</span>
        <input
          placeholder={t('Search activities, insights…')}
          className="w-full bg-transparent text-sm font-semibold outline-none placeholder:text-[var(--color-muted)]"
        />
        <span className="rounded-lg bg-[var(--color-brand-soft)] px-2 py-1 text-xs">⚙️</span>
      </div>

      {/* special-needs mode */}
      {activePlan && (
        <Card onClick={() => navigate('/app/plan')} className="overflow-hidden">
          <div className="flex items-center gap-4 p-4" style={{ background: 'var(--color-sky-soft)' }}>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-3xl">🧩</div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: 'var(--color-sky)' }}>{t('Special-needs mode')}</p>
              <p className="text-[15px] font-bold">{t('{name}’s support plan', { name: t(activeChild.name) })}</p>
              <p className="text-xs font-semibold text-[var(--color-ink-soft)]">
                {t('{g} goals · practised {n} times this week', { g: activePlan.goals.length, n: practised })}
              </p>
            </div>
            <span className="text-xl text-[var(--color-muted)]">{lang === 'ur' ? '‹' : '›'}</span>
          </div>
        </Card>
      )}

      {/* from school: the teacher's latest note, linked to this child */}
      {student && chip && schoolNote && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-mango)]">🏫 {t('From school')}</p>
            <p className="text-[11px] font-semibold text-[var(--color-muted)]">{t(schoolNote.teacher)} · {t(CLASSROOM.name)}</p>
          </div>
          <p className="mt-1 text-[15px] font-bold">{chip.emoji} {t(chip.label)}</p>
          <p className="text-[13px] font-semibold leading-snug text-[var(--color-ink-soft)]">💡 {t(chip.homeTip)}</p>
          {noteIdea && (
            <button onClick={() => navigate('/app/activities')} className="mt-2 text-start text-[13px] font-bold text-[var(--color-brand-strong)]">
              {noteIdea.emoji} {t('Made for {name}: {activity}', { name, activity: t(noteIdea.title, activityVars(noteIdea, name, t).title) })}
            </button>
          )}
          {summaries[student.id] && <p className="mt-2 rounded-2xl bg-[var(--color-brand-soft)] px-3 py-2 text-[13px] font-bold">📄 {t('{teacher} shared the meeting summary', { teacher: t(schoolNote.teacher) })}</p>}
          <button
            onClick={() => setSharing(activeChild.id, !shared)}
            className="mt-3 flex w-full items-center justify-between rounded-2xl bg-[var(--color-canvas)] px-3 py-2.5 text-start"
            aria-pressed={shared}
          >
            <span className="text-[12px] font-bold text-[var(--color-ink-soft)]">{t('Share my home check-ins with the teacher')}</span>
            <span className="relative h-6 w-11 shrink-0 rounded-full transition-colors" style={{ background: shared ? 'var(--color-grass)' : 'var(--color-line)' }}>
              <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: shared ? 22 : 2 }} />
            </span>
          </button>
        </Card>
      )}

      {/* today's AI pick */}
      {topPick && (
        <Card onClick={() => navigate(`/app/activities`)} className="overflow-hidden">
          <div className="flex items-center gap-4 p-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl"
              style={{ background: accentVars(topPick.accent).soft }}
            >
              {topPick.emoji}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: 'var(--color-brand)' }}>
                {t('✨ Today’s AI pick')}
              </p>
              <p className="truncate text-[15px] font-bold">{t(topPick.title, vars)}</p>
              <p className="text-xs font-semibold text-[var(--color-muted)]">
                {t('{n} min', { n: topPick.durationMin })} · {topPick.matchedInterest ? t('matched to {interest}', { interest: t(topPick.matchedInterest) }) : t('personalized')}
              </p>
            </div>
            <span className="text-xl text-[var(--color-muted)]">{lang === 'ur' ? '‹' : '›'}</span>
          </div>
        </Card>
      )}

      {/* category grid */}
      <div>
        <p className="mb-3 text-[17px] font-semibold">{t('Explore')}</p>
        <div className="grid grid-cols-2 gap-3.5">
          {tiles.map((tile) => (
            <Card key={tile.to} onClick={() => navigate(tile.to)} className="p-4">
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                style={{ background: accentVars(tile.accent).soft }}
              >
                {tile.emoji}
              </div>
              <p className="text-[15px] font-bold leading-tight">{t(tile.label)}</p>
              <p className="text-xs font-semibold text-[var(--color-muted)]">{t(tile.sub)}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
