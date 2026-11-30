import { NavLink, useNavigate } from 'react-router-dom'
import { useT } from './lang'

// Bottom navigation for the teacher view (/app/school/*). Mirrors BottomNav's look.
const items = [
  { to: '/app/school', end: true, icon: '✅', label: 'Check-in' },
  { to: '/app/school/class', icon: '👩‍👧‍👦', label: 'Class' },
  { to: '/app/school/meetings', icon: '📄', label: 'Meetings' },
]

export function TeacherNav() {
  const navigate = useNavigate()
  const { t } = useT()
  return (
    <div className="border-t border-[var(--color-line)] bg-[var(--color-surface)]/95 px-3 pb-5 pt-2 backdrop-blur">
      <div className="flex items-end justify-between">
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end} className="flex w-16 flex-col items-center gap-1 py-1 text-[11px] font-bold">
            {({ isActive }) => (
              <>
                <span className={`text-xl transition-transform ${isActive ? 'scale-110' : 'opacity-50 grayscale'}`}>{it.icon}</span>
                <span style={{ color: isActive ? 'var(--color-mango)' : 'var(--color-muted)' }}>{t(it.label)}</span>
              </>
            )}
          </NavLink>
        ))}
        <button onClick={() => navigate('/app')} className="flex w-16 flex-col items-center gap-1 py-1 text-[11px] font-bold text-[var(--color-muted)]">
          <span className="text-xl opacity-60">👪</span>
          {t('Parent view')}
        </button>
      </div>
    </div>
  )
}
