import { ArrowRight, CheckCircle2, CircleHelp, Clock3, Flag } from "lucide-react";
import {
  actorName, current, dateText, dayName, lookup, roles, schoolNames, upcoming, waiting, type Job,
} from "./model";
import { description, icons, Seal, taskLabel, useDesk, verb } from "./ui";
import { academic, overdue } from "./overview";
import { deadlineImpact } from "./Business";

function Context({ t }: { t: Job }) {
  const { d, r, sid, people, open } = useDesk();
  const Icon = icons[t.kind];
  const p = lookup(d, r === "student" ? sid : t.sid);
  if (r === "student") return null;
  const schools = academic(r)
    ? p.schools.filter((s) => t.schools?.includes(s.name) && current(s))
    : [];
  if (t.course) {
    const c = t.course;
    return (
      <aside className="focus-card lesson-card">
        <h3><Icon size={17} />{t.kind === "班课" ? "班课" : "一对一"} · {t.stage}</h3>
        <strong>{c.slot.slice(11)}</strong>
        <div>{dateText(c.slot)} · {dayName(c.slot)}</div>
        <small>{c.subject} · {c.room}</small>
      </aside>
    );
  }
  if (schools.length) {
    return (
      <aside className="focus-card">
        <h3>关联院校 · 官方截止</h3>
        {schools.map((s) => (
          <button key={s.name} onClick={() => open("院校", p.id, s.name)}>
            <Seal i={schoolNames.indexOf(s.name)} />
            <span>{s.name}</span><time>{dateText(s.deadline)}</time>
          </button>
        ))}
      </aside>
    );
  }
  let title = t.kind + "进度";
  let facts = [
    ["当前阶段", t.stage],
    ["事项编号", t.id],
  ];
  if (t.kind === "截止变更") {
    title = "截止变更预览";
    facts = [
      ["原截止", d.deadline],
      ["拟调整至", t.proposed || "待确认"],
      ["影响范围", deadlineImpact(people).length + " 名学生"],
    ];
  } else if (t.kind === "交接") {
    title = "签约档案";
    facts = [["服务", p.service], ["合同附件", p.contract ? "已附" : "待补充"]];
  } else if (t.kind === "权益变更") {
    title = "变更申请";
    facts = [["服务", p.service], ["申请内容", t.title + " " + (t.value || "")]];
  } else if (t.kind === "委托") {
    title = "本次委托";
    facts = [["交付状态", t.stage], ["授权资料", t.versions.filter((v) => v.by !== "resource").at(-1)?.name || "暂无附件"]];
  } else if (t.kind === "答疑") {
    title = "答疑记录";
    facts = [["问题编号", t.id], ["处理阶段", t.stage], ["已有记录", t.events.length + " 条"]];
  } else if (t.versions.length) {
    title = "最新资料";
    facts = [["文件", t.versions.at(-1)!.name], ["提交日期", t.versions.at(-1)!.day]];
  } else if (t.promise) {
    facts.push(["承诺日", t.promise]);
  }
  return (
    <aside className="focus-card">
      <h3><Icon size={18} />{title}</h3>
      <dl>{facts.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}</dl>
    </aside>
  );
}

export function Priority({ compact = false }: { compact?: boolean }) {
  const { d, r, open, queue, jobs, people } = useDesk();
  const t = queue[0];
  const student = r === "student";
  if (!t) {
    const track = jobs.some((j) => waiting(j, r) && j.follow!.on > d.day);
    return (
      <section className="priority-clear">
        <CheckCircle2 size={21} />
        <strong>当前没有待办</strong>
        <button onClick={() => track ? open("名单", "", "等回复") : open("记录")}>
          {track ? "查看等回复" : "查看处理记录"}<ArrowRight size={16} />
        </button>
      </section>
    );
  }
  const handoff = waiting(t, r);
  const future = upcoming(d, t);
  const action = handoff
    ? t.promise ? "安排跟进" : "提醒" + actorName(d, t.actor, t.sid)
    : t.stage === "待上课" && !future && r === "teacher" ? "填写课后反馈" : verb(t, r);
  const status = t.course && t.stage === "待上课" ? dateText(t.course.slot) + "上课"
    : t.stage === "待确认时间" ? dateText(t.due) + "前确认"
    : student && t.stage === "已约定" ? "等原件"
    : overdue(t, d.day)
    ? "已逾期"
    : handoff
      ? "今日跟进"
      : t.due
        ? dateText(t.due) + (t.course ? "" : "前")
        : "待排期";
  const summary = compact && t.kind === "截止变更"
    ? dateText(d.deadline) + " → " + dateText(t.proposed || "") +
      " · 影响 " + deadlineImpact(people).length + " 名学生"
    : description(d, t, r);
  return (
    <section className={compact ? "priority-line" : "hero"}>
      <div className="copy">
        <div className="meta">
          <span><Flag size={14} fill="currentColor" />{future ? "下一节课" : "优先处理"}</span>
          <em /><Clock3 size={16} />{status}
        </div>
        <h2>{taskLabel(d, t, r)}</h2>
        <p>{r === "dual" && roles[handoff ? t.follow!.by : t.actor][0] + " · "}{summary}</p>
        <div className="actions">
          <button className="primary"
            onClick={() => open(handoff ? (t.promise ? "进度" : "提醒") : "任务", t.id)}
          >
            {action}<ArrowRight size={18} />
          </button>
          {student ? (
            <button className="help" onClick={() => open("帮助", t.id)}>
              <CircleHelp size={17} />怎么做？
            </button>
          ) : handoff && !compact ? (
            <button className="help" onClick={() => open("任务", t.id)}>查看上次联系</button>
          ) : null}
        </div>
      </div>
      {!compact && <Context t={t} />}
    </section>
  );
}
