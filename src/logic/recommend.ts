import { ACTIVITY_LIBRARY } from '../data/activities'
import { INTERESTS, interestEmoji } from '../data/profile'
import type { Vars } from '../i18n'
import type { Activity, Child, DevelopmentArea, DomainKey } from '../data/types'

export interface Recommendation extends Activity {
  matchedInterest?: string
  // special-needs mode: one picture per step, so the steps can be followed without reading
  stepIcons?: string[]
}

// Templates cover every area for any interest, including one a parent types in.
// {interest} and {name} are filled in by t() so they translate.
interface Template {
  title: string
  accent: string
  description: string
  steps: string[]
  why: string
  // the same idea in three single instructions
  short: { icon: string; text: string }[]
}

export const TEMPLATES: Record<DomainKey, Template> = {
  reading: {
    title: '{interest} Word Hunt',
    accent: 'mango',
    description: 'Read something short about {interest} together and hunt for new words.',
    steps: ['Find a short page or label about {interest}.', 'Read it aloud, taking turns.', 'Circle three new words and guess what they mean.', 'Use one of them in a silly sentence.'],
    why: '{name} loves {interest}, so reading practice starts from something already exciting.',
    short: [{ icon: '👀', text: 'Look at one picture of {interest}.' }, { icon: '👉', text: 'Point and say one word.' }, { icon: '🎉', text: 'Celebrate and stop.' }],
  },
  attention: {
    title: '{interest} Focus Rounds',
    accent: 'grass',
    description: 'Short rounds of one task, with a {interest} break in between.',
    steps: ['Pick one small task and set a short timer.', 'Work only on that until it rings.', 'Take a one-minute {interest} break.', 'Play one more round, then finish.'],
    why: 'Short rounds with a clear end are easier to finish, and {interest} gives {name} a reason to come back.',
    short: [{ icon: '⏱️', text: 'Set a timer for two minutes.' }, { icon: '✋', text: 'Do one thing about {interest}.' }, { icon: '🎉', text: 'Timer rings: all done.' }],
  },
  social: {
    title: '{interest} Together Time',
    accent: 'sky',
    description: 'A simple turn-taking game about {interest} for two or more people.',
    steps: ['Sit with one other person.', 'Take turns sharing one thing about {interest}.', 'Ask each other one question.', 'Say one kind thing at the end.'],
    why: 'Talking is easier for {name} when the topic is {interest}.',
    short: [{ icon: '🪑', text: 'Sit next to each other.' }, { icon: '🔁', text: 'My turn, then your turn.' }, { icon: '👋', text: 'Wave and finish.' }],
  },
  language: {
    title: 'Tell Me About {interest}',
    accent: 'brand',
    description: 'Describe {interest} in your own words, in any language you use at home.',
    steps: ['Choose a picture or object about {interest}.', 'Ask: what is happening here?', 'Repeat the answer and add one new word.', 'Swap: now {name} asks you.'],
    why: 'Adding one word at a time builds language without pressure, and {interest} keeps it fun.',
    short: [{ icon: '🖼️', text: 'Show one picture of {interest}.' }, { icon: '💬', text: 'Say two words together.' }, { icon: '🎉', text: 'Celebrate and stop.' }],
  },
  learning_habits: {
    title: '{interest} Routine Chart',
    accent: 'grape',
    description: 'A homework routine drawn as a {interest} chart.',
    steps: ['Draw three boxes: start, work, finish.', 'Decorate them with {interest}.', 'Tick each box as it is done.', 'Keep the chart where {name} can see it.'],
    why: 'A routine {name} helped design is easier to follow than one that is given.',
    short: [{ icon: '🗓️', text: 'Look at the chart.' }, { icon: '✏️', text: 'Do one box.' }, { icon: '✅', text: 'Tick it and stop.' }],
  },
  screen_habits: {
    title: '{interest} Screen Swap',
    accent: 'coral',
    description: 'Swap one screen slot for a hands-on {interest} activity.',
    steps: ['Choose one screen slot to swap today.', 'Put out something about {interest} first.', 'Play together for the first few minutes.', 'Let {name} choose tomorrow’s swap.'],
    why: 'Swapping works better than removing, and {interest} gives {name} something to move towards.',
    short: [{ icon: '📵', text: 'Screen off, timer on.' }, { icon: '🤲', text: 'Play with {interest}.' }, { icon: '🎉', text: 'All done.' }],
  },
}

const ORDER: DomainKey[] = ['reading', 'attention', 'language', 'social', 'learning_habits', 'screen_habits']

// Goals the parent chose come first, then measured areas that need care, then the rest.
export function priorityDomains(child: Child, areas: DevelopmentArea[]): DomainKey[] {
  const flagged = areas
    .filter((a) => a.measured && (a.status === 'monitor' || a.status === 'attention'))
    .sort((a, b) => a.score - b.score)
    .map((a) => a.key)
  return Array.from(new Set([...child.concerns, ...flagged, ...ORDER]))
}

// Younger children get shorter sessions.
export const minutesForAge = (age: number) => (age <= 6 ? 8 : age <= 9 ? 12 : 15)

function fromTemplate(domain: DomainKey, interest: string, child: Child, support: boolean): Recommendation {
  const x = TEMPLATES[domain]
  return {
    id: `${domain}-${interest}`,
    title: x.title,
    emoji: interestEmoji(interest),
    domain,
    interestTag: interest,
    matchedInterest: interest,
    durationMin: support ? 5 : minutesForAge(child.age),
    accent: x.accent,
    description: x.description,
    steps: support ? x.short.map((s) => s.text) : x.steps,
    stepIcons: support ? x.short.map((s) => s.icon) : undefined,
    parentExplanation: x.why,
  }
}

// Deterministic, interest-aware matching. A hand-written activity is used when it
// fits both the area and one of the child's interests; otherwise the template for
// that area is built around the child's next interest. Every area appears once.
export function recommendActivities(child: Child, areas: DevelopmentArea[], limit = 3, support = false): Recommendation[] {
  const interests = child.interests.length ? child.interests : ['Stories']
  let next = 0
  return priorityDomains(child, areas)
    .slice(0, limit)
    .map((domain) => {
      const hand = support ? undefined : ACTIVITY_LIBRARY.find((a) => a.domain === domain && interests.includes(a.interestTag))
      if (hand) return { ...hand, matchedInterest: hand.interestTag }
      return fromTemplate(domain, interests[next++ % interests.length], child, support)
    })
}

// One activity for one area, e.g. the step that follows a teacher's note.
export function activityFor(domain: DomainKey, child: Child, areas: DevelopmentArea[], support = false): Recommendation {
  return recommendActivities({ ...child, concerns: [domain] }, areas, 1, support)[0]
}

// Words for t(): `title` keeps the capital, `body` reads naturally inside a sentence.
// Interests a parent typed keep their own spelling (they may be names).
export function activityVars(r: Recommendation | undefined, name: string, t: (en: string) => string): { title: Vars; body: Vars } {
  const key = r?.matchedInterest ?? ''
  const label = key ? t(key) : ''
  const plain = INTERESTS.some((i) => i.key === key) ? label.toLowerCase() : label
  return { title: { name, interest: label }, body: { name, interest: plain } }
}
