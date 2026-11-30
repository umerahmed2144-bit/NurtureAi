import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useDemo } from '../../../store/useDemoStore'
import { useT } from '../../../components/lang'
import { accentVars, Card, SectionTitle, StatusBadge } from '../../../components/ui'
import { Confetti } from '../../../components/motion'
import { CLASSROOM, CLASS_TIPS, NOTE_CHIPS, STUDENTS, chipByKey } from '../../../data/classroom'
import { computeAreas } from '../../../logic/patterns'
import { shareText } from '../../../logic/share'
import type { TeacherNote } from '../../../data/types'

const DAY = 86400000
const within = (iso: string, from: number, to: number) => {
  const age = (Date.now() - new Date(iso).getTime()) / DAY
  return age >= from && age < to
}

// ------------------------------------------------------------------ shared header
function TeacherHeader({ title, sub }: { title: string; sub: string }) {
  const { t } = useT()
  return (
    <div className="px-5 pb-1 pt-2">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-sun-soft)] text-2xl">🧑‍🏫</div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[var(--color-muted)]">{t(CLASSROOM.teacher)} · {t(CLASSROOM.school)}</p>
          <p className="text-[13px] font-extrabold text-[var(--color-mango)]">{t('Teacher view')} · {t(CLASSROOM.name)}</p>
        </div>
      </div>
      <h1 className="text-[26px] leading-[1.1]">{title}</h1>
      <p className="mt-1 text-[13px] font-semibold text-[var(--color-muted)]">{sub}</p>
    </div>
  )
}

function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const id = setTimeout(onDone, 2200)
    return () => clearTimeout(id)
  }, [onDone])
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="sticky bottom-3 z-50 mx-auto w-fit whitespace-nowrap rounded-full bg-[var(--color-ink)] px-4 py-2.5 text-[13px] font-bold text-white shadow-[var(--shadow-soft)]"
    >
      {text}
    </motion.div>
  )
}

