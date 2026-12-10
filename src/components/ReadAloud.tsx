import { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from './lang'
import {
  PACES, canRecord, deleteRecording, getRecording, isPakistani, loadPrefs, putRecording, recorderType, savePrefs, voiceLabel, voicesFor,
  type Pace, type VoicePrefs,
} from '../logic/voice'

type Props = {
  lines: string[] // already translated
  recordKey: string // child + story + language
  fontSize: string
}

const MAX_RECORD_MS = 3 * 60 * 1000

// A story the child can listen to: one sentence at a time, the sentence being read is highlighted,
// and a parent can record the story in their own voice instead.
export function ReadAloud({ lines, recordKey, fontSize }: Props) {
  const { t, lang } = useT()
  const [prefs, setPrefs] = useState<VoicePrefs>(loadPrefs)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [line, setLine] = useState(-1) // sentence being read
  const [playing, setPlaying] = useState(false)
  const [settings, setSettings] = useState(false)
  const [status, setStatus] = useState('')
  const [recording, setRecording] = useState<Blob | null>(null)
  const [rec, setRec] = useState<MediaRecorder | null>(null)
  const token = useRef(0) // bumps on every stop so late callbacks from the speech engine are ignored
  const timer = useRef<number | undefined>(undefined)
  const audio = useRef<HTMLAudioElement | null>(null)

  const speechLang = lang === 'ur' ? 'ur' : 'en'
  const deviceVoiceWorks = lang !== 'roman' // Roman Urdu read by an English voice is gibberish
  const voice = voices.find((v) => v.voiceURI === prefs.voice) ?? voices[0]
  const local = voices.filter(isPakistani)
  const others = voices.filter((v) => !isPakistani(v))
  const useOwn = !!recording && (prefs.own || !deviceVoiceWorks || !voice)

  // voices load late on some browsers
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const load = () => setVoices(voicesFor(speechLang))
    load()
    synth.addEventListener?.('voiceschanged', load)
    return () => synth.removeEventListener?.('voiceschanged', load)
  }, [speechLang])

  useEffect(() => {
    let live = true
    setRecording(null)
    getRecording(recordKey).then((b) => live && setRecording(b ?? null))
    return () => { live = false }
  }, [recordKey])

  const stop = useCallback(() => {
    token.current++
    window.clearTimeout(timer.current)
    window.speechSynthesis?.cancel()
    if (audio.current) {
      audio.current.pause()
      URL.revokeObjectURL(audio.current.src)
      audio.current = null
    }
    setPlaying(false)
    setLine(-1)
  }, [])

  // stop when the story or language changes, and when leaving the screen
  useEffect(() => stop, [recordKey, lang, stop])

  const update = (p: Partial<VoicePrefs>) => {
    const next = { ...prefs, ...p }
    setPrefs(next)
    savePrefs(next)
  }

  const speakFrom = (i: number, my: number, only = false) => {
    const synth = window.speechSynthesis
    if (!synth || !voice || my !== token.current) return
    if (i >= lines.length) return stop()
    const u = new SpeechSynthesisUtterance(lines[i])
    u.voice = voice
    u.lang = voice.lang
    u.rate = PACES[prefs.pace].rate
    u.pitch = 1 // raising the pitch makes synthetic voices sound more artificial
    u.volume = 0.9
    u.onend = () => {
      if (my !== token.current) return
      if (only) return stop()
      timer.current = window.setTimeout(() => speakFrom(i + 1, my), PACES[prefs.pace].pause)
    }
    u.onerror = () => { if (my === token.current) stop() }
    setLine(i)
    synth.speak(u)
  }

  const play = (onlyFirst = false) => {
    stop()
    const my = token.current
    setStatus('')
    if (useOwn && recording && !onlyFirst) {
      const a = new Audio(URL.createObjectURL(recording))
      audio.current = a
      a.onended = () => { if (my === token.current) stop() }
      setPlaying(true)
      a.play().catch(() => { stop(); setStatus(t('Could not play the recording on this device.')) })
      return
    }
    if (!window.speechSynthesis || !deviceVoiceWorks || !voice) {
      return setStatus(lang === 'roman'
        ? t('Device voices cannot read Roman Urdu. Record it in your own voice below.')
        : t('This device has no voice for this language. Record it in your own voice, or read it together.'))
    }
    setPlaying(true)
    speakFrom(0, my, onlyFirst)
  }

  const startRecording = async () => {
    stop()
    setStatus('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const type = recorderType()
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
      const parts: Blob[] = []
      const limit = window.setTimeout(() => r.state === 'recording' && r.stop(), MAX_RECORD_MS)
      r.ondataavailable = (e) => e.data.size && parts.push(e.data)
      r.onstop = async () => {
        window.clearTimeout(limit)
        stream.getTracks().forEach((tr) => tr.stop())
        setRec(null)
        const blob = new Blob(parts, { type: r.mimeType || type || 'audio/webm' })
        if (blob.size < 2000) return setStatus(t('That recording was too short. Try again.'))
        try {
          await putRecording(recordKey, blob)
          setRecording(blob)
          update({ own: true })
          setStatus(t('Saved on this device only.'))
        } catch {
          setStatus(t('This browser could not save the recording.'))
        }
      }
      r.start()
      setRec(r)
    } catch {
      setStatus(t('The microphone is blocked. Allow it in the browser settings to record.'))
    }
  }

  const removeRecording = async () => {
    stop()
    await deleteRecording(recordKey).catch(() => undefined)
    setRecording(null)
    setStatus(t('Recording deleted.'))
  }

  const recordable = canRecord()

  return (
    <div>
      <div className="mt-4 rounded-2xl bg-[var(--color-canvas)] p-3">
        <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-muted)]">{t('Social story')}</p>
        {lines.map((l, i) => (
          <p
            key={i}
            className="rounded-lg px-1.5 py-0.5 font-semibold leading-relaxed transition-colors duration-300"
            style={{
              fontSize,
              background: line === i ? 'var(--color-mango-soft)' : 'transparent',
              opacity: line >= 0 && line !== i ? 0.55 : 1,
            }}
          >
            {l}
          </p>
        ))}
      </div>

      {rec ? (
        <div className="mt-3 rounded-2xl border-2 border-[var(--color-coral)] p-3 text-center">
          <p className="text-[14px] font-extrabold text-[var(--color-coral)]">● {t('Recording')}</p>
          <p className="mt-1 text-[13px] font-semibold text-[var(--color-ink-soft)]">{t('Read the story slowly, with a short pause after each sentence.')}</p>
          <button onClick={() => rec.stop()} className="mt-3 w-full rounded-full bg-[var(--color-ink)] py-3 text-[14px] font-bold text-white">
            ■ {t('Stop and save')}
          </button>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => (playing ? stop() : play())}
            className="min-h-[48px] flex-1 rounded-full bg-[var(--color-mango)] py-3 text-[14px] font-bold text-white"
            aria-pressed={playing}
          >
            {playing ? `■ ${t('Stop')}` : `🔊 ${useOwn ? t('Play your recording') : t('Read it aloud')}`}
          </button>
          <button
            onClick={() => setSettings(!settings)}
            className="min-h-[48px] rounded-full bg-[var(--color-surface)] px-4 text-[13px] font-bold shadow-[var(--shadow-card)]"
            aria-expanded={settings}
          >
            {t('Voice')}
          </button>
        </div>
      )}

      {status && <p role="status" className="mt-2 text-center text-[13px] font-bold text-[var(--color-ink-soft)]">{status}</p>}

      {settings && !rec && (
        <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-[var(--color-surface)] p-3 shadow-[var(--shadow-card)]">
          <div>
            <p className="mb-1.5 text-[12px] font-extrabold text-[var(--color-ink-soft)]">{t('Speed')}</p>
            <div className="flex gap-1.5">
              {(['slow', 'calm', 'normal'] as Pace[]).map((p) => (
                <button
                  key={p}
                  onClick={() => update({ pace: p })}
                  className="flex-1 rounded-full border-2 py-1.5 text-[12px] font-bold"
                  style={{ borderColor: prefs.pace === p ? 'var(--color-mango)' : 'var(--color-line)', background: prefs.pace === p ? 'var(--color-mango-soft)' : 'transparent' }}
                >
                  {t(p === 'slow' ? 'Slow' : p === 'calm' ? 'Calm' : 'Normal')}
                </button>
              ))}
            </div>
          </div>

          {recording && deviceVoiceWorks && voice && (
            <div className="flex gap-1.5">
              {[true, false].map((own) => (
                <button
                  key={String(own)}
                  onClick={() => update({ own })}
                  className="flex-1 rounded-full border-2 py-1.5 text-[12px] font-bold"
                  style={{ borderColor: prefs.own === own ? 'var(--color-mango)' : 'var(--color-line)', background: prefs.own === own ? 'var(--color-mango-soft)' : 'transparent' }}
                >
                  {own ? t('Your voice') : t('Device voice')}
                </button>
              ))}
            </div>
          )}

          {deviceVoiceWorks && voices.length > 0 && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-extrabold text-[var(--color-ink-soft)]">{t('Device voice')}</span>
              <div className="flex gap-2">
                <select
                  value={voice?.voiceURI}
                  onChange={(e) => update({ voice: e.target.value, own: false })}
                  className="min-h-[40px] min-w-0 flex-1 rounded-xl border-2 border-[var(--color-line)] bg-white px-2 text-[13px] font-semibold"
                >
                  {local.length > 0 && (
                    <optgroup label={t('Pakistani voices')}>
                      {local.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{voiceLabel(v)}</option>)}
                    </optgroup>
                  )}
                  {others.length > 0 && (
                    <optgroup label={local.length > 0 ? t('Other voices') : t('Voices on this device')}>
                      {others.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{voiceLabel(v)}</option>)}
                    </optgroup>
                  )}
                </select>
                <button onClick={() => play(true)} className="rounded-full bg-[var(--color-canvas)] px-3 text-[12px] font-bold">{t('Try')}</button>
              </div>
              {local.length === 0 && (
                <span className="text-[12px] font-semibold leading-snug text-[var(--color-muted)]">
                  {speechLang === 'en'
                    ? t('This device has no Pakistani English voice. For a Pakistani accent, switch to Urdu or record the story in your own voice.')
                    : t('This device has no Pakistani Urdu voice. Record the story in your own voice instead.')}
                </span>
              )}
            </label>
          )}

          {recordable && (
            <div className="flex flex-col gap-1.5 border-t border-[var(--color-line)] pt-3">
              <p className="text-[12px] font-semibold leading-snug text-[var(--color-ink-soft)]">
                {t('You can record the story in your own voice, so your child hears someone they know. It stays on this device.')}
              </p>
              <div className="flex gap-2">
                <button onClick={startRecording} className="min-h-[40px] flex-1 rounded-full bg-[var(--color-ink)] text-[13px] font-bold text-white">
                  🎙️ {recording ? t('Record again') : t('Record in your voice')}
                </button>
                {recording && (
                  <button onClick={removeRecording} className="min-h-[40px] rounded-full border-2 border-[var(--color-line)] px-3 text-[12px] font-bold">
                    {t('Delete')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
