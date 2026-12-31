import type { DayOfWeek, ScheduleEvent, WeeklySchedule, WorkspaceData } from '../types/schedule'

export const days: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0]
export const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export const themes = { clear: '晴空纸墨', warm: '暖杏手账', night: '静谧暗夜', mint: '森系薄荷' }
export const heights = { compact: 52, comfortable: 68, spacious: 88 }
export const uid = () => crypto.randomUUID()
const palette = [
  ['blue', '工作', '#e3eeff', '#447bf4', '#204c9b'],
  ['purple', '会议', '#ede8ff', '#8760dc', '#5939a2'],
  ['teal', '运动', '#d8f5ef', '#12aa94', '#086658'],
  ['amber', '学习', '#fff1ce', '#eda826', '#88520c'],
  ['coral', '生活', '#ffe7dc', '#f47d52', '#993f22'],
  ['green', '课程', '#e6f5d9', '#77b748', '#3c6b23'],
  ['pink', '娱乐', '#ffe5f0', '#e56598', '#9d325f'],
  ['slate', '其他', '#e9edf4', '#8394ac', '#40516d'],
]
type Slot = [DayOfWeek, number, number, string, string, string?]
const sample: Slot[] = [
  [1, 540, 600, '团队周会', 'purple', '第一会议室'],
  [1, 630, 720, '项目规划', 'blue'],
  [1, 840, 960, '产品调研', 'blue'],
  [1, 1110, 1170, '力量训练', 'teal', '健身房'],
  [2, 480, 540, '晨跑', 'teal', '滨江公园'],
  [2, 570, 690, '专注工作', 'blue'],
  [2, 810, 900, '设计评审', 'purple'],
  [2, 1140, 1230, '英语口语', 'amber'],
  [3, 540, 660, '方案设计', 'blue'],
  [3, 720, 780, '午餐约会', 'coral'],
  [3, 900, 960, '项目同步', 'purple'],
  [3, 1110, 1200, '瑜伽', 'teal'],
  [4, 510, 570, '英语晨读', 'amber'],
  [4, 600, 720, '客户沟通', 'purple'],
  [4, 840, 990, '专注工作', 'blue'],
  [4, 1170, 1260, '电影之夜', 'pink'],
  [5, 540, 660, '整理交付', 'blue'],
  [5, 810, 870, '团队复盘', 'purple'],
  [5, 960, 1020, '每周总结', 'amber'],
  [5, 1110, 1230, '朋友聚餐', 'coral'],
  [6, 570, 690, '户外骑行', 'teal', '湖畔绿道'],
  [6, 840, 960, '陶艺体验', 'pink'],
  [6, 1020, 1080, '逛超市', 'coral'],
  [0, 600, 690, '悠闲早午餐', 'coral'],
  [0, 900, 1020, '自由阅读', 'amber', '市图书馆'],
  [0, 1200, 1260, '下周计划', 'slate'],
]
const college: Slot[] = [
  [1, 480, 580, '高等数学', 'green', '一教 203'],
  [1, 840, 940, '大学英语', 'green'],
  [2, 600, 700, '线性代数', 'green'],
  [2, 960, 1050, '社团活动', 'pink'],
  [3, 480, 580, '高等数学', 'green'],
  [3, 840, 940, '程序设计', 'blue'],
  [4, 600, 700, '大学物理', 'green'],
  [4, 1140, 1260, '晚自习', 'amber', '图书馆'],
  [5, 540, 640, '大学英语', 'green'],
  [5, 900, 1000, '体育课', 'teal'],
  [6, 600, 720, '小组作业', 'purple'],
]
export const templates = { blank: '空白日程', college: '大学生课表', work: '职场高效周' }
export function makeSchedule(
  name: string,
  template: keyof typeof templates | 'sample' = 'blank',
): WeeklySchedule {
  const now = new Date().toISOString()
  const slots =
    template === 'blank'
      ? []
      : template === 'college'
        ? college
        : template === 'work'
          ? sample.filter(([day, start]) => day >= 1 && day <= 5 && start < 1080)
          : sample
  const tasks =
    template === 'sample'
      ? ['整理本周计划', '完成项目方案', '预约周末活动', '读完一本书']
      : template === 'work'
        ? ['跟进项目进度', '提交周报']
        : template === 'college'
          ? ['完成课程作业']
          : []
  return {
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    settings: {
      startHour: 8,
      endHour: 22,
      visibleDays: [...days],
      weekStartsOn: 1,
      timeFormat: '24h',
      snapMinutes: 15,
      density: 'comfortable',
      theme: 'clear',
      showLegend: true,
    },
    categories: palette.map(([id, name, bg, border, text]) => ({ id, name, bg, border, text })),
    events: slots.map(
      ([day, startMin, endMin, title, colorId, location]): ScheduleEvent => ({
        id: uid(),
        day,
        startMin,
        endMin,
        title,
        colorId,
        location,
      }),
    ),
    todos: tasks.map((text, i) => ({
      id: uid(),
      text,
      createdAt: now,
      completed: template === 'sample' && i === 0,
    })),
    notes: template === 'sample' ? '周三午餐前确认方案。\n周末留一点时间给自己。' : '',
  }
}
export function initial(): WorkspaceData {
  const first = makeSchedule('我的一周', 'sample')
  return { schemaVersion: 1, activeScheduleId: first.id, schedules: [first] }
}
