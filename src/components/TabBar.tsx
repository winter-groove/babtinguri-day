import { CalendarIcon, ChartIcon, GearIcon, HomeIcon } from './Icons'

export type Tab = 'home' | 'calendar' | 'insights' | 'settings'

const TABS: { id: Tab; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: '오늘', icon: HomeIcon },
  { id: 'calendar', label: '달력', icon: CalendarIcon },
  { id: 'insights', label: '분석', icon: ChartIcon },
  { id: 'settings', label: '설정', icon: GearIcon },
]

export default function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="tabbar" aria-label="주요 탭">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          className={tab === id ? 'active' : ''}
          onClick={() => onChange(id)}
          aria-current={tab === id ? 'page' : undefined}
        >
          <Icon filled={tab === id} />
          {label}
        </button>
      ))}
    </nav>
  )
}
