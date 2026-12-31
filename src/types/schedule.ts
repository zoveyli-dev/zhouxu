export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0=周日, 1=周一 ... 6=周六
export type ThemeId = 'clear' | 'warm' | 'night' | 'mint'
export type TimeFormat = '24h' | '12h'
export type SnapMinutes = 15 | 30
export type Density = 'compact' | 'comfortable' | 'spacious'

export interface ColorCategory {
  id: string // 如 'blue' | 'teal' | 'green' | 'amber' | 'coral' | 'purple' | 'pink' | 'slate'
  name: string // 用户可自定义，默认如 '课程' / '工作' / '运动' / '学习' / '生活' / '会议' / '娱乐' / '其他'
  bg: string // 浅色/主题适配背景色 Token 或色值
  border: string // 左侧强调色条色值
  text: string // 高对比度文字色值
}

export interface ScheduleEvent {
  id: string
  seriesId?: string
  day: DayOfWeek
  startMin: number // 整数分钟，范围 [0, 1425]，如 08:30 => 510
  endMin: number // 整数分钟，范围 [15, 1440]，严格满足 endMin >= startMin + 15
  title: string // 非空（trim 后 length >= 1）
  location?: string
  notes?: string
  colorId: string // 对应 ColorCategory.id
}

export interface TodoItem {
  id: string
  text: string
  completed: boolean
  createdAt: string
}

export interface ScheduleSettings {
  startHour: number // 0..23
  endHour: number // 1..24，严格满足 startHour < endHour
  weekStartsOn: 0 | 1 // 1=周一（默认），0=周日
  visibleDays: DayOfWeek[] // 长度 1..7，去重
  timeFormat: TimeFormat // 默认 '24h'
  snapMinutes: SnapMinutes // 默认 15
  density: Density // 默认 'comfortable'
  theme: ThemeId // 默认 'clear'
  showLegend: boolean
  cardStyle?: 'soft' | 'outline' | 'solid'
  fit?: boolean
  showNow?: boolean
  fontSize?: number
  radius?: number
  showTime?: boolean
  showLocation?: boolean // 默认 true
}

export interface WeeklySchedule {
  id: string
  name: string
  subtitle?: string
  settings: ScheduleSettings
  categories: ColorCategory[]
  events: ScheduleEvent[]
  todos: TodoItem[]
  notes: string
  createdAt: string
  updatedAt: string
}

export interface WorkspaceData {
  schemaVersion: 1
  activeScheduleId: string
  schedules: WeeklySchedule[]
}
