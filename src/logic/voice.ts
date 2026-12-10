// Read-aloud for social stories: picks the most natural voice the device has, reads one sentence at a
// time with a calm pace and a pause after each, and keeps a parent's own recording on this device only.

export type Pace = 'slow' | 'calm' | 'normal'

// Rate is a multiple of the voice's own speed. The pause gives time to look at the picture and take the
// sentence in before the next one starts.
export const PACES: Record<Pace, { rate: number; pause: number }> = {
  slow: { rate: 0.72, pause: 1300 },
  calm: { rate: 0.82, pause: 950 },
  normal: { rate: 0.95, pause: 650 },
}

// Novelty voices that ship with some systems and old desktop voices that sound robotic.
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eloquence|espeak)\b/i
const OLD_DESKTOP = /\b(david|mark|zira|hazel|george|susan|hedda)\b/i

// Indian voices (English, Urdu or Hindi from India) are left out by choice.
function isIndian(v: SpeechSynthesisVoice): boolean {
  return /^[a-z]{2,3}[-_]in$/i.test(v.lang) || /\bindia\b/i.test(v.name)
}

// Voices from Pakistan: Urdu (Pakistan) on most devices, English (Pakistan) where a device has one.
export function isPakistani(v: SpeechSynthesisVoice): boolean {
  return /[-_]pk$/i.test(v.lang) || /\bpakistan\b/i.test(v.name)
}

// Speech engines do not say whether a voice is female, so known Pakistani voices are named here.
// Edge: Uzma is female, Asad is male.
const PK_FEMALE = /\b(uzma)\b/i
const PK_MALE = /\b(asad)\b/i

function score(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase()
  let s = 0
  if (/natural|neural/.test(name)) s += 60 // e.g. Microsoft "Online (Natural)" voices in Edge
  if (/premium|enhanced/.test(name)) s += 50 // Apple's downloaded high-quality voices
  if (/google/.test(name)) s += 35 // Chrome's online voices
  if (/siri/.test(name)) s += 30
  if (/online/.test(name)) s += 10
  if (OLD_DESKTOP.test(name)) s -= 40
  // A Pakistani voice comes first even when a foreign one sounds more polished; a female one first of all.
  if (isPakistani(v)) s += 80 + (PK_FEMALE.test(name) ? 15 : 0) - (PK_MALE.test(name) ? 15 : 0)
  if (v.default) s += 2
  return s
}

export function voicesFor(lang: 'en' | 'ur'): SpeechSynthesisVoice[] {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  if (!synth) return []
  return synth
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(lang) && !NOVELTY.test(v.name) && !isIndian(v))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))
}

// "Microsoft Uzma Online (Natural) - Urdu (Pakistan)" -> "Uzma (Pakistan)"
export function voiceLabel(v: SpeechSynthesisVoice): string {
  const region = /\(([^()]*)\)\s*$/.exec(v.name)?.[1]
  const base = v.name
    .replace(/^(microsoft|google|apple)\s+/i, '')
    .replace(/\s*-\s*.*$/, '')
    .replace(/\s*\((natural|enhanced|premium)\)/i, '')
    .replace(/\s+online/i, '')
    .trim()
  return region && !base.includes(region) ? `${base} (${region})` : base || v.name
}

// ------------------------------------------------------------------ preferences (per device)
const PREF_KEY = 'nurtureai.voice.v1'
export type VoicePrefs = { voice?: string; pace: Pace; own: boolean }

export function loadPrefs(): VoicePrefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}')
    return { voice: typeof p.voice === 'string' ? p.voice : undefined, pace: p.pace in PACES ? p.pace : 'calm', own: p.own !== false }
  } catch {
    return { pace: 'calm', own: true }
  }
}

export function savePrefs(p: VoicePrefs) {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(p)) } catch { /* private mode: keep for this visit only */ }
}

// ------------------------------------------------------------------ parent recordings (IndexedDB)
const DB = 'nurtureai-voice'
const STORE = 'recordings'

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await db()
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => { d.close(); resolve(req ? req.result : undefined) }
    tx.onerror = () => { d.close(); reject(tx.error) }
  })
}

export const getRecording = (key: string) => run<Blob>('readonly', (s) => s.get(key)).catch(() => undefined)
export const putRecording = (key: string, blob: Blob) => run('readwrite', (s) => { s.put(blob, key) })
export const deleteRecording = (key: string) => run('readwrite', (s) => { s.delete(key) })
// Reset and "Clear for the next visitor" remove every recording made on this device.
export const clearRecordings = () => run('readwrite', (s) => { s.clear() }).catch(() => undefined)

export function canRecord(): boolean {
  return typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined' && typeof indexedDB !== 'undefined'
}

export function recorderType(): string | undefined {
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported?.(t))
}
