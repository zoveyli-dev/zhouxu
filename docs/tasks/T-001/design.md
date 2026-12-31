# 架构设计与验证方案（Design & Verification）

- **任务号**：`T-001`
- **关联需求**：[requirements.md](file:///E:/文件/antigravity/time%20table/docs/tasks/T-001/requirements.md)（`v1.0`）
- **基线策略**：用户确认本文档与需求文档后，提交文档与 `.gitignore` 至 `main` 分支，以该提交 SHA 作为 Codex 开发的 `base_sha` / `contract_sha`。

---

## 1. 技术选型与依赖清单

- **核心框架**：React 19 + TypeScript 5 + Vite 6
- **样式方案**：Tailwind CSS 4（或 Tailwind CSS 3 + CSS Variables 主题系统，确保与打印/导出样式高度可控）
- **图标库**：`lucide-react`
- **导出能力**：
  - PNG 渲染：`html-to-image`（配合离屏固定宽度完整容器渲染，避免滚动条裁切，并处理内联字体回退）
  - PDF 封装：`jspdf`（将高分辨率 PNG 图像按等比自适应嵌入横向 A4 PDF 页面，彻底规避中文字体子集嵌入乱码问题）
- **测试工具链**：
  - 单元与组件测试：`vitest` + `@testing-library/react` + `@testing-library/user-event` + `jsdom`
  - 端到端真实浏览器测试：`@playwright/test`（Chromium）
  - 静态检查：`typescript`（`tsc --noEmit`）+ `eslint`

> 若实现阶段发现上述任一包在当前 Node v24 环境下存在兼容性问题，须在回执中说明替代方案及原因，严禁引入未说明的重型依赖。

---

## 2. 目录结构与写入边界

### 2.1 项目目录规划
```text
.
├── docs/tasks/T-001/          # [禁改范围] 已审定的需求与设计契约文档
│   ├── requirements.md
│   └── design.md
├── index.html                 # 中文标题、lang="zh-CN"、元信息
├── package.json               # scripts: dev, build, typecheck, lint, test, test:e2e
├── vite.config.ts
├── tsconfig.json
├── playwright.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx                # 顶层布局、工作区状态衔接、Toast/弹窗协调
│   ├── styles/
│   │   ├── globals.css        # 主题 CSS 变量定义（4套预设）、滚动条样式
│   │   └── print.css          # @media print 专用打印排版样式
│   ├── types/
│   │   └── schedule.ts        # 核心领域类型、schemaVersion 定义
│   ├── domain/                # 纯 TypeScript 领域逻辑（零 DOM 依赖，100% 可单测）
│   │   ├── constants.ts       # 星期常量、4套主题、8+色板、内置中文模板
│   │   ├── time.ts            # 分钟/字符串互转、12h/24h 格式化、吸附与钳位
│   │   ├── overlap.ts         # 同日重叠日程分栏布局算法
│   │   ├── validation.ts      # 运行时结构校验（Workspace/Schedule/Event）
│   │   ├── history.ts         # 不可变撤销/重做栈（按周日程隔离，上限 50 步）
│   │   ├── ics.ts             # RFC 5545 .ics 序列化与解析器
│   │   └── backup.ts          # JSON 导入导出构建与合并/覆盖策略
│   ├── storage/
│   │   └── localStore.ts      # localStorage 读写、版本迁移与损坏降级
│   ├── services/
│   │   └── exporter.ts        # 离屏完整画布 PNG / PDF 导出与文件下载
│   ├── state/
│   │   └── useWorkspace.ts    # 工作区状态管理（React Reducer + 持久化 + Undo/Redo）
│   └── components/
│       ├── HeaderBar.tsx      # 品牌、多周日程下拉切换/新建/复制/重命名/删除、Undo/Redo、导出入口
│       ├── Toolbar.tsx        # 24h 起止小时选择与快捷预设、显示星期、周首日、制式、粒度、主题
│       ├── OutOfRangeBanner.tsx # 越界日程提示与一键展开时段条
│       ├── WeeklyGrid.tsx     # 核心周网格（时间轴、星期头、点击/拖拽新建、拖拽移动、拉伸调整）
│       ├── EventBlock.tsx     # 单个日程块渲染（色条、时间、地点、边界标记、拉伸手柄）
│       ├── EventModal.tsx     # 新建/编辑日程弹窗（支持多星期勾选、颜色选择、删除与复制）
│       ├── SidebarPanel.tsx   # 右侧每周待办（To-Do）与周备注（Notes），移动端可抽屉化
│       ├── LegendBar.tsx      # 配色分类图例与自定义分类名称编辑
│       ├── ExportModal.tsx    # 导出/导入弹窗（PNG/PDF/打印选项、JSON 备份、ICS 导入导出）
│       ├── ExportStage.tsx    # 专用于高清 PNG/PDF 离屏渲染的无裁切视图组件
│       ├── ScheduleModal.tsx  # 新建（选模板）/重命名周日程弹窗
│       └── Toast.tsx          # 轻量反馈提示（含操作撤销/错误告警）
├── tests/
│   ├── unit/                  # domain 与 storage 单元测试
│   ├── components/            # React 组件交互测试
│   └── e2e/                   # Playwright 端到端验收测试
```

### 2.2 写入边界与禁改范围
- **Codex 可写范围**：项目根目录下的应用源码、配置、测试文件（`src/`、`tests/`、`index.html`、`package.json`、`vite.config.ts`、`tsconfig.json`、`eslint.config.*`、`playwright.config.ts`、`README.md`）。
- **禁改范围**：`docs/tasks/T-001/requirements.md` 与 `docs/tasks/T-001/design.md`（若发现契约冲突，先汇报阻塞，禁止私自修改文档）。

---

## 3. 核心数据结构与不变量

### 3.1 数据模型（`Schema v1`）

```ts
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=周日, 1=周一 ... 6=周六
export type ThemeId = 'clear' | 'warm' | 'night' | 'mint';
export type TimeFormat = '24h' | '12h';
export type SnapMinutes = 15 | 30;
export type Density = 'compact' | 'comfortable' | 'spacious';

export interface ColorCategory {
  id: string;        // 如 'blue' | 'teal' | 'green' | 'amber' | 'coral' | 'purple' | 'pink' | 'slate'
  name: string;      // 用户可自定义，默认如 '课程' / '工作' / '运动' / '学习' / '生活' / '会议' / '娱乐' / '其他'
  bg: string;        // 浅色/主题适配背景色 Token 或色值
  border: string;    // 左侧强调色条色值
  text: string;      // 高对比度文字色值
}

export interface ScheduleEvent {
  id: string;
  day: DayOfWeek;
  startMin: number;  // 整数分钟，范围 [0, 1425]，如 08:30 => 510
  endMin: number;    // 整数分钟，范围 [15, 1440]，严格满足 endMin >= startMin + 15
  title: string;     // 非空（trim 后 length >= 1）
  location?: string;
  notes?: string;
  colorId: string;   // 对应 ColorCategory.id
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface ScheduleSettings {
  startHour: number;       // 0..23
  endHour: number;         // 1..24，严格满足 startHour < endHour
  weekStartsOn: 0 | 1;     // 1=周一（默认），0=周日
  visibleDays: DayOfWeek[];// 长度 1..7，去重
  timeFormat: TimeFormat;  // 默认 '24h'
  snapMinutes: SnapMinutes;// 默认 15
  density: Density;        // 默认 'comfortable'
  theme: ThemeId;          // 默认 'clear'
  showLegend: boolean;     // 默认 true
}

export interface WeeklySchedule {
  id: string;
  name: string;
  subtitle?: string;
  settings: ScheduleSettings;
  categories: ColorCategory[];
  events: ScheduleEvent[];
  todos: TodoItem[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceData {
  schemaVersion: 1;
  activeScheduleId: string;
  schedules: WeeklySchedule[];
}
```

### 3.2 必须满足的不变量（Invariants）
1. `schedules.length >= 1` 恒成立，且 `activeScheduleId` 必存在于 `schedules` 中。
2. `0 <= settings.startHour < settings.endHour <= 24` 恒成立且均为整数。
3. `settings.visibleDays.length >= 1` 恒成立且无重复星期。
4. 每个 `ScheduleEvent` 恒满足 `0 <= startMin < endMin <= 1440` 且 `endMin - startMin >= 15`。
5. 调整 `settings.startHour` / `settings.endHour` 或 `settings.visibleDays` **永远不会修改或删除** `events` 数组中的任何记录。
6. 导入非法 JSON 或 `.ics` 文件失败时，工作区状态与 `localStorage` 必须保持导入前原样（原子性、零副作用）。

---

## 4. 关键算法与交互设计

### 4.1 重叠日程并排布局算法（`src/domain/overlap.ts`）
对同一天 `day` 且与当前可视时间窗口 `[viewStartMin, viewEndMin]` 有交集的事件集合：
1. **排序**：按 `startMin` 升序，若相同则按 `endMin` 降序（长块优先放左侧），再按 `id` 字典序保证确定性。
2. **连通簇划分（Clusters）**：遍历排序后的事件，维护当前簇最大结束时间 `clusterMaxEnd`；若下一事件 `e.startMin < clusterMaxEnd`，加入当前簇并更新 `clusterMaxEnd = Math.max(clusterMaxEnd, e.endMin)`；否则开启新簇（注意：严格 `<`，故 `09:00–10:00` 与 `10:00–11:00` 分属不同簇）。
3. **贪心列分配**：在每个簇内维护每列最后一个事件的 `endMin`，为当前事件分配最靠左且 `colEnd <= e.startMin` 的列；无可用列则新增一列。
4. **宽度与偏移计算**：簇总列数为 `totalColumns`，每个事件得到 `{ colIndex, colSpan, totalColumns }`，其中在未与右侧同时间段冲突时可向右扩展 `colSpan`（或等宽 `1 / totalColumns`），渲染为 `left = (colIndex / totalColumns) * 100%`、`width = (colSpan / totalColumns) * 100%` 并留出 `2px` 水平间隙。

### 4.2 网格指针交互状态机（`WeeklyGrid.tsx`）
使用统一 Pointer Events（`onPointerDown` / `window` 级 `pointermove` / `pointerup` / `keydown` Escape），避免 HTML5 Drag-and-Drop 的残影与像素定位误差：
- **状态**：`idle` | `creating`（空白拉框） | `moving`（拖动本体） | `resizing-bottom` | `resizing-top`。
- **坐标换算**：`minute = viewStartMin + Math.round((offsetY / hourHeightPx) * 60 / snapMinutes) * snapMinutes`。
- **拖拽移动**：记录按下瞬间指针相对日程顶部的偏移 `grabOffsetMin`，根据指针所在列计算目标 `day`，保持 `duration = endMin - startMin` 不变，将 `newStart` 钳位在 `[0, 1440 - duration]`，且在可见窗口内对齐吸附。
- **拖拽阈值**：区分“单击”与“拖拽”（位移 `< 5px` 视为单击：空白处打开预填新建弹窗，日程块上打开编辑弹窗；位移 `>= 5px` 进入拖拽态）。
- **取消与历史**：监听 `Escape` 立即恢复 `idle` 不提交；仅在 `pointerup` 且最终位置/时长相对初始值有实际变化时，才提交一次新状态并压入 Undo 栈。

### 4.3 越界日程检测与一键展开
对当前周日程中所有日程：
- `hiddenByTime`：`e.endMin <= viewStartMin || e.startMin >= viewEndMin`（完全在显示时段外）；
- `clippedTop` / `clippedBottom`：部分超出可视边界，渲染时按 `[Math.max(e.startMin, viewStartMin), Math.min(e.endMin, viewEndMin)]` 定位并在边缘显示小角标与完整起止时间；
- `hiddenByDay`：`!visibleDays.includes(e.day)`。
若存在任何被时间范围隐藏或裁切的日程，顶部 `OutOfRangeBanner` 显示清晰提示并提供“一键展开时段”按钮（将 `startHour = Math.floor(minStart / 60)`、`endHour = Math.ceil(maxEnd / 60)`）。

### 4.4 PNG / PDF / 打印导出架构
- **无裁切 PNG 导出**：渲染一个专用的离屏 `ExportStage` 容器（固定清晰宽度如 `1280px`、无内部滚动条、完整展示当前 `startHour..endHour`、当前主题变量、可选图例与底部/侧边待办备注），使用 `html-to-image` 的 `toPng(node, { pixelRatio: 2, cacheBust: true })` 生成高清 PNG DataURL 并下载。
- **PDF 导出**：复用同一 `ExportStage` 生成的高清 PNG，使用 `jspdf` 创建横向 A4（`orientation: 'landscape', format: 'a4'`）文档，按画布宽高比居中缩放铺满单页并下载 `周日程名.pdf`。
- **打印排版**：在 `src/styles/print.css` 中使用 `@media print` 隐藏 `.no-print`（顶部导航、工具栏、操作按钮、弹窗遮罩），强制 `print-color-adjust: exact; -webkit-print-color-adjust: exact;`，设置 `@page { size: landscape; margin: 10mm; }`。

### 4.5 `.ics` 解析与序列化（`src/domain/ics.ts`）
- **序列化（导出）**：
  - 生成标准 `VCALENDAR`（`VERSION:2.0`、`PRODID:-//ZhouXu//WeeklySchedule//ZH`、`CALSCALE:GREGORIAN`）。
  - 按当前日期所在周计算每个 `DayOfWeek` 对应的锚点日期 `YYYYMMDD`，输出 `DTSTART:YYYYMMDDTHHMMSS`、`DTEND:YYYYMMDDTHHMMSS`（`endMin === 1440` 时写次日 `000000`），附 `RRULE:FREQ=WEEKLY;BYDAY=<SU|MO|TU|WE|TH|FR|SA>`、`UID`、`SUMMARY`、可选 `LOCATION` 与 `DESCRIPTION`，正确处理 RFC 5545 文本转义（`\n`, `\,`, `\;`, `\\`）与折行。
- **解析（导入）**：
  - 校验包含 `BEGIN:VCALENDAR` 与至少一个有效 `VEVENT`（否则返回失败错误对象）。
  - 先展开 RFC 5545 折行（CRLF/LF + 空格/制表符），解析 `SUMMARY`、`DTSTART`、`DTEND`、`RRULE`、`LOCATION`、`DESCRIPTION`。
  - 处理 UTC (`Z`) 与本地时间格式：带 `Z` 转本地时区提取时分与星期，无 `Z` 按本地时间读取。
  - 若 `RRULE` 包含 `BYDAY=`，为每个星期码生成一个对应周日程块；否则取 `DTSTART` 对应星期。
  - 若事件跨午夜或时长不足 15 分钟：按当日边界 `[0, 1440]` 合理钳位（最小时长 15 分钟）并在导入结果摘要中报告处理数量。

---

## 5. 视觉与交互设计规范
- **整体定位**：类似 `schedulebuilder.net/builder` 的清爽、留白克制、高信息密度效率工具，但针对中文排版优化字号、行距与字重。
- **布局结构**：
  - **顶栏（HeaderBar）**：左侧应用标识 + 多周日程切换器（下拉选择、新建、复制、重命名、删除）；右侧撤销/重做、导入导出、打印按钮。
  - **画布控制条（Toolbar）**：起止小时选择器（`从 [08:00] 到 [22:00]`）+ 快捷时段胶囊 + 显示星期多选 + 周首日/12-24h/密度/主题切换。
  - **主区域**：左侧主画布（周网格 + 底部可切换配色图例），右侧可折叠待办与备注栏（宽约 `300px`）。
- **日程块视觉**：圆角卡片、左侧 `4px` 高饱和分类色条、柔和背景底色、标题加粗、时间与地点次级字号、悬停浮起与底部居中清晰拉伸把手。

---

## 6. 验证矩阵（AC → 测试映射）

| 验收编号 | 单元测试 (`tests/unit`) | 组件测试 (`tests/components`) | E2E 真实浏览器 (`tests/e2e`) |
| --- | --- | --- | --- |
| AC-01 | `workspace.test.ts`（新建/复制/删除保底） | `HeaderBar.test.tsx` | `schedules.spec.ts`（多日程增删改查+刷新持久） |
| AC-02 | `time.test.ts`（时间范围/越界检测） | `Toolbar.test.tsx` | `time-range.spec.ts`（00-24调整+越界保护一键展开） |
| AC-03 | `validation.test.ts` | `Toolbar.test.tsx` | `time-range.spec.ts`（周首日/星期勾选/制式） |
| AC-04 | `validation.test.ts` | `EventModal.test.tsx` | `events.spec.ts`（点击新建/多日添加/编辑/删除） |
| AC-05 | `history.test.ts`、`time.test.ts` | `WeeklyGrid.test.tsx` | `events.spec.ts`（拖拽新建/移动/拉伸/Undo-Redo） |
| AC-06 | `overlap.test.ts`（紧邻/双重叠/三重叠/链式） | `WeeklyGrid.test.tsx` | `events.spec.ts`（校验 DOM boundingBox 不重叠） |
| AC-07 | — | `LegendBar.test.tsx` | `themes-sidebar.spec.ts`（4套主题+分类重命名） |
| AC-08 | — | `SidebarPanel.test.tsx` | `themes-sidebar.spec.ts`（待办/备注跨日程隔离） |
| AC-09 | `exporter.test.ts`（Mock/格式校验） | `ExportModal.test.tsx` | `export-import.spec.ts`（PNG/PDF 魔数校验 + print media） |
| AC-10 | `backup.test.ts`（合法合并/覆盖 + 非法拒绝） | `ExportModal.test.tsx` | `export-import.spec.ts`（JSON 导入导出与错误拦截） |
| AC-11 | `ics.test.ts`（RFC5545 往返 + 畸形输入） | `ExportModal.test.tsx` | `export-import.spec.ts`（ICS 导出再导入还原） |
| AC-12 | `localStore.test.ts`（损坏数据降级） | 全量组件测试 | `export-import.spec.ts`（注入损坏 localStorage 验证恢复） |

### 必需验证命令
1. `npm run typecheck`（`tsc --noEmit`）
2. `npm run lint`（ESLint 零错误、无未解释告警）
3. `npm run test`（Vitest 全量通过）
4. `npm run build`（Vite 生产构建成功）
5. `npm run test:e2e`（Playwright 无头 Chromium 全量通过）

---

## 7. 风险与回退策略
- **风险 1**：`html-to-image` 在部分浏览器对跨域样式表或伪元素存在导出空白风险。
  - **缓解**：不加载外部跨域 CSS/字体，使用纯本地 CSS 与内联样式 token，并在 E2E 中真实触发 PNG/PDF 下载，校验非空文件大小与文件头魔数（PNG `\x89PNG`、PDF `%PDF-`）。
- **风险 2**：Playwright Chromium 浏览器二进制可能尚未在宿主机安装。
  - **缓解**：实现阶段检查并按需执行 `npx playwright install chromium`（若网络受限无法下载则明确上报阻塞并记录环境信息）。
- **回退策略**：全程基于 Git 提交管理；若任一轮实现产生不可接受回归，可直接通过 `git reset --hard <base_sha>` 或回退目标提交恢复至基线，不涉及任何生产数据或外部服务副作用。
