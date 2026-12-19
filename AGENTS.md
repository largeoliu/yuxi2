# AGENTS.md

## 项目定位

屿浠留学／教务系统的**演示原型**，用来展示给业务方，不是生产系统。没有后端：初始数据由 `src/model.ts` 的 `seed()` 生成，用户的操作存在浏览器 IndexedDB（`idb-keyval`），业务规则全部由前端模拟。

业务方的核心诉求是**易用性：让不懂系统的人也能直接用，把使用成本降到最低**。

## 文档介绍

| 文件 | 内容 |
| --- | --- |
| `docs/教务业务架构与功能需求.md` | 业务方的原始需求（第五版）。功能编号 P01–P15，验收案例 A01–A16 |
| `docs/屿浠原型易用性优化方案.md` | 易用性优化方案（业务评审稿）：各岗位首屏、顶栏输入框、演示主线 |
| `docs/教务端原型.html`、`docs/学生端原型.html` | 老原型，独立的 HTML 文件，不参与构建 |

## 命令

- `npm run dev` — 开发服务器
- `npm run build` — 生成单文件 `dist/index.html`（交给业务方的离线原型）
- `npm run preview` — 预览构建结果（http://localhost:4173/）
- `npm run typecheck` — `tsc --noEmit`，strict，开了 `noUnusedLocals` 和 `noUnusedParameters`
- `npm test` — 用 Node 自带的 test runner 跑 `tests/workflows.test.mjs`；脚本带 `--experimental-strip-types`，在 Node 22.20 上跑通，共 11 个用例

仓库没有配置 ESLint / Prettier，检查只有上面两项。现有测试名带验收编号，如 `A07 · 锁定时段、释放占用、只扣一次，超余额停止`。

## 结构

技术栈：React 19、TypeScript、Vite 7、Tailwind v4，`vite-plugin-singlefile` 把产物打成单个 HTML。

| 文件 | 内容 |
| --- | --- |
| `src/model.ts` | 纯数据层，不依赖 React：类型（`Store` `Person` `Job` `School` `Course`）、`seed()`、流转规则（`route` `remind` `promiseDate` `settle` `stopSchool` `closeProject` `confirmProof`）、权限与查询（`canSee` `canPerson` `has` `inbox` `balance` `conflict`） |
| `src/desk.ts` | `Desk` Context 和 `useDesk()`；`KindView`（弹窗种类）、`Page`（页面名）两个联合类型；`useAction(t).move(...)` 封装一次任务流转 |
| `src/App.tsx` | 根组件：身份、学生、页面、弹窗栈等状态，IndexedDB 读写，顶栏和「切到下一位」接力条 |
| `src/Dashboard.tsx` | `pages`（每个岗位的导航）、`menuIcons`、首屏 `Home`、`TaskList`、`Tools`（全部操作）、`AdminPanel`（机构管理） |
| `src/Dialogs.tsx` | 弹窗路由 `Dialogs`：`names` 给标题，`render()` 按 `KindView` 分发到各组件；切换身份、调整演示日期、体验指引、消息等面板也在这里 |
| `src/ui.tsx` | 共用组件（`Dialog` `Pick` `DateField` `TextField` `Primary` `FileField` `TaskRow` `Tasks` `Avatar` …）和文案函数（`verb` `taskLabel` `jobTitle`） |
| `src/Search.tsx` | 顶栏输入框 `SmartSearch`，只在教务端显示 |
| `src/Tasks.tsx` | `TaskDetail` 任务详情、`Follow` 提醒／跟进／登记回复、`Transfer` 转派、`NewTask` 布置任务 |
| `src/Business.tsx` | `Intake` 咨询交接、`Order` 权益与订单、`Meeting` 会议督办、`Config` 产品与提醒规则、`Library` 机构资料与师资、`ImportPeople` 导入学生档案、`Assign` 分配负责人 |
| `src/Courses.tsx` | `Schedule` 我的课程／我的课表、`Ledger` 课时明细、`Booking` 安排一对一／开设班课 |
| `src/Records.tsx` | `Roster` 我的学生／学生名单、`StudentArea` 我的院校／我的材料、`FileCard` 学生档案、`SchoolCard` 申请详情、`Question` 向小助手提问 |
| `src/index.css`、`src/workspace.css` | 全部样式 |

