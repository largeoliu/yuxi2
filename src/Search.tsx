import { Fragment, useEffect, useRef, useState } from "react";
import { Search, X, ArrowUpRight, CornerDownLeft, Sparkles } from "lucide-react";
import {
  addDays,
  applies,
  balance,
  canFollow,
  dateText,
  done,
  has,
  lookup,
  slotText,
  roles,
  type Job,
} from "./model";
import { jobTitle, useDesk, type KindView } from "./ui";
import { exampleQuestions } from "./ask";

export type Result = {
  type: string;
  title: string;
  note: string;
  kind: KindView;
  id?: string;
  arg?: string;
};
export function useResults(input: string) {
  const { r, d, people, jobs, queue } = useDesk();
  const q = input.trim().replace(/\s+/g, "").toLowerCase();
  const hasWord = (s: string) =>
    q.includes(s.toLowerCase().replace(/\s+/g, ""));
  const result: Result[] = [];
  function add(
    type: string,
    title: string,
    note: string,
    kind: KindView,
    id?: string,
    arg?: string,
  ) {
    result.push({ type, title, note, kind, id, arg });
  }
  const manager = has(r, "senior", "supervisor");
  const staff = manager || r === "head";
  const roster = people.filter((p) => p.active);
  function display(t: Job, urge = false) {
    const type = t.course ? "课次" : "任务";
    const name = t.kind === "班课" ? "" : lookup(d, t.sid).name + " · ";
    const direct = urge && canFollow(r, t);
    const details = direct
      ? "提醒" + roles[t.actor][0] + " · 发送前核对"
      : t.stage;
    add(
      direct ? "提醒" : type,
      name + jobTitle(t),
      t.id +
        " · " +
        (t.kind === "班课" ? "" : t.sid + " · ") +
        (t.course ? slotText(t.course.slot) + " · " : "") +
        details,
      direct ? "提醒" : "任务",
      t.id,
    );
  }
  if (!q) {
    if (staff) {
      add("常用", "布置任务", "选学生、填写内容和日期", "布置任务");
      add(
        "常用",
        "谁承诺了还没交",
        "查看待跟进的承诺",
        "名单",
        "",
        "承诺未完成",
      );
    }
    if (manager) add("常用", "安排一对一", "核对课时并选择时段", "预约");
    if (r === "consult") add("常用", "新建咨询档案", "可先保存草稿", "交接");
    if (r === "admin")
      add("常用", "分配负责人", "指定学生的负责人和班主任", "找人");
    const recent = [
      ...new Set(d.log.filter((e) => has(r, e.by)).map((e) => e.job)),
    ]
      .map((id) => jobs.find((t) => t.id === id))
      .filter((t): t is Job => !!t)
      .slice(0, 2);
    for (const t of recent) {
      display(t);
      result[result.length - 1].type = "最近";
    }
    queue
      .filter((t) => !recent.includes(t))
      .slice(0, 3)
      .forEach((t) => display(t));
    if (!result.length) jobs.slice(0, 3).forEach((t) => display(t));
    return result;
  }
  const named = people.filter((p) => hasWord(p.name) || hasWord(p.id));
  if (named.length > 1) {
    for (const p of named) add("选学生", p.name + " · " + p.id, p.target + " · 查看相关事项", "学生", p.id);
    return result;
  }
  const matches = named.length
    ? named
    : people.filter((p) =>
        (p.name + p.id + p.target).toLowerCase().includes(q),
      );
  const specified = /小[\u4e00-\u9fa5]|[stc]-\d{3}/i.test(q);
  const taskId = jobs.find((t) => hasWord(t.id));
  const targets = named.length
    ? named.filter((p) => p.active)
    : specified
      ? []
      : roster;
  const tasks = taskId
    ? [taskId]
    : named.length
      ? jobs.filter((t) => named.some((p) => applies(t, p.id)))
      : jobs;
  const tokens = [
    "推荐信",
    "成绩单",
    "成绩",
    "托福",
    "研究计划书",
    "计划书",
    "报考",
    "面试",
    "上课时间",
    "课时",
    "答疑",
    "预约",
    "一对一",
    "班课",
    "交接",
    "收件",
    "东京大学",
    "早稻田",
    "京都大学",
  ];
  const token = tokens.find(hasWord);
  const relevant = token
    ? tasks.filter(
        (t) =>
          (
            t.title +
            t.kind +
            (t.course?.subject || "") +
            t.schools?.join("")
          ).includes(token) ||
          (token === "一对一" && t.kind === "预约"),
      )
    : tasks;
  if (
    staff &&
    /承诺|未回复|没回|未反馈|逾期/.test(q) &&
    !named.length &&
    !specified
  ) {
    const key = hasWord("承诺")
      ? "承诺未完成"
      : hasWord("逾期")
        ? "已逾期"
        : "等回复";
    add("名单", key, "按每位学生分别跟进", "名单", "", key);
  } else if (staff && /催|提醒/.test(q)) {
    if (!specified || taskId || named.length)
      relevant
        .filter(
          (t) =>
            canFollow(r, t) &&
            (hasWord("老师")
              ? t.actor === "teacher"
              : !named.length || t.actor === "student"),
        )
        .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"))
        .forEach((t) => display(t, true));
    if (!result.length && (taskId || named.length))
      relevant.forEach((t) => display(t));
  } else if (manager && /核对课时|课后核对/.test(q)) {
    tasks.filter((t) => t.stage === "待核对课时").forEach((t) => display(t));
  } else if (
    /课时|还剩|剩余/.test(q) &&
    has(r, "admin", "supervisor", "senior", "head")
  ) {
    for (const p of targets) {
      const b = balance(d, p);
      add(
        "课时",
        p.name + " · 可用 " + b.free + " 小时",
        p.id + " · 已用 " + b.used + " · 预约占用 " + b.booked,
        "课时",
        p.id,
      );
    }
  } else if (manager && /排课|安排|约一|预约|约课/.test(q) && !taskId) {
    for (const p of targets)
      add(
        "预约",
        "给" + p.name + "安排" + (hasWord("面试") ? "面试练习" : "一对一"),
        p.id + " · " + p.target,
        "预约",
        p.id,
        hasWord("面试") ? "面试" : "",
      );
  } else if (staff && /布置|新建任务|让.+交|交一下|周.前交/.test(q)) {
    const week = q.match(/周([一二三四五六日天])/);
    const now = new Date(d.day).getUTCDay();
    const date = week
      ? addDays(d.day, ("日一二三四五六天".indexOf(week[1]) - now + 7) % 7)
      : hasWord("明天")
        ? addDays(d.day, 1)
        : addDays(d.day, 3);
    const title = token?.includes("成绩")
      ? "上传托福成绩单"
      : q.match(/交(.+)$/)?.[1];
    for (const p of targets) {
      const exists = jobs.find(
        (t) =>
          t.sid === p.id &&
          !done(t) &&
          title &&
          (t.title === title || (title.includes("成绩") && t.kind === "成绩")),
      );
      if (exists) {
        display(exists);
        result[result.length - 1].note =
          "已有此任务 · " + dateText(exists.due) + "前";
        if (canFollow(r, exists)) display(exists, true);
      } else
        add(
          "布置",
          "给" + p.name + "布置任务",
          p.id + " · " + dateText(date) + "前 · " + (title || "补充任务内容"),
          "布置任务",
          p.id,
          (title || "") + "|" + date,
        );
    }
  } else {
    for (const p of matches)
      add("学生", p.name, p.id + " · " + p.target, "学生", p.id);
    for (const t of tasks) {
      const hay = [
        t.title,
        t.kind === "答疑" ? t.note : "",
        t.kind,
        t.id,
        t.stage,
        t.course?.subject,
        t.course?.slot,
        t.course?.teacher,
        t.schools?.join(""),
        lookup(d, t.sid).name,
      ]
        .join(" ")
        .toLowerCase();
      if (
        hay.includes(q) ||
        t === taskId ||
        ((!specified || named.length) && token && relevant.includes(t)) ||
        (named.length && !token && /进度|详情/.test(q))
      )
        display(t);
    }
    if (staff && /会议|开会/.test(q))
      add("操作", "会议督办", "查看上次会议的未完成事项", "会议");
    if (r === "consult" && /建档|新建/.test(q))
      add("操作", "新建档案", "填写签约交接", "交接");
  }
  return result;
}
export function SmartSearch() {
  const [value, V] = useState(""),
    [visible, B] = useState(false),
    [asking, setAsking] = useState(false),
    [selection, I] = useState<number>();
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const desk = useDesk();
  const { open, r } = desk;
  const query = value.trim();
  const hits = useResults(value);
  const ask: Result = {
    kind: "问 AI", type: "问 AI", title: "问 AI",
    note: query || "用自己的话提问，可以继续追问", arg: query,
  };
  const examples = asking && !query;
  const items: Result[] = examples
    ? exampleQuestions(desk).map((q) => ({ ...ask, title: q, note: "", arg: q }))
    : asking ? [ask] : [ask, ...hits];
  const index = selection ?? (examples ? -1 : !asking && query && hits.length ? 1 : 0);
  const hide = () => {
    B(false);
    I(undefined);
  };
  function focus(askMode: boolean) {
    setAsking(askMode);
    I(undefined);
    B(true);
    input.current?.focus();
  }
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) hide();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    if (visible)
      ref.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [index, visible]);
  function select(i: Result) {
    if (i.kind === "问 AI" && !i.arg) {
      V("");
      focus(true);
      return;
    }
    if (i.type !== "选学生") V("");
    setAsking(false);
    hide();
    open(i.kind, i.id, i.arg);
  }
  return (
    <div
      ref={ref}
      className="smart"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) hide();
      }}
    >
      <div className="finder">
        {asking ? (
          <button className="ask-mode" aria-label="返回普通搜索" onClick={() => focus(false)}>
            <Sparkles size={15} />问 AI<X size={14} />
          </button>
        ) : <Search size={18} />}
        <input
          ref={input}
          value={value}
          role="combobox"
          aria-controls="results"
          aria-expanded={visible}
          aria-label={asking ? "向 AI 提问" : "找学生、任务、课次，或说你想办什么"}
          autoComplete="off"
          aria-activedescendant={
            visible && items[index] ? "hit" + index : undefined
          }
          placeholder={
            asking ? "输入问题，回车提问" :
            has(r, "head", "senior", "supervisor")
              ? "搜学生、任务、课次，或问 AI"
              : "搜工作、事项编号，或问 AI"
          }
          onFocus={() => B(true)}
          onClick={() => B(true)}
          onChange={(e) => {
            V(e.target.value);
            I(undefined);
            B(true);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Escape") {
              if (asking) return focus(false);
              hide();
              e.currentTarget.blur();
            }
            if (e.key === "Enter" && visible && items[index]) {
              e.preventDefault();
              select(items[index]);
            }
            if (["ArrowUp", "ArrowDown"].includes(e.key) && items.length) {
              e.preventDefault();
              B(true);
              I(
                e.key === "ArrowUp" ? (index <= 0 ? items.length - 1 : index - 1)
                  : (index + 1) % items.length,
              );
            }
          }}
        />
        {value && (
          <button
            aria-label="清空"
            onClick={() => {
              V("");
              focus(asking);
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {visible && (
        <div className="results" role="listbox" id="results">
          {examples && <small>试着这样问</small>}
          {items.map((i, k) => (
            <Fragment key={k}>
              {!asking && k === 1 && (
                <small>
                  {!query
                    ? has(r, "head", "senior", "supervisor")
                      ? "试试「催小李的推荐信」或「小李还有多少课时」"
                      : "常用操作与最近事项"
                    : i.type === "选学生" ? "找到多名学生，请一次选择一人办理。"
                    : hits.length > 1 && /催|提醒/.test(value)
                      ? "要提醒哪一项？"
                      : hits.length + " 个相关结果"}
                </small>
              )}
              <button
                id={"hit" + k}
                role="option"
                aria-selected={index === k}
                className={i.kind === "问 AI" ? "ask-option" : ""}
                onClick={() => select(i)}
              >
                <span>{i.kind === "问 AI" ? <Sparkles size={16} /> : i.type}</span>
                <span className="grow">
                  <strong>{i.title}</strong>
                  {i.note && <small>{i.note}</small>}
                </span>
                {k === index ? <CornerDownLeft size={16} /> : <ArrowUpRight size={16} />}
              </button>
            </Fragment>
          ))}
          {!asking && !hits.length && (
            <>
              <p>没有找到可办理的事项。试试姓名、任务或课次编号。</p>
              <button
                onClick={() => {
                  V("");
                  focus(false);
                }}
              >
                查看常用操作
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
