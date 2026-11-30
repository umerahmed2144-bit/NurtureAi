import type { ClassStudent, DomainKey, NoteTone } from './types'

// The demo pilot class. Fictional school and children; Sara links to her parent's app.
export const CLASSROOM = {
  name: 'Class 3B',
  school: 'Sunrise School, Lahore',
  teacher: 'Ms. Ayesha',
  joinCode: '3B-SUN-24',
}

const S = (id: string, name: string, emoji: string, joined = true, linkedChildId?: string): ClassStudent => ({ id, name, emoji, joined, linkedChildId })

export const STUDENTS: ClassStudent[] = [
  S('sara', 'Sara', '🦊', true, 'sara'),
  S('ali', 'Ali', '🐯'),
  S('fatima', 'Fatima', '🦋'),
  S('hamza', 'Hamza', '🐻'),
  S('zoya', 'Zoya', '🐰'),
  S('bilal', 'Bilal', '🦁', false),
  S('inaya', 'Inaya', '🐱'),
  S('usman', 'Usman', '🐶'),
  S('hania', 'Hania', '🐼'),
  S('rayyan', 'Rayyan', '🐵', false),
  S('maryam', 'Maryam', '🦄'),
  S('daniyal', 'Daniyal', '🐸'),
  S('aleena', 'Aleena', '🐨', false),
  S('saad', 'Saad', '🐺'),
  S('noor', 'Noor', '🐥'),
  S('ibrahim', 'Ibrahim', '🐲', false),
  S('eman', 'Eman', '🐞'),
  S('musa', 'Musa', '🐢'),
  S('areeba', 'Areeba', '🐙', false),
  S('taha', 'Taha', '🦉'),
  S('laiba', 'Laiba', '🐝'),
  S('faris', 'Faris', '🦒', false),
  S('mahnoor', 'Mahnoor', '🐳'),
  S('yahya', 'Yahya', '🦔'),
]

export interface NoteChip {
  key: string
  emoji: string
  label: string
  tone: NoteTone
  domain: DomainKey
  homeTip: string // the next step the parent sees
}

export const NOTE_CHIPS: NoteChip[] = [
  { key: 'reading', emoji: '📚', label: 'Great reading', tone: 'win', domain: 'reading', homeTip: 'Ask them to read you one page tonight and praise the effort.' },
  { key: 'helped', emoji: '🤝', label: 'Helped a friend', tone: 'win', domain: 'social', homeTip: 'Tell them you heard they helped a friend today.' },
  { key: 'focused', emoji: '🎯', label: 'Focused well', tone: 'win', domain: 'attention', homeTip: 'Try a 10-minute task at home with no screens nearby.' },
  { key: 'tried', emoji: '🌟', label: 'Tried something new', tone: 'win', domain: 'learning_habits', homeTip: 'Ask what new thing they tried and how it felt.' },
  { key: 'restless', emoji: '🌀', label: 'Restless', tone: 'watch', domain: 'attention', homeTip: 'A short run or game before homework can help them settle.' },
  { key: 'tired', emoji: '😴', label: 'Tired', tone: 'watch', domain: 'learning_habits', homeTip: 'Check bedtime this week; aim for the same time each night.' },
  { key: 'sad', emoji: '😔', label: 'Seemed sad', tone: 'watch', domain: 'social', homeTip: 'Find a calm moment to ask about their day, without pressure.' },
  { key: 'unfinished', emoji: '📝', label: 'Didn’t finish work', tone: 'watch', domain: 'learning_habits', homeTip: 'Sit nearby for the first 5 minutes of homework.' },
]

export const chipByKey = (k: string) => NOTE_CHIPS.find((c) => c.key === k)

// Class-wide suggestions for the teacher when a note repeats across the class.
export const CLASS_TIPS: Record<string, string> = {
  restless: 'Try a 2-minute movement break after lunch, before the next lesson.',
  tired: 'Many tired notes: share a gentle bedtime reminder with parents this week.',
  sad: 'A short “how are you feeling?” circle at the start of the day can help.',
  unfinished: 'Split the next task into two short parts with a check-in between.',
}

