import { useEffect, useState } from "react";
import {
  ChevronRight, ClipboardList, Clock3, GraduationCap, Search, Users,
} from "lucide-react";
import {
  actorName, addDays, balance, current, dateText, done, roles, has,
  type Job, type Person, type School,
} from "./model";
import {
  academic, overdue, projectCount, projectFilters, projects, studentStages, teacherPending,
} from "./overview";
import { taskLabel, useDesk } from "./ui";

function Filter({
  label, value, options, set,
}: { label: string; value: string; options: string[]; set: (s: string) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
      <option value="">{label}</option>
      {[...new Set(options)].map((s) => <option key={s}>{s}</option>)}
    </select>
  );
}

function BoardSearch({ value, set }: { value: string; set: (q: string) => void }) {
  return (
    <label className="search">
      <Search size={16} />
      <input
        type="search"
        value={value}
        placeholder="姓名、学段或编号"
        aria-label="筛选学生"
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
const match = (p: Person, q: string) =>
  (p.name + p.target + p.id).toLowerCase().includes(q.trim().toLowerCase());
const lead = (p: Person) => p.lead ? roles[p.lead][1] : "待分配";

function useMeetingSelection(scope: string | undefined) {
  const { setMeetingIds } = useDesk();
  useEffect(() => {
    setMeetingIds(scope === undefined ? undefined : scope.split(",").filter(Boolean));
  }, [scope, setMeetingIds]);
}

function StudentBoard() {
  const { d, r, people, jobs, open } = useDesk();
  const incoming = jobs.filter((t) => t.kind === "交接" && t.stage === "待接收" && has(r, t.actor));
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("");
  const [focus, setFocus] = useState("");
  const list = people
    .filter((p) => match(p, q) && (!owner || lead(p) === owner))
    .map((p) => ({ p, stages: studentStages(p, jobs) }))
    .filter(({ p, stages }) => {
      const tasks = stages.flatMap((s) => s.tasks);
      switch (focus) {
        case "已逾期": return tasks.some((t) => overdue(t, d.day));
        case "等待回复": return tasks.some((t) => t.follow);
        case "意向待定": return p.schools.some(projectFilters.意向待定);
        case "未分配班主任": return p.active && p.service.includes("班课") && !p.head;
        default: return true;
      }
    });
  useMeetingSelection(q || focus || owner ? list.filter(({ p }) => p.active).map(({ p }) => p.id).join(",") : undefined);
  return (
    <>
      {has(r, "supervisor", "senior") && (
        <div className="incoming">
          <strong>待我接收 · {incoming.length}</strong>
          {incoming.map((t) => <button key={t.id} className="link" onClick={() => open("任务", t.id)}>
            {actorName(d, "student", t.sid)} · {t.id} <ChevronRight size={15} />
          </button>)}
          <small>接收后计入在读</small>
        </div>
      )}
      <div className="board-heading">
        <h2>学生进度 <span className="count">{list.length}</span></h2>
        <BoardSearch value={q} set={setQ} />
        <Filter label="全部总负责人" value={owner} options={people.map(lead)} set={setOwner} />
        <Filter label="全部情况" value={focus}
          options={["已逾期", "等待回复", "意向待定", "未分配班主任"]} set={setFocus} />
        {r === "admin" ? (
          <button className="board-action" onClick={() => open("找人")}>分配负责人</button>
        ) : (
          <button className="board-action" onClick={() => open("会议")}>会议督办</button>
        )}
      </div>
      <small>每列按学生计数，同一人可以同时上课和申请。点学生姓名看档案，点事项直接办理。</small>
      {!list.length ? <p>没有符合条件的学生。</p> : (
        <div className="student-lanes">
          {list[0].stages.map(({ title }, index) => {
            const cards = list.filter(({ stages }) => stages[index].show);
            return (
              <section key={title} className="student-lane">
                <h3>{title}<span>{cards.length + (index === 0 ? incoming.length : 0)}</span></h3>
                {index === 0 && !!incoming.length && <small>含待我接收 {incoming.length} 人，点击上方姓名办理</small>}
                {!cards.length && !(index === 0 && incoming.length) && <small>暂无学生</small>}
                {cards.map(({ p, stages }) => {
                  const { tasks, schools } = stages[index];
                  const next = tasks.slice().sort((a, b) =>
                    (a.follow?.on || a.due || "9999").localeCompare(b.follow?.on || b.due || "9999"),
                  )[0];
                  const late = tasks.filter((t) => overdue(t, d.day)).length;
                  return (
                    <article key={p.id} className="student-card">
                      <button onClick={() => open("学生", p.id)}>
                        <strong>{p.name}</strong><span>{p.id}</span><ChevronRight size={15} />
                      </button>
                      <small>{p.target}</small>
                      <small>{p.active ? "总负责人 " + lead(p) : p.service}
                        {late > 0 && <span className="urgent"> · 逾期 {late} 项</span>}
                      </small>
                      {schools?.map((a) => (
                        <button className="school-link" key={a.name} onClick={() => open("院校", p.id, a.name)}>
                          {a.name}<span>{a.closed ? "已结项" : a.result || (a.steps["网上提交"] ? "已提交" : a.choice)}</span>
                        </button>
                      ))}
                      {next ? (
                        <button className="next-item" onClick={() => open("任务", next.id)}>
                          <span>{next.course?.subject || next.title}</span>
                          <small>
                            {next.follow ? dateText(next.follow.on) + "跟进" : next.due ? dateText(next.due) : "日期待定"}
                            {" · "}{next.stage}
                            {tasks.length > 1 && " · 共 " + tasks.length + " 项"}
                          </small>
                        </button>
                      ) : !schools && <small>{index === 0 ? "等待分配" : p.service}</small>}
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function Projects({ people }: { people: Person[] }) {
  const { d, r, open } = useDesk();
  const [q, setQ] = useState("");
  const [key, setKey] = useState<keyof typeof projectFilters>("全部");
  const [school, setSchool] = useState("");
  const rows = projects(people.filter((p) => match(p, q)));
  const base = rows.filter((v) => !school || v.school.name === school);
  const list = base.filter((v) => projectFilters[key](v.school));
  const student = r === "student";
  const deadline = (a: School) =>
    current(a) && !a.steps["网上提交"] && a.deadline && a.deadline < d.day;
  return (
    <>
      <div className="board-heading">
        <h2>逐校申请 <span className="count">{list.length}</span></h2>
        {!student && <BoardSearch value={q} set={setQ} />}
        {!student && <Filter label="全部院校" value={school} set={setSchool}
          options={projects(people).map((v) => v.school.name)} />}
      </div>
      <div className="chips project-filters">
        {(Object.keys(projectFilters) as (keyof typeof projectFilters)[]).map((k) => {
          const count = projectCount(base.filter((v) => projectFilters[k](v.school)));
          return (
            <button key={k} className={key === k ? "picked" : ""} aria-pressed={key === k} onClick={() => setKey(k)}>
              {k} {!student && count.students + "人 / "}{count.total}项
            </button>
          );
        })}
      </div>
      <div className="board-table projects-table">
        <div className="table-head">
          <span>{student ? "院校与批次" : "学生 / 院校与批次"}</span>
          <span>报考意向</span><span>官方截止</span><span>提交 / 受理</span><span>实际应考</span><span>考试结果</span>
        </div>
        {list.map(({ p, school: a }) => (
          <button key={p.id + a.name} onClick={() => open("院校", p.id, a.name)}>
            <span>
              <strong>{!student && p.name + " · "}{a.name}{a.closed && " · 已结项"}</strong>
              <small>{a.batch}</small>
            </span>
            <span data-label="报考意向">{a.choice}</span>
            <span data-label="官方截止" className={deadline(a) ? "urgent" : ""}>{a.deadline || "待公布"}</span>
            <span data-label="提交 / 受理">
              {a.steps["网上提交"] ? "已提交" : "未登记"} / {a.steps["受理"] ? "已受理" : "—"}
            </span>
            <span data-label="实际应考">{a.steps["实际应考"] ? "已登记" : "未登记"}</span>
            <span data-label="考试结果">{a.result || "未登记"}</span>
          </button>
        ))}
      </div>
      {!list.length && <p>暂无符合条件的申请。</p>}
      <small>每所院校的申请批次单独计数，合格只计入已核验结果。</small>
    </>
  );
}

function TaskBoard() {
  const { r, d, jobs, open } = useDesk();
  const [key, setKey] = useState("进行中");
  const [kind, setKind] = useState("");
  const [owner, setOwner] = useState("");
  const [stage, setStage] = useState("");
  const [q, setQ] = useState("");
  const ownerName = (t: Job) => actorName(d, t.actor, t.sid);
  const tasks = jobs.filter((t) =>
    (!kind || kind === t.kind) && (!owner || owner === ownerName(t)) &&
    (!stage || stage === t.stage) &&
    (t.id + taskLabel(d, t, r)).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const active = tasks.filter((t) => !done(t));
  const groups: Record<string, Job[]> = {
    进行中: active,
    已逾期: active.filter((t) => overdue(t, d.day)),
    今日到期: active.filter((t) => t.due === d.day),
    暂停中: active.filter((t) => t.suspended),
  };
  if (academic(r)) {
    const meetings = new Set(d.meetings.flatMap((m) => m.ids));
    groups["等回复"] = active.filter((t) => t.follow);
    groups["承诺未完成"] = active.filter((t) => t.promise);
    groups["老师未反馈"] = active.filter(teacherPending);
    groups["会议未完"] = active.filter((t) => meetings.has(t.id));
    groups["待协调"] = active.filter((t) =>
      t.kind === "截止变更" || t.stage === "申请改期" || t.stage === "等待帮助",
    );
  }
  groups["已处理"] = tasks.filter(done);
  const list = groups[key].slice().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  useMeetingSelection(q || kind || owner || stage || key !== "进行中"
    ? [...new Set(list.filter((j) => j.kind !== "截止变更").flatMap((j) => j.course?.roster || [j.sid]))].join(",")
    : undefined);
  return (
    <>
      <div className="board-heading">
        <h2>{academic(r) ? "任务与风险" : "授权事项"} <span className="count">{list.length}</span></h2>
        <label className="search">
          <Search size={16} />
          <input type="search" aria-label="搜索事项" placeholder="学生、事项或编号"
            value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Filter label="全部经办人" value={owner} set={setOwner} options={jobs.map(ownerName)} />
        <Filter label="全部业务" value={kind} set={setKind} options={jobs.map((t) => t.kind)} />
        <Filter label="全部阶段" value={stage} set={setStage} options={jobs.map((t) => t.stage)} />
        {has(r, "supervisor", "senior", "head") && <button className="board-action" onClick={() => open("会议")}>发起会议</button>}
      </div>
      <div className="chips">
        {Object.entries(groups).map(([k, arr]) => (
          <button key={k} className={key === k ? "picked" : ""} aria-pressed={key === k} onClick={() => setKey(k)}>
            {k} {arr.length}
          </button>
        ))}
      </div>
      <div className="board-table risk-table">
        <div className="table-head">
          <span>事项 / 编号</span><span>当前经办</span><span>处理阶段</span>
          <span>到期日</span><span>{academic(r) ? "承诺日" : "最近更新"}</span>
          <span>{academic(r) ? "下次跟进" : "业务类型"}</span>
        </div>
        {list.map((t) => (
          <button key={t.id} onClick={() => open("任务", t.id)}>
            <span>
              <strong>{taskLabel(d, t, r)}</strong>
              <small>{t.id}{t.suspended && " · 已暂停"}
                {academic(r) && t.follow && t.events[0] && " · 上次记录 " + t.events[0].day}
              </small>
            </span>
            <span data-label="当前经办">{ownerName(t)}</span>
            <span data-label="处理阶段">{t.stage}</span>
            <span data-label="到期日" className={overdue(t, d.day) ? "urgent" : ""}>
              {t.due || "待定"}{overdue(t, d.day) && <small>已逾期</small>}
            </span>
            <span data-label={academic(r) ? "承诺日" : "最近更新"}>
              {academic(r) ? t.promise || "—" : t.events[0]?.day || "—"}
            </span>
            <span data-label={academic(r) ? "下次跟进" : "业务类型"}>
              {academic(r) ? t.follow?.on || "—" : t.kind}
            </span>
          </button>
        ))}
      </div>
      {!list.length && <p>暂无符合条件的事项。</p>}
    </>
  );
}

function HourBoard({ people }: { people: Person[] }) {
  const { d, open } = useDesk();
  const [q, setQ] = useState("");
  const list = people.filter((p) => match(p, q));
  return (
    <>
      <div className="board-heading">
        <h2>一对一课时 <span className="count">{list.length}</span></h2>
        <BoardSearch value={q} set={setQ} />
      </div>
      <div className="board-table hours-table">
        <div className="table-head">
          <span>学生 / 服务</span><span>购买</span><span>赠送</span><span>已用</span>
          <span>预约占用</span><span>账面剩余</span><span>有效期</span>
        </div>
        {list.map((p) => {
          const { used, booked, free } = balance(d, p);
          const expired = p.expiry && p.expiry < d.day;
          return (
            <button key={p.id} onClick={() => open("课时", p.id)}>
              <span><strong>{p.name}</strong><small>{p.service}</small></span>
              <span data-label="购买">{p.hours}</span>
              <span data-label="赠送">{p.gift}</span>
              <span data-label="已用">{used}</span>
              <span data-label="预约占用">{booked}</span>
              <span data-label="账面剩余">
                {free} 小时
                <meter min="0" max={p.hours + p.gift || 1} value={free} aria-label="剩余课时" />
              </span>
              <span data-label="有效期" className={expired ? "urgent" : ""}>
                {p.expiry || "待确认"}{expired && " 已过期"}
              </span>
            </button>
          );
        })}
      </div>
      {!list.length && <p>暂无符合条件的课时记录。</p>}
      <small>单位为小时。预约先占用，课后核对再扣减。点学生查看逐笔明细。</small>
    </>
  );
}

export function Board() {
  const { d, r, people, jobs } = useDesk();
  const [tab, setTab] = useState(0);
  if (!academic(r))
    return <section className="panel board-panel"><TaskBoard /></section>;
  const active = people.filter((p) => p.active);
  const rows = projects(active);
  const hours = active.filter((p) => p.hours + p.gift > 0 || p.service.includes("一对一"));
  const pending = jobs.filter((t) => !done(t));
  const due = pending.filter((t) => t.due && t.due >= d.day && t.due <= addDays(d.day, 6));
  const metrics = [
    [Users, "学生档案", people.length, "人", active.length + " 人在读"],
    [GraduationCap, "逐校申请", rows.length, "项",
      projectCount(rows).students + " 人 · " + rows.filter((v) => current(v.school)).length + " 项在办"],
    [ClipboardList, "任务与风险", pending.length, "项",
      pending.filter((t) => overdue(t, d.day)).length + " 项逾期 · 未来 7 天到期 " + due.length + " 项"],
    [Clock3, "一对一课时", hours.length, "人",
      "预约占用 " + hours.reduce((n, p) => n + balance(d, p).booked, 0) + " 小时"],
  ] as const;
  return (
    <div className="board">
      <div className="board-metrics">
        {metrics.map(([Icon, label, n, unit, note], i) => (
          <button key={label} onClick={() => setTab(i)} aria-pressed={tab === i}>
            <Icon size={19} /><span>{label}</span>
            <strong>{n}<span>{unit}</span></strong>
            <small>{note}</small>
          </button>
        ))}
      </div>
      <section className="panel board-panel">
        {tab === 0 ? <StudentBoard /> : tab === 1 ? <Projects people={active} /> :
          tab === 2 ? <TaskBoard /> : <HourBoard people={hours} />}
      </section>
    </div>
  );
}
