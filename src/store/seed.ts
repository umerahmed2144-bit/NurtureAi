import { SEED_CHILDREN } from '../data/children'
import type { AssessmentAnswers, Observation, SupportPlan, TeacherNote } from '../data/types'

const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString()
}

// Deterministic 4-week history so dashboard trends read the way the proposal
// describes (reading rising, attention flat, screen high).
function saraObservations(): Observation[] {
  // oldest -> newest, ~3 per week for 4 weeks. Tuned so the dashboard reads the
  // way the proposal describes: reading Developing ↑, attention Needs monitoring
  // (the gentle-referral trigger), screen habits Needs attention (improving).
  const reading = [11, 13, 12, 15, 14, 17, 19, 18, 22, 23, 24, 26]
  const focus: Observation['focus'][] = [
    'good', 'ok', 'poor', 'ok', 'good', 'poor', 'good', 'ok', 'poor', 'ok', 'good', 'poor',
  ]
  const screen = [4.0, 3.9, 3.7, 3.5, 3.3, 3.1, 2.9, 2.8, 2.6, 2.5, 2.4, 2.3]
  const homework: Observation['homework'][] = [
    'needed_help', 'needed_help', 'needed_help', 'needed_help', 'needed_help', 'needed_help',
    'independent', 'independent', 'needed_help', 'independent', 'independent', 'independent',
  ]
  return reading.map((r, i) => ({
    id: `sara-obs-${i}`,
    childId: 'sara',
    date: daysAgo((reading.length - 1 - i) * 2 + 1),
    readingMinutes: r,
    focus: focus[i],
    sleep: i % 3 === 0 ? 'ok' : 'good',
    screenHours: screen[i],
    mood: i % 5 === 0 ? 'neutral' : 'positive',
    homework: homework[i],
  }))
}

function ahmedObservations(): Observation[] {
  const focus: Observation['focus'][] = ['poor', 'ok', 'poor', 'poor', 'ok', 'poor', 'ok', 'ok']
  const screen = [4.2, 4.0, 4.3, 3.9, 3.8, 3.7, 3.6, 3.5]
  return focus.map((f, i) => ({
    id: `ahmed-obs-${i}`,
    childId: 'ahmed',
    date: daysAgo((focus.length - 1 - i) * 2 + 1),
    readingMinutes: 12 + (i % 3),
    focus: f,
    sleep: 'ok',
    screenHours: screen[i],
    mood: i % 2 === 0 ? 'positive' : 'neutral',
    homework: i % 3 === 0 ? 'not_done' : 'needed_help',
  }))
}

function zainObservations(): Observation[] {
  const mood: Observation['mood'][] = ['low', 'neutral', 'low', 'neutral', 'positive', 'neutral', 'positive', 'positive']
  return mood.map((m, i) => ({
    id: `zain-obs-${i}`,
    childId: 'zain',
    date: daysAgo((mood.length - 1 - i) * 2 + 1),
    readingMinutes: 8 + i,
    focus: i < 3 ? 'poor' : i < 6 ? 'ok' : 'good',
    sleep: i % 3 === 0 ? 'poor' : 'ok',
    screenHours: 2.5 - i * 0.1,
    mood: m,
    homework: 'needed_help',
  }))
}

export function seedObservations(): Observation[] {
  return [...saraObservations(), ...ahmedObservations(), ...zainObservations()]
}

// ---------- teacher notes for Class 3B (relative to "now" so "this week" always has data)
export function seedTeacherNotes(): TeacherNote[] {
  const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString()
  const n = (studentId: string, noteKey: string, d: number): TeacherNote => ({
    id: `tn-${studentId}-${noteKey}-${d}`,
    studentId,
    noteKey,
    date: ago(d),
    teacher: 'Ms. Ayesha',
  })
  return [
    // Sara: a win her parent sees on Home
    n('sara', 'reading', 2),
    n('sara', 'tried', 9),
    n('sara', 'restless', 16),
    // a class-wide pattern this week: restless after lunch
    n('ali', 'restless', 1), n('usman', 'restless', 2), n('saad', 'restless', 2), n('taha', 'restless', 3), n('daniyal', 'restless', 4),
    n('ali', 'restless', 9), n('noor', 'restless', 10),
    // wins across the class
    n('fatima', 'helped', 1), n('maryam', 'reading', 3), n('inaya', 'focused', 4), n('zoya', 'tried', 8), n('eman', 'helped', 11),
    // Hamza: a gentle, repeated pattern over three weeks (counsellor may want a quiet chat)
    n('hamza', 'sad', 2), n('hamza', 'sad', 9), n('hamza', 'sad', 15), n('hamza', 'unfinished', 16),
  ]
}

// ---------- special-needs plan for Zain
export function seedPlans(): Record<string, SupportPlan> {
  const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString()
  return {
    zain: {
      needs: ['Autism', 'Speech or language delay'],
      therapist: 'Ms. Hina, speech therapist',
      goals: [
        { id: 'g1', emoji: '🗣️', text: 'Asks for things with 2 words', from: 'Ms. Hina, speech therapist', baseline: 1, current: 3, target: 5, days: [true, true, false, true, true, false, false] },
        { id: 'g2', emoji: '⏳', text: 'Waits for his turn for 1 minute', from: 'Ms. Hina, speech therapist', baseline: 0, current: 2, target: 5, days: [true, false, true, false, true, true, false] },
        { id: 'g3', emoji: '🗓️', text: 'Follows the morning picture schedule', from: 'Parent goal', baseline: 1, current: 4, target: 5, days: [true, true, true, true, false, true, false] },
      ],
      triggers: [
        { id: 't1', date: ago(1), before: 'Loud place', what: 'Covered ears', helped: 'Headphones' },
        { id: 't2', date: ago(3), before: 'Change in routine', what: 'Meltdown', helped: 'Quiet corner' },
        { id: 't3', date: ago(5), before: 'Loud place', what: 'Meltdown', helped: 'Quiet corner' },
        { id: 't4', date: ago(8), before: 'Screen turned off', what: 'Meltdown', helped: 'Visual timer' },
        { id: 't5', date: ago(10), before: 'Loud place', what: 'Ran away', helped: 'Quiet corner' },
      ],
    },
  }
}

export function seedAssessments(): AssessmentAnswers[] {
  return [
    {
      childId: 'sara',
      completedAt: daysAgo(26),
      values: {
        read_indep: 1,
        read_words: 2,
        attn_15: 1,
        attn_instr: 1,
        soc_peers: 3,
        soc_group: 2,
        lang_express: 3,
        lang_follow: 2,
        hab_when: 2,
        hab_distract: 1,
      },
    },
    {
      childId: 'ahmed',
      completedAt: daysAgo(22),
      values: {
        read_indep: 2,
        read_words: 2,
        attn_15: 0,
        attn_instr: 1,
        soc_peers: 2,
        soc_group: 3,
        lang_express: 2,
        lang_follow: 2,
        hab_when: 1,
        hab_distract: 0,
      },
    },
  ]
}

export function seedChildren() {
  return SEED_CHILDREN.map((c) => ({ ...c }))
}