// ---------- special-needs mode
export const SUPPORT_NEEDS = [
  'Autism',
  'ADHD',
  'Speech or language delay',
  'Learning difficulty (e.g. dyslexia)',
  'Down syndrome',
  'Physical disability',
  'Hearing or vision',
  'Being assessed',
] as const

export const DEFAULT_GOAL: Record<string, { emoji: string; text: string }> = {
  Autism: { emoji: '🗓️', text: 'Follows the morning picture schedule' },
  ADHD: { emoji: '⏱️', text: 'Stays with one task for 5 minutes' },
  'Speech or language delay': { emoji: '🗣️', text: 'Asks for things with 2 words' },
  'Learning difficulty (e.g. dyslexia)': { emoji: '🔤', text: 'Reads 5 sight words' },
  'Down syndrome': { emoji: '🧩', text: 'Finishes a 3-step activity' },
  'Physical disability': { emoji: '💪', text: 'Does the home exercises' },
  'Hearing or vision': { emoji: '👂', text: 'Uses the agreed signs at home' },
  'Being assessed': { emoji: '📓', text: 'Notes what helps on hard days' },
}

export const BEFORE_OPTS = ['Loud place', 'Change in routine', 'Tired', 'Hungry', 'Screen turned off', 'Waiting'] as const
export const WHAT_OPTS = ['Meltdown', 'Covered ears', 'Ran away', 'Hit or kicked', 'Shut down'] as const
export const HELPED_OPTS = ['Quiet corner', 'Headphones', 'Deep-pressure hug', 'Visual timer', 'Favourite toy'] as const

export interface Routine {
  key: string
  emoji: string
  label: string
  steps: { emoji: string; text: string }[]
  story: string[]
}

export const ROUTINES: Routine[] = [
  {
    key: 'morning', emoji: '🌅', label: 'Morning',
    steps: [{ emoji: '🛏️', text: 'Wake up' }, { emoji: '🚽', text: 'Toilet' }, { emoji: '🪥', text: 'Brush teeth' }, { emoji: '👕', text: 'Get dressed' }, { emoji: '🍳', text: 'Breakfast' }],
    story: ['Every morning I wake up in my bed.', 'I go to the toilet and brush my teeth.', 'Then I put on my clothes.', 'I eat breakfast with my family.', 'Doing the same steps every day helps me feel calm.'],
  },
  {
    key: 'school', emoji: '🏫', label: 'Going to school',
    steps: [{ emoji: '🎒', text: 'Pack bag' }, { emoji: '👟', text: 'Shoes on' }, { emoji: '🚗', text: 'Car ride' }, { emoji: '👋', text: 'Say goodbye' }, { emoji: '🧑‍🏫', text: 'Meet teacher' }],
    story: ['I pack my bag and put on my shoes.', 'We ride to school in the car.', 'At the gate I say goodbye to Ammi.', 'My teacher says hello to me.', 'After school, Ammi comes back to pick me up.'],
  },
  {
    key: 'haircut', emoji: '✂️', label: 'Haircut',
    steps: [{ emoji: '🪑', text: 'Sit in chair' }, { emoji: '🧣', text: 'Cape on' }, { emoji: '✂️', text: 'Snip snip' }, { emoji: '🎧', text: 'Headphones if loud' }, { emoji: '🍭', text: 'All done' }],
    story: ['Today I am going to get a haircut.', 'I sit in a big chair and wear a cape.', 'The scissors go snip snip. It does not hurt.', 'If the machine is loud, I can wear my headphones.', 'When it is finished, I get a treat.'],
  },
  {
    key: 'eid', emoji: '🌙', label: 'Eid visit',
    steps: [{ emoji: '👘', text: 'New clothes' }, { emoji: '🚗', text: 'Drive to Nani’s' }, { emoji: '🤗', text: 'Say salaam' }, { emoji: '🍬', text: 'Eidi and sweets' }, { emoji: '🛋️', text: 'Quiet room break' }],
    story: ['On Eid I wear my new clothes.', 'We drive to Nani’s house.', 'There will be many people and it may be noisy.', 'I can say salaam and get Eidi.', 'If I need a break, I can sit in the quiet room.'],
  },
]
