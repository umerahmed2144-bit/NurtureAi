import type { BestTime, Temperament } from './types'

// Everything the profile maker offers. Labels are English keys for t().
export const AVATARS: { emoji: string; accent: string }[] = [
  { emoji: '🦊', accent: 'mango' },
  { emoji: '🐨', accent: 'sky' },
  { emoji: '🐸', accent: 'grass' },
  { emoji: '🦄', accent: 'grape' },
  { emoji: '🐢', accent: 'grass' },
  { emoji: '🦋', accent: 'brand' },
  { emoji: '🐼', accent: 'brand' },
  { emoji: '🦁', accent: 'mango' },
  { emoji: '🐰', accent: 'coral' },
  { emoji: '🐯', accent: 'mango' },
  { emoji: '🦉', accent: 'grape' },
  { emoji: '🐬', accent: 'sky' },
]

export const INTERESTS: { key: string; emoji: string }[] = [
  { key: 'Animals', emoji: '🐾' },
  { key: 'Stories', emoji: '📚' },
  { key: 'Drawing', emoji: '🎨' },
  { key: 'Cricket', emoji: '🏏' },
  { key: 'Football', emoji: '⚽' },
  { key: 'Space', emoji: '🚀' },
  { key: 'Music', emoji: '🎵' },
  { key: 'Building', emoji: '🧱' },
  { key: 'Cars', emoji: '🚗' },
  { key: 'Cooking', emoji: '🍳' },
  { key: 'Dinosaurs', emoji: '🦕' },
  { key: 'Nature', emoji: '🌱' },
]
export const interestEmoji = (key: string) => INTERESTS.find((i) => i.key === key)?.emoji ?? '⭐'

export const TEMPERAMENTS: { key: Temperament; emoji: string; label: string; tip: string }[] = [
  { key: 'shy', emoji: '🐣', label: 'Takes time to warm up', tip: 'Start with just the two of you, and let {name} watch first.' },
  { key: 'outgoing', emoji: '🎈', label: 'Loves company', tip: 'Invite a brother, sister or cousin to join in.' },
  { key: 'energetic', emoji: '⚡', label: 'Always on the move', tip: 'Begin with two minutes of jumping or running.' },
  { key: 'calm', emoji: '🍃', label: 'Quiet and steady', tip: 'Pick a quiet corner and go slowly.' },
]
export const temperamentTip = (k?: Temperament) => TEMPERAMENTS.find((x) => x.key === k)?.tip

export const BEST_TIMES: { key: BestTime; emoji: string; label: string }[] = [
  { key: 'morning', emoji: '🌅', label: 'Morning' },
  { key: 'afternoon', emoji: '🎒', label: 'After school' },
  { key: 'evening', emoji: '🌙', label: 'Evening' },
]

export const LANGUAGES = ['English', 'Urdu', 'Roman Urdu', 'Punjabi', 'Sindhi', 'Pashto']

export const LIMITS = { name: 20, interests: 5, customInterest: 18, goals: 2, minAge: 4, maxAge: 12 }

export const gradeForAge = (age: number) => (age <= 5 ? 'Kindergarten' : `Grade ${age - 5}`)