// ------------------------------------------------------------------ 1. the 30-second check-in
export function TeacherCheckin() {
  const { addTeacherNotes } = useDemo()
  const { t } = useT()
  const [picked, setPicked] = useState<Record<string, string>>({}) // studentId -> chip key
  const [open, setOpen] = useState<string | null>(null)
  const [start, setStart] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [sent, setSent] = useState<{ secs: number; n: number; parents: number; sara?: string } | null>(null)

  useEffect(() => {
    if (start === null || sent) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [start, sent])

  const secs = start === null ? 0 : Math.max(0, Math.round((now - start) / 1000))
  const count = Object.keys(picked).length
  const openStudent = STUDENTS.find((s) => s.id === open)

  const tapStudent = (id: string) => {
    if (start === null) setStart(Date.now())
    setOpen(open === id ? null : id)
  }
  const pick = (key: string) => {
    if (!open) return
    setPicked((p) => {
      const next = { ...p }
      if (next[open] === key) delete next[open]
      else next[open] = key
      return next
    })
    setOpen(null)
  }
  const send = () => {
    const date = new Date().toISOString()
    const notes: TeacherNote[] = Object.entries(picked).map(([studentId, noteKey]) => ({
      id: `tn-${studentId}-${Date.now()}`,
      studentId,
      noteKey,
      date,
      teacher: CLASSROOM.teacher,
    }))
    addTeacherNotes(notes)
    const parents = notes.filter((n) => STUDENTS.find((s) => s.id === n.studentId)?.joined).length
    setSent({ secs: Math.max(1, Math.round((Date.now() - (start ?? Date.now())) / 1000)), n: notes.length, parents, sara: picked.sara })
  }
  const again = () => {
    setPicked({}); setOpen(null); setStart(null); setSent(null)
  }

  if (sent) {
    const sara = sent.sara ? chipByKey(sent.sara) : undefined
    return (
      <div className="relative flex flex-col items-center gap-4 px-6 pb-8 pt-10 text-center">
        <Confetti />
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--color-grass-soft)] text-4xl">✅</div>
        <h2 className="text-[24px]">{t('Done in {s} seconds', { s: sent.secs })}</h2>
        <p className="text-[14px] font-semibold text-[var(--color-ink-soft)]">
          {t('{n} notes saved. {p} parents will see them in NurtureAI tonight, with an idea to try at home.', { n: sent.n, p: sent.parents })}
        </p>
        {sara && (
          <Card className="w-full p-4 text-start">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-brand)]">{t('What Sara’s parent will see')}</p>
            <p className="mt-1 text-[15px] font-bold">{sara.emoji} {t(sara.label)}</p>
            <p className="text-[13px] font-semibold text-[var(--color-muted)]">{t(sara.homeTip)}</p>
          </Card>
        )}
        <p className="text-[12px] font-semibold text-[var(--color-muted)]">{t('No typing, no forms. Families who haven’t joined yet will see notes when they join.')}</p>
        <button onClick={again} className="mt-2 rounded-full bg-[var(--color-ink)] px-6 py-3 text-sm font-bold text-white">{t('Start a new check-in')}</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <TeacherHeader title={t('This week’s check-in')} sub={t('Tap only the children who stood out. It takes about 30 seconds.')} />

      <div className="mx-5 flex items-center justify-between rounded-2xl bg-[var(--color-mango-soft)] px-4 py-3">
        <span className="text-[13px] font-bold text-[var(--color-mango)]">⏱️ {start === null ? t('Timer starts on your first tap') : t('{s} seconds', { s: secs })}</span>
        <span className="text-[13px] font-extrabold text-[var(--color-ink-soft)]">{t('{n} noted', { n: count })}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 px-5">
        {STUDENTS.map((s) => {
          const chip = picked[s.id] ? chipByKey(picked[s.id]) : undefined
          const active = open === s.id
          return (
            <button
              key={s.id}
              onClick={() => tapStudent(s.id)}
              className="relative flex flex-col items-center gap-1 rounded-2xl py-2 transition-all"
              style={{
                background: active ? 'var(--color-brand-soft)' : chip ? (chip.tone === 'win' ? 'var(--color-grass-soft)' : 'var(--color-mango-soft)') : 'var(--color-surface)',
                outline: active ? '2px solid var(--color-brand)' : 'none',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <span className="text-2xl">{s.emoji}</span>
              <span className="w-full truncate px-1 text-[11px] font-bold">{t(s.name)}</span>
              {chip && <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm shadow">{chip.emoji}</span>}
            </button>
          )
        })}
      </div>

      <AnimatePresence>
        {openStudent && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mx-5 rounded-[1.5rem] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-soft)]"
          >
            <p className="mb-3 text-[14px] font-bold">{openStudent.emoji} {t('{name} this week:', { name: t(openStudent.name) })}</p>
            <div className="grid grid-cols-2 gap-2">
              {NOTE_CHIPS.map((c) => {
                const on = picked[openStudent.id] === c.key
                const acc = c.tone === 'win' ? 'grass' : 'mango'
                return (
                  <button
                    key={c.key}
                    onClick={() => pick(c.key)}
                    className="rounded-2xl border-2 px-3 py-2.5 text-start text-[13px] font-bold"
                    style={{ borderColor: on ? accentVars(acc).color : 'var(--color-line)', background: on ? accentVars(acc).soft : 'var(--color-canvas)' }}
                  >
                    {c.emoji} {t(c.label)}
                  </button>
                )
              })}
            </div>
            {!openStudent.joined && <p className="mt-3 text-[11px] font-semibold text-[var(--color-muted)]">{t('This family hasn’t joined yet. The note waits until they do.')}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-5">
        <button
          disabled={count === 0}
          onClick={send}
          className="w-full rounded-full bg-[var(--color-ink)] py-4 font-display text-[15px] font-medium text-white shadow-[var(--shadow-soft)] disabled:opacity-40"
        >
          {count === 0 ? t('Tap a child to add a note') : t('Send {n} notes to parents', { n: count })}
        </button>
        <p className="mt-2 text-center text-[11px] font-semibold text-[var(--color-muted)]">{t('Notes are observations, never labels or diagnoses. Parents see a kind next step.')}</p>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 2. class overview
export function TeacherClass() {
  const { teacherNotes } = useDemo()
  const { t } = useT()
  const [showCode, setShowCode] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const joined = STUDENTS.filter((s) => s.joined).length

  const thisWeek = teacherNotes.filter((n) => within(n.date, 0, 7))
  const lastWeek = teacherNotes.filter((n) => within(n.date, 7, 14))
  const rows = NOTE_CHIPS.map((c) => ({
    chip: c,
    now: thisWeek.filter((n) => n.noteKey === c.key).length,
    before: lastWeek.filter((n) => n.noteKey === c.key).length,
  })).filter((r) => r.now + r.before > 0)
  const maxN = Math.max(1, ...rows.map((r) => Math.max(r.now, r.before)))
  const topWatch = rows.filter((r) => r.chip.tone === 'watch').sort((a, b) => b.now - a.now)[0]

  const gentle = STUDENTS.map((s) => {
    const watch = teacherNotes.filter((n) => n.studentId === s.id && within(n.date, 0, 21) && chipByKey(n.noteKey)?.tone === 'watch')
    const byKey = watch.reduce<Record<string, number>>((m, n) => ({ ...m, [n.noteKey]: (m[n.noteKey] ?? 0) + 1 }), {})
    const [key, n] = Object.entries(byKey).sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
    return { s, key, n }
  }).filter((x) => x.n >= 3)

  return (
    <div className="flex flex-col gap-5 pb-6">
      <TeacherHeader title={t('Your class at a glance')} sub={t('Patterns across the class, not just one child.')} />

      <div className="px-5">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold">👪 {t('Families joined')}</p>
            <p className="font-display text-[18px] font-semibold text-[var(--color-brand)]">{joined} / {STUDENTS.length}</p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--color-line)]">
            <div className="h-full rounded-full bg-[var(--color-brand)]" style={{ width: `${(joined / STUDENTS.length) * 100}%` }} />
          </div>
          <button onClick={() => setShowCode(!showCode)} className="mt-3 text-[13px] font-extrabold text-[var(--color-brand)]">
            {showCode ? t('Hide joining code') : t('Invite the other {n} families →', { n: STUDENTS.length - joined })}
          </button>
          <AnimatePresence>
            {showCode && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-3 flex items-center gap-4 rounded-2xl bg-[var(--color-canvas)] p-3">
                  <JoinPattern />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-[var(--color-muted)]">{t('Class joining code')}</p>
                    <p className="font-display text-[18px] font-semibold tracking-wide">{CLASSROOM.joinCode}</p>
                    <button onClick={async () => setToast((await shareText(t('Join {cls} on NurtureAI with code {code}', { cls: t(CLASSROOM.name), code: CLASSROOM.joinCode }))) ? t('Copied') : t('Could not share on this device'))} className="mt-2 rounded-full bg-[var(--color-grass)] px-3 py-1.5 text-[12px] font-bold text-white">
                      {t('Share code')}
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-semibold text-[var(--color-muted)]">{t('Parents join with the code. Your own phone number is never shown.')}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>

      <div className="px-5">
        <SectionTitle>{t('This week vs last week')}</SectionTitle>
        <Card className="flex flex-col gap-2.5 p-4">
          {rows.map((r) => {
            const acc = r.chip.tone === 'win' ? 'grass' : 'mango'
            return (
              <div key={r.chip.key} className="flex items-center gap-3">
                <span className="w-[42%] truncate text-[13px] font-bold">{r.chip.emoji} {t(r.chip.label)}</span>
                <div className="flex flex-1 flex-col gap-1">
                  <div className="h-2.5 rounded-full" style={{ width: `${(r.now / maxN) * 100}%`, minWidth: r.now ? 8 : 0, background: accentVars(acc).color }} />
                  <div className="h-1.5 rounded-full bg-[var(--color-line)]" style={{ width: `${(r.before / maxN) * 100}%`, minWidth: r.before ? 6 : 0 }} />
                </div>
                <span className="w-8 text-end text-[13px] font-extrabold">{r.now}</span>
              </div>
            )
          })}
          <p className="text-[11px] font-semibold text-[var(--color-muted)]">{t('Coloured bar: this week. Grey bar: last week.')}</p>
        </Card>
      </div>

      {topWatch && topWatch.now >= 3 && CLASS_TIPS[topWatch.chip.key] && (
        <div className="px-5">
          <div className="flex items-start gap-3 rounded-2xl p-4" style={{ background: 'var(--color-grape-soft)' }}>
            <span className="text-lg">✨</span>
            <div>
              <p className="text-[13px] font-extrabold" style={{ color: 'var(--color-grape)' }}>
                {t('{n} children were {label} this week', { n: topWatch.now, label: t(topWatch.chip.label).toLowerCase() })}
              </p>
              <p className="text-[12px] font-semibold leading-snug text-[var(--color-ink-soft)]">{t(CLASS_TIPS[topWatch.chip.key])}</p>
            </div>
          </div>
        </div>
      )}

      {gentle.length > 0 && (
        <div className="px-5">
          <SectionTitle>{t('May need a gentle check-in')}</SectionTitle>
          {gentle.map(({ s, key, n }) => (
            <Card key={s.id} className="flex items-center gap-3 p-4">
              <span className="text-3xl">{s.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">{t(s.name)}</p>
                <p className="text-[12px] font-semibold leading-snug text-[var(--color-muted)]">
                  {t('“{label}” {n} times in 3 weeks. Consider a quiet chat, or ask the school counsellor. This is a pattern, not a diagnosis.', { label: t(chipByKey(key)?.label ?? ''), n })}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="px-5">
        <div className="flex items-start gap-3 rounded-2xl bg-[var(--color-brand-soft)] px-4 py-3">
          <span className="text-lg">🔒</span>
          <p className="text-[12px] font-semibold leading-snug text-[var(--color-brand-strong)]">{t('You only see your own class. Parents decide whether their home check-ins are shared with school.')}</p>
        </div>
      </div>
      <AnimatePresence>{toast && <Toast text={toast} onDone={() => setToast(null)} />}</AnimatePresence>
    </div>
  )
}

// A decorative joining pattern (the real app would show a scannable QR code).
function JoinPattern() {
  const cells = useMemo(() => {
    const out: boolean[] = []
    let x = 7
    for (let i = 0; i < 81; i++) {
      x = (x * 31 + 17) % 97
      out.push(x % 3 !== 0)
    }
    return out
  }, [])
  return (
    <div className="grid h-20 w-20 shrink-0 grid-cols-9 gap-[2px] rounded-xl bg-white p-1.5">
      {cells.map((on, i) => {
        const r = Math.floor(i / 9), c = i % 9
        const corner = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3)
        return <div key={i} className="rounded-[1px]" style={{ background: corner || on ? 'var(--color-ink)' : 'transparent' }} />
      })}
    </div>
  )
}

// ------------------------------------------------------------------ 3. meeting summaries list
export function TeacherMeetings() {
  const { teacherNotes } = useDemo()
  const navigate = useNavigate()
  const { t } = useT()
  const withNotes = (id: string) => teacherNotes.filter((n) => n.studentId === id).length
  const sorted = [...STUDENTS].sort((a, b) => withNotes(b.id) - withNotes(a.id))
  return (
    <div className="flex flex-col gap-4 pb-6">
      <TeacherHeader title={t('Parent-teacher meetings')} sub={t('A one-page summary for every child, ready before the meeting. No writing needed.')} />
      <div className="mx-5 flex items-center gap-3 rounded-2xl bg-[var(--color-grass-soft)] px-4 py-3">
        <span className="text-xl">📄</span>
        <p className="text-[13px] font-bold text-[var(--color-grass)]">{t('{n} summaries ready', { n: STUDENTS.length })}</p>
      </div>
      <div className="flex flex-col gap-2.5 px-5">
        {sorted.map((s) => {
          const n = withNotes(s.id)
          return (
            <Card key={s.id} onClick={() => navigate(`/app/school/meetings/${s.id}`)} className="flex items-center gap-3 px-4 py-3">
              <span className="text-2xl">{s.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">{t(s.name)}</p>
                <p className="text-[12px] font-semibold text-[var(--color-muted)]">
                  {t('{n} notes this term', { n })}
                  {s.linkedChildId ? ` · ${t('home check-ins linked')}` : !s.joined ? ` · ${t('family not joined')}` : ''}
                </p>
              </div>
              <span className="text-xl text-[var(--color-muted)]">›</span>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 4. one child's meeting summary
export function MeetingSummary() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notesFor, children, observationsFor, assessmentFor, sharing, shareSummary } = useDemo()
  const { t, rtl } = useT()
  const [toast, setToast] = useState<string | null>(null)
  const s = STUDENTS.find((x) => x.id === id)
  if (!s) return null
  const notes = notesFor(s.id)
  const child = s.linkedChildId ? children.find((c) => c.id === s.linkedChildId) : undefined
  const shared = child ? sharing[child.id] !== false : false
  const areas = child && shared ? computeAreas(child, observationsFor(child.id), assessmentFor(child.id)) : []
  const obs = child ? observationsFor(child.id) : []
  const avgRead = obs.length ? Math.round(obs.reduce((a, o) => a + o.readingMinutes, 0) / obs.length) : 0

  const win = notes.map((n) => chipByKey(n.noteKey)).find((c) => c?.tone === 'win')
  const watch = notes.map((n) => chipByKey(n.noteKey)).find((c) => c?.tone === 'watch')
  const strongest = [...areas].sort((a, b) => b.score - a.score)[0]
  const toWatch = areas.find((a) => a.status === 'monitor' || a.status === 'attention')

  return (
    <div className="flex flex-col gap-4 pb-6">
      <div className="flex items-center gap-3 px-5 pt-2">
        <button onClick={() => navigate('/app/school/meetings')} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface)] text-lg shadow-[var(--shadow-card)]">{rtl ? '›' : '‹'}</button>
        <div className="flex-1">
          <h2 className="text-[20px] leading-tight">{s.emoji} {t('{name}’s summary', { name: t(s.name) })}</h2>
          <p className="text-xs font-semibold text-[var(--color-muted)]">{t(CLASSROOM.name)} · {t('Prepared automatically')}</p>
        </div>
      </div>

      <div className="px-5">
        <SectionTitle>{t('What school saw')}</SectionTitle>
        <Card className="flex flex-col gap-2 p-4">
          {notes.length === 0 && <p className="text-[13px] font-semibold text-[var(--color-muted)]">{t('No notes yet this term.')}</p>}
          {notes.slice(0, 5).map((n) => {
            const c = chipByKey(n.noteKey)
            if (!c) return null
            const days = Math.max(0, Math.round((Date.now() - new Date(n.date).getTime()) / DAY))
            return (
              <div key={n.id} className="flex items-center justify-between">
                <span className="text-[13px] font-bold">{c.emoji} {t(c.label)}</span>
                <span className="text-[12px] font-semibold text-[var(--color-muted)]">{days === 0 ? t('today') : days === 1 ? t('yesterday') : t('{n} days ago', { n: days })}</span>
              </div>
            )
          })}
        </Card>
      </div>

      <div className="px-5">
        <SectionTitle>{t('What home saw')}</SectionTitle>
        <Card className="p-4">
          {child && shared ? (
            <div className="flex flex-col gap-2">
              <p className="text-[12px] font-semibold text-[var(--color-muted)]">{t('{n} check-ins from home, shared by the parent', { n: obs.length })}</p>
              {areas.filter((a) => a.measured).slice(0, 3).map((a) => (
                <div key={a.key} className="flex items-center justify-between">
                  <span className="text-[13px] font-bold">{a.emoji} {t(a.label)}</span>
                  <StatusBadge status={a.status} />
                </div>
              ))}
              <p className="text-[12px] font-semibold text-[var(--color-ink-soft)]">{t('Reads about {n} minutes a day at home.', { n: avgRead })}</p>
            </div>
          ) : child ? (
            <p className="text-[13px] font-semibold text-[var(--color-muted)]">🔒 {t('The parent has chosen not to share home check-ins.')}</p>
          ) : s.joined ? (
            <p className="text-[13px] font-semibold text-[var(--color-muted)]">{t('Sample student: this demo has no home check-ins for this child.')}</p>
          ) : (
            <p className="text-[13px] font-semibold text-[var(--color-muted)]">{t('This family hasn’t joined yet. Share the class code at the meeting.')}</p>
          )}
        </Card>
      </div>

      <div className="px-5">
        <SectionTitle>{t('Talking points')}</SectionTitle>
        <Card className="flex flex-col gap-3 p-4">
          <Point emoji="🌟" label={t('Start with a win')} text={win ? t(win.label) : strongest ? t(strongest.label) : t('Ask the parent what they are proud of this term.')} />
          <Point emoji="👀" label={t('One thing to watch')} text={watch ? t(watch.label) : toWatch ? t(toWatch.label) : t('Nothing worrying this term.')} />
          <Point emoji="🏠" label={t('Try at home')} text={t((watch ?? win)?.homeTip ?? 'Ten minutes of reading together, most evenings.')} />
          <Point emoji="🏫" label={t('Try at school')} text={watch && CLASS_TIPS[watch.key] ? t(CLASS_TIPS[watch.key]) : t('Keep praising effort, not just results.')} />
        </Card>
      </div>

      <div className="px-5">
        <button onClick={() => { if (child) { shareSummary(s.id); setToast(t('Shared inside the app')) } else setToast(t('Sample student: no parent to send to')) }} className="w-full rounded-full bg-[var(--color-grass)] py-3.5 font-display text-[15px] font-medium text-white">
          {t('Share with parent in the app')}
        </button>
        <p className="mt-2 text-center text-[11px] font-semibold text-[var(--color-muted)]">{t('Observations to start a conversation, never a diagnosis.')}</p>
      </div>
      <AnimatePresence>{toast && <Toast text={toast} onDone={() => setToast(null)} />}</AnimatePresence>
    </div>
  )
}

function Point({ emoji, label, text }: { emoji: string; label: string; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-xl">{emoji}</span>
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-muted)]">{label}</p>
        <p className="text-[14px] font-bold leading-snug">{text}</p>
      </div>
    </div>
  )
}