## 几个关键机制

- **弹窗**：`open(kind, id, arg)` 打开，`App.tsx` 用一个栈管理，可以叠层。`KindView`、`Dialogs.tsx` 的 `names` 和 `render()` 是对应的三处，新增一种弹窗时三处都要加。
- **页面**：`pages[role]` 决定每个岗位的导航；第一项渲染 `Home`，其余在 `Dashboard` 组件里按页名分发，没匹配到的会落到 `TaskList`。新增页面要加 `desk.ts` 的 `Page`、`Dashboard.tsx` 的 `pages` 和 `Dashboard` 里的分发。
- **改数据**：调用 `save(提示, (s) => { … })`。`s` 是当前数据的 `structuredClone` 草稿，所以 `Store` 里只能放可克隆的数据。回调返回 `{ role, sid, job }` 且下一位不是当前身份时，保存后会显示「切到…」接力条。
- **任务流转**：`useAction(t).move(下一位, 阶段, 文案)` 内部调用 `model.ts` 的 `route()`，由它改阶段、写记录、发站内消息。
- **权限**：`canSee`（能否看到任务）、`canPerson`（能否看到学生）。`dual`（统管兼大教务）在 `has()` 里同时算作 `supervisor` 和 `senior`，但 `Actor` 类型不含它。
- **时间**：日期都是 `YYYY-MM-DD` 字符串，「今天」是 `d.day`（演示日期，`seed()` 里初始为 `2026-12-13`），可以在「调整演示日期」里往后拨。`src/` 里没有用真实系统时间。

## 约定

- 界面文案、测试名、提交信息都是中文。最近的提交格式是 `类型(范围): 描述`，如 `feat(prototype): …`。
- 代码风格很紧凑：短变量名（`d` 数据、`r` 身份、`t` 任务、`p` 学生），`src/` 里没有注释，导入全用相对路径。`@` 别名在 `vite.config.ts` 和 `tsconfig.json` 里配了，但没有被使用。
- 样式是 `index.css` / `workspace.css` 里手写的语义化 class（`panel` `soft` `primary` `stack` `row` …）。Tailwind v4 已引入，只有个别位置用了原子类；`src/utils/cn.ts` 的 `cn()` 没有被调用。图标用 `lucide-react`。主色 `--red: #e74537`。

## 易踩的坑

- **`public/` 不会被拷贝进产物**：`vite.config.ts` 设了 `publicDir: false`，`dist/` 里只有 `index.html` 一个文件。现有资源都是从 `src` 显式引用的：CSS 里写 `url("../public/sc.woff2?inline")`，TSX 里写 `new URL("../public/wave.png", import.meta.url).href`。
- **浏览器里的旧存档**：数据存在 IndexedDB 的 `yuxi-demo-v2`（`src/App.tsx`）。载入时只要有存档就直接用，没有版本校验，所以改了 `seed()` 或数据结构后，打开过原型的浏览器仍是旧数据。「重置演示」会用新的 `seed()` 覆盖存档，换 `key` 也会让旧存档失效。存档按浏览器和网址隔离，不跨设备共享。
- **保存会被忽略**：一次保存还没结束时，再调用 `save` 会被直接忽略。存档带 `revision`，其他标签页改过时，本次修改会被放弃并载入对方的版本。
- **测试直接加载 TS**：`tests/workflows.test.mjs` 导入 `../src/model.ts`，所以 `model.ts` 要保持能在 Node 里直接运行（现在它没有任何 import），也不能用 enum、namespace 这类 strip-types 不支持的语法。`tests/` 不在 `tsconfig.json` 的 `include` 里，`typecheck` 不覆盖它。
- `public/advanced.html`（约 480 KB）和 `public/advanced.woff2` 没有被 `src` 引用，不参与构建。

## 易用性

除了开头那条，`docs/屿浠原型易用性优化方案.md` 里写到的做法包括：常用操作都要能从页面点到；表单带入已知信息、只补缺项；提醒、转派、改期在发送前显示对象和影响；未定的业务规则显示「待确认」，不写死数值；首轮演示只用站内消息和样例数据，不接真实支付、外部通知或通用 AI 服务。
