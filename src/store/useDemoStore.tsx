import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AssessmentAnswers, Child, Observation, SupportPlan, TeacherNote, TherapyGoal, TriggerLog } from '../data/types'
import { seedAssessments, seedChildren, seedObservations, seedPlans, seedTeacherNotes } from './seed'
import { clearRecordings } from '../logic/voice'

// v4: profiles made by visitors, language questions, meeting summaries shared in the app.
const KEY = 'nurtureai.demo.v4'

interface Persisted {
  children: Child[]
  observations: Observation[]
  assessments: AssessmentAnswers[]
  activeChildId: string | null
  teacherNotes: TeacherNote[]
  sharing: Record<string, boolean> // childId -> parent shares home check-ins with the school
  plans: Record<string, SupportPlan> // childId -> special-needs plan
  largeText: boolean
  summaries: Record<string, string> // classroom student id -> when the teacher shared the meeting summary
}

function freshState(): Persisted {
  const children = seedChildren()
  return {
    children,
    observations: seedObservations(),
    assessments: seedAssessments(),
    activeChildId: children[0]?.id ?? null,
    teacherNotes: seedTeacherNotes(),
    sharing: { sara: true },
    plans: seedPlans(),
    largeText: false,
    summaries: {},
  }
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    const saved = raw ? (JSON.parse(raw) as Partial<Persisted>) : null
    // Never trust stored data blindly: a half-written or edited record falls back to the seed.
    if (saved && Array.isArray(saved.children) && saved.children.length && Array.isArray(saved.observations)) {
      const s = { ...freshState(), ...saved }
      if (!s.children.some((c) => c.id === s.activeChildId)) s.activeChildId = s.children[0].id
      return s
    }
  } catch {
    /* unreadable or blocked storage */
  }
  return freshState()
}

// Everything that belongs to one child goes with that child.
function without(s: Persisted, ids: Set<string>): Persisted {
  const keep = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([k]) => !ids.has(k))) as Record<string, T>
  const children = s.children.filter((c) => !ids.has(c.id))
  return {
    ...s,
    children,
    observations: s.observations.filter((o) => !ids.has(o.childId)),
    assessments: s.assessments.filter((a) => !ids.has(a.childId)),
    plans: keep(s.plans),
    sharing: keep(s.sharing),
    activeChildId: s.activeChildId && ids.has(s.activeChildId) ? children[0]?.id ?? null : s.activeChildId,
  }
}

