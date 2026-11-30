// Core domain model for the NurtureAI demo.

export type DomainKey =
  | 'reading'
  | 'attention'
  | 'social'
  | 'learning_habits'
  | 'language'
  | 'screen_habits'

export type StatusKey = 'strong' | 'developing' | 'monitor' | 'attention'
export type TrendKey = 'up' | 'flat' | 'down'

export type SchoolType =
  | 'Private school'
  | 'Public school'
  | 'Montessori'
  | 'International school'
  | 'Home / other'

export interface Child {
  id: string
  name: string
  emoji: string
  accent: string // css var token name, e.g. 'grape'
  age: number
  grade: string
  languages: string[]
  schoolType: SchoolType
  interests: string[] // free tags, e.g. ['Animals', 'Drawing']
  concerns: DomainKey[]
  createdAt: string
  temperament?: Temperament
  bestTime?: BestTime
  // true for profiles made in the app; the seeded story children stay read-only
  custom?: boolean
}

export type Temperament = 'shy' | 'outgoing' | 'energetic' | 'calm'
export type BestTime = 'morning' | 'afternoon' | 'evening'

export type FocusLevel = 'poor' | 'ok' | 'good'
export type SleepLevel = 'poor' | 'ok' | 'good'
export type Mood = 'low' | 'neutral' | 'positive'
export type Homework = 'independent' | 'needed_help' | 'not_done'

export interface Observation {
  id: string
  childId: string
  date: string // ISO
  readingMinutes: number
  focus: FocusLevel
  sleep: SleepLevel
  screenHours: number
  mood: Mood
  homework: Homework
  note?: string
}

// answer scale: 0 = concern, 1 = sometimes, 2 = mostly, 3 = strong
export interface AssessmentAnswers {
  childId: string
  values: Record<string, 0 | 1 | 2 | 3>
  completedAt: string
}

export interface DevelopmentArea {
  key: DomainKey
  label: string
  emoji: string
  status: StatusKey
  trend: TrendKey
  score: number // 0-100, for sparkline / bar
  measured: boolean // false until the parent has answered or logged something for this area
  blurb: string
}

export interface Activity {
  id: string
  title: string
  emoji: string
  domain: DomainKey
  interestTag: string // matches a child interest, or 'any'
  durationMin: number
  accent: string
  description: string
  steps: string[]
  parentExplanation: string
}

export interface WeekPlanItem {
  week: number
  title: string
  detail: string
}

export interface Professional {
  id: string
  name: string
  role: string
  emoji: string
  accent: string
  specialties: string[]
  city: string
  rating: number
  reviews: number
  credentials: string
  languages: string[]
  nextSlot: string
  feePkr: string
  verified: boolean
}

export interface WeeklyReport {
  childName: string
  rangeLabel: string
  headline: string
  wins: string[]
  watch: string[]
  focusNext: string
  metrics: { label: string; value: string; delta: string; positive: boolean }[]
  referral?: string
}

// ---------- schools (teacher view)
export type NoteTone = 'win' | 'watch'

export interface TeacherNote {
  id: string
  studentId: string // classroom student id; Sara's is 'sara' so it links to her parent's app
  noteKey: string // key into NOTE_CHIPS
  date: string // ISO
  teacher: string
}

export interface ClassStudent {
  id: string
  name: string
  emoji: string
  joined: boolean // family has joined NurtureAI through the class QR or WhatsApp link
  linkedChildId?: string // a child profile in this demo
}

// ---------- special-needs mode
export interface TherapyGoal {
  id: string
  emoji: string
  text: string
  from: string // who set it, e.g. 'Ms. Hina, speech therapist'
  baseline: number // where the child started, out of `target`
  current: number
  target: number
  days: boolean[] // practised on each of the last 7 days, oldest first
}

export interface TriggerLog {
  id: string
  date: string
  before: string
  what: string
  helped: string
}

export interface SupportPlan {
  needs: string[] // as told by the parent and the child's professionals, never inferred by the app
  therapist?: string
  goals: TherapyGoal[]
  triggers: TriggerLog[]
}
