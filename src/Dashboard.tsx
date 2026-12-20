import { useState } from "react";
import {
  CalendarDays,
  ListChecks,
  PanelsTopLeft,
  CircleHelp,
  ClipboardCheck,
  UserRoundPlus,
  LayoutGrid,
  Users,
  History,
  BookOpen,
  Plus,
  MessagesSquare,
  FolderOpen,
  BriefcaseBusiness,
  Settings2,
  GraduationCap,
  PackageCheck,
  FilePenLine,
  ArrowLeftRight,
  CalendarCheck,
  AlertCircle,
  Download,
  NotebookPen,
  type LucideIcon,
} from "lucide-react";
import {
  addDays,
  canRoster,
  current,
  dateText,
  dayName,
  done,
  has,
  roles,
  waiting,
  upcoming,
  type Role,
  type Job,
} from "./model";
import {
  Heading,
  Tasks,
  Row,
  useDesk,
  type Page,
} from "./ui";
import { Board } from "./Board";
import { Calendar } from "./Calendar";
import { Priority } from "./Priority";
import { teacherPending } from "./overview";
import { Roster, ContactCard, StudentArea } from "./Records";
import { Schedule } from "./Courses";

export const pages: Record<Role, Page[]> = {
  student: ["我的任务", "我的院校", "我的课程", "我的材料"],
  head: ["工作台", "我的学生", "跟进记录", "全部操作"],
  senior: ["工作台", "我的学生", "全部操作"],
  supervisor: ["工作台", "学生名单", "会议督办", "全部操作"],
  dual: ["工作台", "学生名单", "全部操作"],
  consult: ["工作台", "我的学生", "签约交接", "全部操作"],
  admin: ["工作台", "学生名单", "机构管理", "全部操作"],
  teacher: ["工作台", "我的课表", "我的任务", "全部操作"],
  assistant: ["工作台", "授权任务", "全部操作"],
  resource: ["工作台", "委托订单", "全部操作"],
};
export const menuIcons: Partial<Record<Page, LucideIcon>> = {
  工作台: LayoutGrid,
  我的任务: LayoutGrid,
  我的学生: Users,
  学生名单: Users,
  跟进记录: History,
  我的课表: CalendarDays,
  我的院校: GraduationCap,
  我的材料: FolderOpen,
  我的课程: BookOpen,
  会议督办: NotebookPen,
  机构管理: Settings2,
  签约交接: FilePenLine,
  委托订单: PackageCheck,
  授权任务: ClipboardCheck,
};
type Tool = [string, LucideIcon, () => void, string?];
function useTools() {
  const { open, nav, r } = useDesk();
  const items: Tool[] = [];
  if (r === "consult") {
    items.push(
      ["新建学生档案", UserRoundPlus, () => open("交接"), "可先保存草稿"],
      [
        "交接进度",
        ClipboardCheck,
        () => nav("签约交接"),
        "查看退回与已接收的交接",
      ],
    );
  }
  if (has(r, "supervisor", "senior"))
    items.push(
      [
        "安排一对一",
        CalendarDays,
        () => open("预约"),
        "查余量、选时间或申请专业支援",
      ],
      ["核对课时与材料", ClipboardCheck, () => open("审核")],
    );
  if (has(r, "head", "supervisor", "senior")) {
    items.push(
      ["布置任务", Plus, () => open("布置任务"), "指定执行人、日期和完成事项"],
      [
        "跟进名单",
        Users,
        () => open("名单", "", "等回复"),
        "查看承诺与上次联系",
      ],
      [
        "会议督办",
        NotebookPen,
        () => open("会议"),
        "跟进上次会议，生成逐生任务",
      ],
    );
    if (r === "head")
      items.push(["待核对提交", ClipboardCheck, () => open("审核")]);
  }
  if (has(r, "supervisor", "senior"))
    items.push(
      ["开设班课", BookOpen, () => open("班课")],
      [
        "权益与订单",
        BriefcaseBusiness,
        () => open("变更"),
        "按学生查课时、赠课和延期",
      ],
      [
        "院校与材料",
        GraduationCap,
        () => nav(r === "senior" ? "我的学生" : "学生名单"),
        "在学生档案内查看逐校进度",
      ],
    );
  if (r === "admin")
    items.push(
      ["分配负责人", Users, () => open("找人")],
      ["产品与提醒规则", Settings2, () => open("配置")],
      ["机构资料与师资", BookOpen, () => open("资源")],
      ["导入学生", Download, () => open("导入")],
      ["权益与订单", BriefcaseBusiness, () => open("变更")],
    );
  if (has(r, "admin", "supervisor"))
    items.push(["整体看板", AlertCircle, () => nav("整体看板"), "核对任务风险、逐校进度与课时"]);
  if (has(r, "consult", "senior", "supervisor", "head", "assistant", "teacher"))
    items.push(["机构资料与师资", BookOpen, () => open("资源"), "查看授权模板和讲师排期"]);
  if (r === "teacher")
    items.push(
      ["我的课次", CalendarCheck, () => nav("我的课表")],
      ["文书与反馈", FilePenLine, () => open("名单", "", "材料")],
    );
  if (r === "assistant")
    items.push(["答疑与收件", ClipboardCheck, () => nav("授权任务")]);
  if (r === "resource")
    items.push(["本次委托", PackageCheck, () => nav("委托订单")]);
  items.push(
    ["查看消息", MessagesSquare, () => open("消息")],
    ["处理记录", History, () => open("记录")],
  );
  if (r === "head") items.splice(1, 0, items.splice(-2, 1)[0]);
  return items;
}
export function Tools({ compact = false }: { compact?: boolean }) {
  const items = useTools();
  const { nav, r, open } = useDesk();
  if (!compact)
    return (
      <div className="columns">
        <section className="panel list">
          <Heading title="办理业务" />
          {items.map(([title, icon, click, sub], i) => (
            <Row
              key={title}
              icon={icon}
              title={title}
              sub={sub}
              click={click}
              tone={i % 5}
            />
          ))}
        </section>
        <div className="stack side">
          <section className="panel list">
            <Heading title="演示与帮助" />
            <Row
              title="切换演示身份"
              sub={roles[r][0]}
              icon={ArrowLeftRight}
              click={() => open("角色")}
            />
            <Row
              title="体验指引"
              icon={CircleHelp}
              click={() => open("帮助")}
            />
            <Row
              title="调整演示日期"
              sub="查看到期跟进和逾期提醒"
              icon={CalendarDays}
              click={() => open("模拟时间")}
            />
          </section>
          {has(r, "supervisor", "admin") && <Stats />}
        </div>
      </div>
    );
  return (
    <section className="panel list">
      <Heading title="常用操作" action="全部" click={() => nav("全部操作")} />
      {items.slice(0, 3).map(([title, icon, click], i) => (
        <Row
          key={title}
          icon={icon}
          title={title}
          click={click}
          tone={i === 1 ? 2 : i === 2 ? 3 : 0}
        />
      ))}
    </section>
  );
}
function Stats() {
  const { people, nav } = useDesk();
  const schools = people.flatMap((p) => p.schools);
  const accepted = (s: { result?: string }) => s.result === "合格 · 已核验";
  return (
    <section className="panel">
      <Heading
        title="申请进度"
        action="整体看板"
        click={() => nav("整体看板")}
      />
      <div className="stats">
        {[
          [people.filter((a) => a.active).length, "在读学生"],
          [schools.filter(current).length, "在办项目"],
          [schools.filter((s) => s.steps["网上提交"]).length, "已提交项目"],
          [
            people.filter((p) => p.schools.some(accepted)).length,
            "已核验合格人数",
          ],
          [schools.filter(accepted).length, "合格项目"],
          [schools.filter((s) => s.steps["实际应考"]).length, "已应考项目"],
        ].map(([n, s]) => (
          <div key={s}>
            <strong>{n}</strong>
            <small>{s}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
const pending = (t: Job) =>
  ["待核对课时", "待检查", "待验收", "待教务核对", "待审批", "待接收"].includes(
    t.stage,
  );
export function TaskList({
  filter = "",
  embedded = false,
}: {
  filter?: string;
  embedded?: boolean;
}) {
  const { r, d, jobs, queue, page } = useDesk();
  const all = jobs.filter((t) => !done(t));
  const groups: Record<string, Job[]> = {
    待我办: queue,
    等他人处理: all.filter((t) => !queue.includes(t) && t.stage !== "草稿" && (!has(r, t.actor) || t.stage === "等学生回复")),
    待核对:
      r === "student"
        ? all.filter((t) => pending(t) || t.stage === "待专业反馈")
        : queue.filter(pending),
  };
  if (has(r, "head", "senior", "supervisor", "admin")) {
    groups["等回复"] = all.filter((t) => !!t.follow && !has(r, t.actor));
    groups["承诺未完成"] = all.filter((t) => !!t.promise);
    groups["已逾期"] = all.filter((t) => t.due && t.due < d.day);
    groups["老师未反馈"] = all.filter(teacherPending);
    groups["未确认报考"] = all.filter((t) => t.kind === "报考意向");
  }
  if (r === "teacher") groups["材料"] = jobs.filter((t) => !t.course);
  groups["全部"] = jobs;
  groups["已完结"] = jobs.filter(done);
  if (r === "consult") groups["草稿"] = jobs.filter((t) => t.stage === "草稿");
  const [key, K] = useState(
    filter ||
      (embedded && page === "跟进记录"
        ? "等回复"
        : embedded
          ? "全部"
          : "待我办"),
  );
  const list = groups[key] || jobs;
  const content = (
    <>
      <div className="chips">
        {Object.keys(groups).map((k) => (
          <button
            key={k}
            className={key === k ? "picked" : ""}
            onClick={() => K(k)}
          >
            {k} {groups[k].length}
          </button>
        ))}
      </div>
      {key === "等回复" && (
        <small>点击事项查看联系记录、承诺和下次跟进时间。</small>
      )}
      <Tasks list={list} empty={"暂无「" + key + "」事项"} />
    </>
  );
  return embedded ? (
    <div className="columns">
      <section className="panel list">{content}</section>
      <div className="stack side">
        <Tools compact />
      </div>
    </div>
  ) : (
    content
  );
}
type WorkspaceView = "我的待办" | "整体看板" | "日历视图";
const viewIcons = {
  我的待办: ListChecks,
  整体看板: PanelsTopLeft,
  日历视图: CalendarDays,
} as const;
export function workspaceViews(r: Role): WorkspaceView[] {
  if (r === "student") return ["我的待办"];
  if (r === "senior") return ["我的待办", "日历视图"];
  if (r === "dual") return ["我的待办", "整体看板", "日历视图"];
  if (has(r, "admin", "supervisor")) return ["我的待办", "整体看板"];
  return ["我的待办"];
}
const defaultView = (r: Role): WorkspaceView =>
  r === "senior"
    ? "日历视图"
    : has(r, "admin", "supervisor")
      ? "整体看板"
      : "我的待办";
export const isHome = (r: Role, page: Page) =>
  page === pages[r][0] || workspaceViews(r).includes(page as WorkspaceView);

function Home() {
  const { r, d, name, open, nav, queue, jobs, page } = useDesk();
  const student = r === "student";
  const mode = page !== pages[r][0] ? (page as WorkspaceView) : defaultView(r);
  const track = jobs.filter((t) => waiting(t, r) && t.follow!.on > d.day);
  const rest = queue.slice(1);
  const lessons = r === "teacher" ? rest.filter((t) => upcoming(d, t)) : [];
  const now = rest.filter((t) => !lessons.includes(t));
  const title = mode === "我的待办" ? "你好，" + name :
    student ? mode === "整体看板" ? "我的申请" : "我的日历" :
    roles[r][0] + "工作台";
  return (
    <>
      <div className="welcome workspace-heading">
        <div>
          <h1>
            {title}
            {student && mode === "我的待办" && (
              <img src={new URL("../public/wave.png", import.meta.url).href}
                alt="" className="inline-block w-[1.1em] align-text-bottom" />
            )}
          </h1>
          <button className="date" onClick={() => open("模拟时间")} title="调整演示日期">
            <CalendarDays size={16} />
            {d.day.slice(0, 4)}年{dateText(d.day)} <span>{dayName(d.day)}</span>
          </button>
        </div>
        {student && (
          <button className="guide-link" onClick={() => open("帮助")}>
            <CircleHelp size={16} />体验指引
          </button>
        )}
        {workspaceViews(r).length > 1 && (
          <div className="segments workspace-views" aria-label="切换工作台视图">
            {workspaceViews(r).map((view) => {
              const Icon = viewIcons[view];
              return (
                <button key={view} aria-pressed={view === mode} onClick={() => nav(view)}>
                  <Icon size={17} />
                  {view}
                  {view === "我的待办" && <span>{queue.length}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {mode !== "我的待办" ? (
        <>
          {!student && <Priority compact />}
          {mode === "整体看板" ? <Board /> : <Calendar key={d.day} />}
        </>
      ) : (
      <div className="columns">
        <div className="stack">
          <Priority />
          {(r !== "teacher" || !!now.length || !lessons.length) && <section className="panel list">
            <Heading
              title={r === "teacher" ? "现在可办" : "接下来"}
              count={now.length}
              action="全部任务"
              click={() => open("全部任务")}
            />
            <Tasks list={now.slice(0, 5)} empty="暂时没有其他待办" />
          </section>}
          {!!lessons.length && <section className="panel list">
            <Heading title="接下来的课" count={lessons.length} action="我的课表" click={() => nav("我的课表")} />
            <Tasks list={lessons.slice(0, 5)} />
          </section>}
          {r === "consult" && jobs.some((t) => t.stage === "草稿") && (
            <section className="panel list">
              <Heading title="签约草稿" action="全部交接" click={() => nav("签约交接")} />
              <Tasks list={jobs.filter((t) => t.stage === "草稿")} />
            </section>
          )}
          {track.length > 0 && (
            <section className="panel list">
              <Heading
                title="等回复"
                count={track.length}
                action="查看全部"
                click={() => open("名单", "", "等回复")}
              />
              <Tasks list={track.slice(0, 3)} />
            </section>
          )}
        </div>
        <div className="stack side">
          {student ? (
            <>
              <ContactCard />
            </>
          ) : (
            <>
              <Tools compact />
              {has(r, "supervisor", "admin") ? (
                <Stats />
              ) : canRoster(r) ? (
                <section className="panel list">
                  <Heading
                    title={
                      r === "senior"
                        ? "未来 7 天课程"
                        : r === "consult"
                          ? "签约交接"
                          : "负责学生"
                    }
                    action="查看全部"
                    click={() => nav(r === "senior" ? "日历视图" : "我的学生")}
                  />
                  {r === "senior" ? (
                    <Tasks
                      list={jobs
                        .filter((j) => j.course && !done(j) &&
                          j.course.slot >= d.day && j.course.slot < addDays(d.day, 7))
                        .sort((a, b) =>
                          a.course!.slot.localeCompare(b.course!.slot),
                        )
                      }
                    />
                  ) : (
                    <ShortList />
                  )}
                </section>
              ) : (
                <section className="panel">
                  <Heading title={roles[r][0]} />
                  <p>{roles[r][2]}。只展示当前授权的事项与资料。</p>
                  <button className="soft" onClick={() => open("帮助")}>
                    查看体验指引
                  </button>
                </section>
              )}
            </>
          )}
        </div>
      </div>
      )}
    </>
  );
}
function ShortList() {
  const { people, open, r } = useDesk();
  return (
    <>
      {people
        .filter((p) => r !== "consult" || !p.active)
        .slice(0, 3)
        .map((p) => (
          <Row
            key={p.id}
            title={p.name}
            sub={p.target}
            click={() => open("学生", p.id)}
            icon={Users}
            tone={3}
          />
        ))}
    </>
  );
}
function AdminPanel() {
  const { d, people, open, queue } = useDesk();
  const signed = people.filter((p) => p.active);
  return (
    <div className="columns">
      <div className="stack">
        <section className="panel list">
          <Heading title="需要我确认" count={queue.length} />
          <Tasks list={queue} empty="已处理完本机构的待审批事项" />
        </section>
        <section className="panel list">
          <Heading title="本机构配置" />
          <Row
            title="负责人和班主任"
            sub={
              signed.filter((p) => p.head).length +
              " 位已分配班主任 · " +
              signed.length +
              " 位在读学生"
            }
            icon={Users}
            click={() => open("找人")}
          />
          <Row
            title="产品与提醒规则"
            sub={"当前版本 v" + d.version + " · " + d.price}
            icon={Settings2}
            tone={2}
            click={() => open("配置")}
          />
          <Row
            title="机构资料与师资"
            sub={(d.templates || d.library).length + " 条资源记录"}
            icon={BookOpen}
            tone={3}
            click={() => open("资源")}
          />
          <Row
            title="批量导入学生"
            sub="先预览核对，再创建咨询档案"
            icon={Download}
            tone={4}
            click={() => open("导入")}
          />
        </section>
      </div>
      <div className="stack side">
        <Stats />
        <section className="panel list">
          <Heading title="操作追溯" />
          <Row
            title="订单与权益"
            icon={BriefcaseBusiness}
            click={() => open("变更")}
          />
          <Row title="变更记录" icon={History} click={() => open("记录")} />
        </section>
      </div>
    </div>
  );
}
function MeetingBoard() {
  const { d, jobs, open, r, meetingIds, people, setMeetingIds } = useDesk();
  const ids = new Set(d.meetings.flatMap((m) => m.ids));
  const list = jobs.filter((t) => ids.has(t.id) && (!meetingIds || meetingIds.includes(t.sid)));
  const issued = new Set(d.meetings.filter((m) => m.by && has(r, m.by)).flatMap((m) => m.ids));
  const active = list.filter((t) => !done(t));
  const scope = people.filter((p) => meetingIds?.includes(p.id) && p.active);
  return (
    <div className="stack">
      <section className="panel list">
        <Heading title="上次未完" count={active.length} action="发起会议" click={() => open("会议")} />
        {meetingIds && <div className="chips">
          已筛选 · {scope.map((p) => p.name).join("、") || "无在读学生"}
          <button onClick={() => setMeetingIds(undefined)}>清除筛选</button>
        </div>}
        <strong>待我处理</strong>
        <Tasks list={active.filter((t) => has(r, t.actor))} empty="暂无待我处理的会议决定" />
        <strong>等他人处理</strong>
        <Tasks list={active.filter((t) => !has(r, t.actor))} empty="暂无待跟进的决定" />
      </section>
      <section className="panel list">
        <Heading title="我交办的会议任务" />
        <Tasks list={list.filter((t) => issued.has(t.id))} />
      </section>
    </div>
  );
}
export function Dashboard() {
  const { page, r } = useDesk();
  if (isHome(r, page)) return <Home />;
  return (
    <>
      <div className="welcome">
        <h1>{page}</h1>
      </div>
      {page === "会议督办" ? <MeetingBoard /> : page === "我的学生" || page === "学生名单" ? (
        <Roster />
      ) : page === "我的课程" || page === "我的课表" ? (
        <Schedule />
      ) : page === "我的院校" || page === "我的材料" ? (
        <StudentArea />
      ) : page === "机构管理" ? (
        <AdminPanel />
      ) : page === "全部操作" ? (
        <Tools />
      ) : (
        <TaskList embedded />
      )}
    </>
  );
}