interface DemoContextValue extends Persisted {
  activeChild: Child | null
  activePlan: SupportPlan | null
  observationsFor: (childId: string) => Observation[]
  assessmentFor: (childId: string) => AssessmentAnswers | undefined
  notesFor: (studentId: string) => TeacherNote[]
  setActiveChild: (id: string) => void
  customChildren: Child[]
  saved: boolean // false when this browser refuses to store data
  saveProfile: (child: Child, plan?: SupportPlan) => void
  removeProfile: (id: string) => () => void // returns an undo
  clearProfiles: () => void
  shareSummary: (studentId: string) => void
  addObservation: (obs: Observation) => void
  saveAssessment: (a: AssessmentAnswers) => void
  addTeacherNotes: (notes: TeacherNote[]) => void
  setSharing: (childId: string, on: boolean) => void
  updateGoal: (childId: string, goalId: string, patch: Partial<TherapyGoal>) => void
  addTrigger: (childId: string, log: TriggerLog) => void
  setLargeText: (on: boolean) => void
  resetDemo: () => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load)
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [state])

  const setActiveChild = useCallback((id: string) => {
    setState((s) => ({ ...s, activeChildId: id }))
  }, [])

  // Create or update. Passing no plan turns special-needs mode off for that child.
  const saveProfile = useCallback((child: Child, plan?: SupportPlan) => {
    setState((s) => {
      const plans = { ...s.plans }
      if (plan) plans[child.id] = plan
      else delete plans[child.id]
      const exists = s.children.some((c) => c.id === child.id)
      return {
        ...s,
        children: exists ? s.children.map((c) => (c.id === child.id ? child : c)) : [...s.children, child],
        activeChildId: child.id,
        plans,
      }
    })
  }, [])

  const removeProfile = useCallback(
    (id: string) => {
      const child = state.children.find((c) => c.id === id)
      if (!child?.custom) return () => {}
      const snap = {
        child,
        obs: state.observations.filter((o) => o.childId === id),
        ass: state.assessments.filter((x) => x.childId === id),
        plan: state.plans[id],
        active: state.activeChildId,
      }
      setState((s) => without(s, new Set([id])))
      return () =>
        setState((s) =>
          s.children.some((c) => c.id === id)
            ? s
            : {
                ...s,
                children: [...s.children, snap.child],
                observations: [...s.observations, ...snap.obs],
                assessments: [...s.assessments, ...snap.ass],
                plans: snap.plan ? { ...s.plans, [id]: snap.plan } : s.plans,
                activeChildId: snap.active,
              },
        )
    },
    [state],
  )

  const clearProfiles = useCallback(() => {
    setState((s) => without(s, new Set(s.children.filter((c) => c.custom).map((c) => c.id))))
    void clearRecordings() // parents' voice recordings leave with the profiles
  }, [])

  const shareSummary = useCallback((studentId: string) => {
    setState((s) => ({ ...s, summaries: { ...s.summaries, [studentId]: new Date().toISOString() } }))
  }, [])

  const addObservation = useCallback((obs: Observation) => {
    setState((s) => ({ ...s, observations: [...s.observations, obs] }))
  }, [])

  const saveAssessment = useCallback((a: AssessmentAnswers) => {
    setState((s) => ({
      ...s,
      assessments: [...s.assessments.filter((x) => x.childId !== a.childId), a],
    }))
  }, [])

  const addTeacherNotes = useCallback((notes: TeacherNote[]) => {
    setState((s) => ({ ...s, teacherNotes: [...s.teacherNotes, ...notes] }))
  }, [])

  const setSharing = useCallback((childId: string, on: boolean) => {
    setState((s) => ({ ...s, sharing: { ...s.sharing, [childId]: on } }))
  }, [])

  const updateGoal = useCallback((childId: string, goalId: string, patch: Partial<TherapyGoal>) => {
    setState((s) => {
      const plan = s.plans[childId]
      if (!plan) return s
      return {
        ...s,
        plans: { ...s.plans, [childId]: { ...plan, goals: plan.goals.map((g) => (g.id === goalId ? { ...g, ...patch } : g)) } },
      }
    })
  }, [])

  const addTrigger = useCallback((childId: string, log: TriggerLog) => {
    setState((s) => {
      const plan = s.plans[childId]
      if (!plan) return s
      return { ...s, plans: { ...s.plans, [childId]: { ...plan, triggers: [log, ...plan.triggers] } } }
    })
  }, [])

  const setLargeText = useCallback((on: boolean) => {
    setState((s) => ({ ...s, largeText: on }))
  }, [])

  const resetDemo = useCallback(() => {
    setState(freshState())
    void clearRecordings()
  }, [])

  const value = useMemo<DemoContextValue>(() => {
    const activeChild = state.children.find((c) => c.id === state.activeChildId) ?? null
    return {
      ...state,
      activeChild,
      customChildren: state.children.filter((c) => c.custom),
      saved,
      activePlan: activeChild ? state.plans[activeChild.id] ?? null : null,
      observationsFor: (childId) => state.observations.filter((o) => o.childId === childId),
      assessmentFor: (childId) => state.assessments.find((a) => a.childId === childId),
      notesFor: (studentId) =>
        state.teacherNotes.filter((n) => n.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)),
      setActiveChild,
      saveProfile,
      removeProfile,
      clearProfiles,
      shareSummary,
      addObservation,
      saveAssessment,
      addTeacherNotes,
      setSharing,
      updateGoal,
      addTrigger,
      setLargeText,
      resetDemo,
    }
  }, [state, saved, setActiveChild, saveProfile, removeProfile, clearProfiles, shareSummary, addObservation, saveAssessment, addTeacherNotes, setSharing, updateGoal, addTrigger, setLargeText, resetDemo])

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used within DemoProvider')
  return ctx
}
