import { useState, useEffect, useRef, type ReactNode } from "react";
import { get, set } from "idb-keyval";
import {
  ArrowRight,
  ArrowLeftRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Clock3,
  FilePenLine,
  Flag,
  GraduationCap,
  Landmark,
  LayoutGrid,
  MessageCircle,
  MessagesSquare,
  Send,
  UploadCloud,
  Users,
  X,
  CheckCircle2,
  CalendarCheck,
  FolderOpen,
  Search,
  Plus,
  History,
  BriefcaseBusiness,
  Mail,
} from "lucide-react";

const schools = ["东京大学", "早稻田大学", "京都大学"];
const courses = [
  "12月16日 19:00–20:00 · 王老师 · 研究计划书",
  "12月19日 14:00–15:00 · 王老师 · 研究计划书",
  "12月20日 14:00–15:00 · 佐藤老师 · 面试练习",
];
type Task = {
  title: string;
  sub: string;
  due: string;
  kind: number;
  status?: string;
  answer?: string;
  note?: string;
  file?: File;
  versions?: File[];
  sample?: boolean;
};
type Data = {
  tasks: Task[];
  chat: string[];
  history: string[];
  read: number[];
  staffDone: number[];
};
const initial: Data = {
  tasks: [
    {
      title: "上传托福成绩单",
      sub: "东京大学、早稻田大学共用，上传一次就好。",
      kind: 0,
      due: "12-15",
    },
    { title: "回复推荐信进展", sub: "东京大学", kind: 1, due: "12-16" },
    {
      title: "确认一对一上课时间",
      sub: "研究计划书指导 · 王老师",
      kind: 2,
      due: "12-18",
    },
    { title: "确认是否报考京都大学", sub: "陈老师推荐", kind: 3, due: "12-20" },
    {
      title: "修改研究计划书",
      sub: "东京大学、早稻田大学共用",
      kind: 4,
      due: "12-22",
    },
  ],
  chat: ["师有问题随时问我，成绩单截图也可以，记得保留姓名和分数。"],
  history: [],
  read: [0, 0],
  staffDone: [],
};
const staffSeed: Task[] = [
  {
    title: "跟进小李的托福成绩单",
    sub: "小李 · 东京大学、早稻田大学",
    due: "12-15",
    kind: 5,
  },
  {
    title: "提醒小李回复推荐信进展",
    sub: "小李 · 东京大学",
    due: "12-16",
    kind: 5,
  },
  {
    title: "提醒小李确认上课时间",
    sub: "小李 · 研究计划书指导",
    due: "12-18",
    kind: 5,
  },
];
const icons = [
  UploadCloud,
  MessagesSquare,
  CalendarDays,
  GraduationCap,
  FilePenLine,
  Mail,
  ClipboardCheck,
];
const actions = [
  "上传成绩单",
  "回复老师",
  "确认时间",
  "查看推荐",
  "查看修改意见",
  "发送提醒",
  "回复任务",
];
const tips = [
  "登录 ETS 官网，打开 My TOEFL Home 下载成绩单，或截图保存含姓名和分数的页面。提交后由陈老师核验。",
  "先联系写推荐信的教授，确认能否提供签名原件。暂时拿不到也可以先回复进展。",
  "时间已经协调好，你只需要确认。如有冲突，点击申请改期，不需要自己联系授课老师。",
  "这里仅表达报考意向，不会直接报考或扣费。还没想好可以先和老师聊聊。",
  "按老师的意见修改后上传新文件，两所学校共用一份。旧版本会保留。",
];
const fmt = (s: string) => s.split("-").map(Number).join("月") + "日";
const done = "已完成",
  wait = "等待老师确认",
  final = "待确认最终稿";
const active = (t: Task) => !t.status || t.status === final;
function Avatar({ teacher = false }: { teacher?: boolean }) {
  return <span className={"avatar " + (teacher ? "teacher" : "")} />;
}
function Seal({ i }: { i: number }) {
  return (
    <span className={"seal seal" + i}>
      {i === 0 ? (
        <svg viewBox="0 0 40 40">
          <path
            fill="#efb828"
            d="M18 33Q20 19 6 13Q10 4 21 5L20 11L24 5Q32 6 35 13Q23 19 21 33Z"
          />
          <path
            fill="#246bbb"
            d="M21 34Q19 25 5 24Q4 16 12 10L15 15L14 8Q21 4 27 12Q18 21 23 33Z"
          />
        </svg>
      ) : i === 1 ? (
        <>
          <span>早</span>
        </>
      ) : (
        <Landmark size={23} />
      )}
    </span>
  );
}
function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="heading">
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Attachment({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <a download={file.name} href={url}>
      下载 · {file.name}
    </a>
  );
}
function App() {
  const [data, D] = useState(initial),
    [ready, R] = useState(false),
    [staff, S] = useState(false),
    [page, P] = useState(0),
    [modal, M] = useState(""),
    [index, I] = useState(0),
    [text, T] = useState(""),
    [query, Q] = useState(""),
    [choice, C] = useState(""),
    [date, A] = useState(""),
    [file, F] = useState<File>(),
    [sample, B] = useState(false),
    [scores, V] = useState(["", "", "", ""]),
    [notice, N] = useState(""),
    [filter, H] = useState(0);
  useEffect(() => {
    get<Data>("yuxi-work-v1")
      .then((v) => {
        if (v) D(v);
      })
      .catch(() => N("浏览器存储不可用，本次进度仅在页面内保留"))
      .finally(() => R(true));
  }, []);
  useEffect(() => {
    if (ready)
      set("yuxi-work-v1", data).catch(() =>
        N("本地保存失败，请检查浏览器存储空间"),
      );
  }, [data, ready]);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => N(""), 3000);
      return () => clearTimeout(id);
    }
  }, [notice]);
  const { tasks, chat, history } = data,
    me = staff ? "师" : "生",
    unread = chat.slice(data.read[+staff]).filter((x) => x[0] !== me).length;
  const todo = tasks
      .filter(active)
      .sort(
        (a, b) =>
          Number(a.due.startsWith("01")) - Number(b.due.startsWith("01")) ||
          a.due.localeCompare(b.due),
      ),
    reviews = tasks.filter((t) => t.status === wait),
    reminders = staffSeed.filter(
      (_, i) => !data.staffDone.includes(i) && active(tasks[i]),
    ),
    queue = staff ? [...reviews, ...reminders] : todo,
    first = queue[0];
  const task = index < 0 ? staffSeed[-index - 1] : tasks[index],
    review = staff && task.status === wait;
  const schoolTasks = (i: number) =>
    i === 2 ? [tasks[3]] : tasks.filter((t) => t.sub.includes(schools[i]));
  const phase = (i: number) =>
    i === 2
      ? tasks[3].answer || "待确认报考"
      : schoolTasks(i).every((t) => t.status === done)
        ? "材料已齐全"
        : i
          ? "材料准备中"
          : "申请进行中";
  const close = () => M("");
  function open(name: string, i = 0) {
    I(i);
    M(name);
    C("");
    T("");
    A("");
    B(false);
    F(undefined);
    V(["", "", "", ""]);
    H(0);
    if (name === "消息")
      D({
        ...data,
        read: staff ? [data.read[0], chat.length] : [chat.length, data.read[1]],
      });
  }
  function nav(p: number) {
    close();
    P(p);
    Q("");
    window.scrollTo(0, 0);
  }
  function show(t: Task) {
    open(
      "任务",
      tasks.includes(t) ? tasks.indexOf(t) : -1 - staffSeed.indexOf(t),
    );
  }
  function finish(patch: Partial<Data>, msg: string, log = msg) {
    D({ ...data, ...patch, history: [log, ...history] });
    close();
    N(msg);
  }
  function update(
    changes: Partial<Task>,
    msg: string,
    extra: Partial<Data> = {},
  ) {
    finish(
      {
        tasks: tasks.map((t, i) => (i === index ? { ...t, ...changes } : t)),
        ...extra,
      },
      msg,
      `${staff ? "陈老师" : "小李"} · ${task.title} · ${changes.answer || changes.note || msg} · ${changes.status || "待处理"}`,
    );
  }
  function submit(answer: string, status = wait) {
    update(
      {
        answer,
        status,
        note: "",
        file,
        sample,
        versions: file ? [...(task.versions || []), file] : task.versions,
      },
      status === wait
        ? "已提交，等待陈老师确认"
        : status === done
          ? "已确认，记录已保存"
          : "已更新进展",
    );
  }
  const tabs = staff
      ? ["工作台", "我的学生", "材料审核", "更多业务"]
      : ["我的任务", "我的院校", "我的课程", "我的材料"],
    navicons = staff
      ? [LayoutGrid, Users, ClipboardCheck, BriefcaseBusiness]
      : [LayoutGrid, GraduationCap, BookOpen, FolderOpen];
  function row(t: Task, i: number) {
    const Icon = icons[t.kind];
    return (
      <button key={i} className="row" onClick={() => show(t)}>
        <span className={"tile t" + t.kind}>
          <Icon size={22} />
        </span>
        <span className="grow">
          <strong>
            {staff && t.status === wait ? "核对：" : ""}
            {t.title}
          </strong>
          <small>{t.note || (staff ? t.answer : "") || t.sub}</small>
        </span>
        <span className="deadline">
          {!active(t) ? t.status : fmt(t.due) + "前"}
        </span>
        <ChevronRight />
      </button>
    );
  }
  function person() {
    return (
      <section className="panel person">
        <div className="heading">
          <h2>{staff ? "负责学生" : "我的班主任"}</h2>
        </div>
        <div className="who">
          <Avatar teacher={!staff} />
          <div>
            <strong>{staff ? "小李" : "陈老师"}</strong>
            <small>{staff ? "日本大学院 · 申请中" : "有问题随时联系我"}</small>
          </div>
        </div>
        <button className="soft" onClick={() => open("消息")}>
          <MessageCircle size={18} />
          {staff ? "联系小李" : "联系老师"}
        </button>
      </section>
    );
  }
  function schoolRows() {
    return schools.map((name, i) => (
      <button className="row school" key={i} onClick={() => open("院校", i)}>
        <Seal i={i} />
        <span className="grow">
          <strong>{name}</strong>
          <small>
            <i className={"dot d" + i} />
            {phase(i)}
          </small>
        </span>
        <ChevronRight />
      </button>
    ));
  }
  function heading(label: string, action?: string, fn?: () => void) {
    return (
      <div className="heading">
        <h2>{label}</h2>
        {action && (
          <button className="more" onClick={fn}>
            {action}
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    );
  }
  function home() {
    const checking = first?.status === wait;
    return (
      <>
        <div className="welcome">
          <div>
            <h1>
              你好，{staff ? "陈老师" : "小李"}{" "}
              <img
                src="/wave.png"
                alt=""
                className="inline-block w-[1.1em] align-text-bottom"
              />
            </h1>
            <p>
              {queue.length ? (
                <>
                  今天有 <b>{queue.length}</b> 件事等你处理，先从这一件开始吧
                </>
              ) : (
                "今天的待办都处理完了，辛苦啦！"
              )}
            </p>
          </div>
          <span className="date">
            <CalendarDays size={18} />
            2026年12月13日 <span>星期日</span>
          </span>
        </div>
        <div className="columns">
          <div className="stack">
            <section className="hero">
              <div className="art" />
              <div className="copy">
                {first ? (
                  <>
                    <div className="meta">
                      <span>
                        <Flag size={14} fill="currentColor" />
                        优先处理
                      </span>
                      <em />
                      <Clock3 size={16} />
                      {fmt(first.due)}前
                    </div>
                    <h2>
                      {checking ? "核对：" : ""}
                      {first.title}
                    </h2>
                    <p>
                      {first.note ||
                        (checking ? "小李已提交，请核对后确认。" : first.sub)}
                    </p>
                    <div className="actions">
                      <button className="primary" onClick={() => show(first)}>
                        {checking
                          ? "立即核对"
                          : first.status === final
                            ? "确认最终稿"
                            : actions[first.kind]}
                        <ArrowRight size={19} />
                      </button>
                      {!staff && (
                        <button
                          className="help"
                          onClick={() => open("怎么做", tasks.indexOf(first))}
                        >
                          <CircleHelp size={17} />
                          怎么做？
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <CheckCircle2 />
                    <h2>待办已清空</h2>
                    <p>可以在这里查看之前的处理记录。</p>
                    <button
                      className="primary"
                      onClick={() => open("处理记录")}
                    >
                      查看记录
                    </button>
                  </>
                )}
              </div>
            </section>
            <section className="panel list">
              <div className="heading">
                <h2>
                  接下来{" "}
                  <span className="count">{Math.max(0, queue.length - 1)}</span>
                </h2>
                <button className="more" onClick={() => open("全部任务")}>
                  全部任务
                  <ChevronRight size={16} />
                </button>
              </div>
              {queue.slice(1).map(row)}
              {queue.length < 2 && <p>暂时没有其他待办</p>}
            </section>
          </div>
          <div className="stack side">
            {staff ? (
              <>
                <section className="panel">
                  {heading("常用操作")}{" "}
                  {["布置任务", "查看消息", "处理记录"].map((s, i) => (
                    <button
                      key={i}
                      className="row"
                      onClick={() => open(i === 1 ? "消息" : s)}
                    >
                      {[<Plus />, <MessagesSquare />, <History />][i]}
                      <span className="grow">{s}</span>
                      <ChevronRight />
                    </button>
                  ))}
                </section>
                {person()}
              </>
            ) : (
              <>
                <section className="panel schools">
                  {heading("我的院校", "查看全部", () => nav(1))}
                  {schoolRows()}
                </section>
                {person()}
              </>
            )}
          </div>
        </div>
      </>
    );
  }
  function other() {
    return (
      <>
        <div className="welcome">
          <h1>{tabs[page]}</h1>
          {staff && page === 1 && (
            <button className="primary" onClick={() => open("布置任务")}>
              <Plus size={18} />
              布置任务
            </button>
          )}
        </div>
        {staff && page === 3 ? (
          <section className="panel">
            {heading("教务完整原型", "返回工作台", () => nav(0))}
            <p>
              咨询交接、排课、课时权益、机构管理等低频业务。以下为独立演示，不同步本工作台数据。
            </p>
            <iframe
              title="完整教务原型"
              sandbox="allow-scripts allow-modals"
              src="/advanced.html"
            />
          </section>
        ) : (
          <div className="columns">
            <div className="stack">
              {page === 1 &&
                (staff ? (
                  <section className="panel">
                    {heading("小李 · 升学任务", "联系学生", () => open("消息"))}
                    <label className="search">
                      <Search size={18} />
                      <input
                        placeholder="搜索任务、院校"
                        value={query}
                        onChange={(e) => Q(e.target.value)}
                      />
                    </label>
                    {tasks
                      .filter((t) => (t.title + t.sub).includes(query))
                      .map(row)}
                    {!tasks.some((t) => (t.title + t.sub).includes(query)) && (
                      <p>未找到匹配任务</p>
                    )}
                  </section>
                ) : (
                  schools.map((s, i) => (
                    <section key={i} className="panel">
                      <div className="heading">
                        <h2>
                          <Seal i={i} />
                          {s}
                        </h2>
                        <button
                          className="more"
                          onClick={() => open("院校", i)}
                        >
                          申请详情
                          <ChevronRight size={16} />
                        </button>
                      </div>
                      <p>
                        {phase(i)} · 申请截止 1月{10 + 7 * i}日
                      </p>
                      {schoolTasks(i).map(row)}
                    </section>
                  ))
                ))}
              {page === 2 &&
                (staff ? (
                  <section className="panel">
                    {heading("等待核对")}
                    {reviews.map(row)}
                    {!reviews.length && (
                      <p>没有待审核的提交。学生提交后会出现在这里。</p>
                    )}
                    {heading("已处理")}
                    {tasks
                      .filter(
                        (t) =>
                          (!active(t) && t.status !== wait) ||
                          t.note ||
                          t.status === final,
                      )
                      .map(row)}
                  </section>
                ) : (
                  <>
                    <section className="panel">
                      {heading("近期课程")}
                      {courses.map((c, i) => (
                        <button
                          key={i}
                          className="row"
                          onClick={() => open("课程详情", i)}
                        >
                          <CalendarCheck />
                          <span className="grow">
                            <strong>{c.split(" · ")[0]}</strong>
                            <small>
                              {c.slice(c.indexOf(" · ") + 3)} · 线上
                            </small>
                          </span>
                          {i === 1 ? tasks[2].answer || "待确认" : "已预约"}
                          <ChevronRight />
                        </button>
                      ))}
                    </section>
                    <section className="panel">
                      {heading("我的课时")}
                      <p>
                        共 30 课时 · 已使用 16 · 预约占用{" "}
                        {tasks[2].answer === "已确认上课" ? 3 : 2} · 可用{" "}
                        {tasks[2].answer === "已确认上课" ? 11 : 12}
                      </p>
                      <p>预约仅占用课时，课后核对再扣减。</p>
                    </section>
                  </>
                ))}
              {page === 3 && (
                <>
                  <section className="panel">
                    {heading("申请材料")}
                    {[tasks[0], tasks[1], tasks[4]].map(row)}
                  </section>
                  <section className="panel">
                    {heading("研究计划书 · 版本记录")}
                    {tasks[4].versions?.map((f, i) => (
                      <p key={i}>
                        第 {i + 4} 版 · <Attachment file={f} />
                      </p>
                    ))}
                    {tasks[4].sample && <p>最新稿 · 示例文件</p>}
                    <p>第 3 版 · 12月9日 · 请补充研究方法和参考文献</p>
                    <p>第 2 版 · 12月2日 · 已反馈</p>
                    <p>第 1 版 · 11月20日 · 已反馈</p>
                  </section>
                </>
              )}
            </div>
            <div className="stack">
              {person()}
              {staff && (
                <section className="panel">
                  {heading("申请院校")}
                  {schoolRows()}
                </section>
              )}
            </div>
          </div>
        )}
      </>
    );
  }
  function upload() {
    const score = task.kind === 0;
    return (
      <>
        <p>
          {score
            ? "请上传能看清姓名和分数的成绩单。"
            : "王老师的意见：补充研究方法，列出参考文献。修改后上传新版，旧版会保留。"}
        </p>
        <label className="drop">
          <UploadCloud />
          {file?.name || (sample ? "已选择示例文件" : "点击拍照或选择文件")}
          <small>{score ? "图片、PDF" : "Word、PDF"} · 不超过 10 MB</small>
          <input
            type="file"
            hidden
            accept={score ? "image/*,.pdf" : ".pdf,.doc,.docx"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                !f.size ||
                f.size > 10485760 ||
                !(
                  score ? /\.(png|heic|webp|jpe?g|pdf)$/i : /\.(docx?|pdf)$/i
                ).test(f.name)
              ) {
                T("请重新选择符合要求的非空文件");
                e.target.value = "";
                return;
              }
              T("");
              F(f);
              B(false);
              V(["", "", "", ""]);
              A("");
            }}
          />
        </label>
        {text && <b>{text}</b>}
        <button
          className="link"
          onClick={() => {
            B(true);
            F(undefined);
            T("");
            V(["23", "22", "21", "22"]);
            A("2026-12-05");
          }}
        >
          没有文件？使用示例{score ? "成绩单" : "计划书"}
        </button>
        {(file || sample) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                score
                  ? `${date} · 阅读/听力/口语/写作：${scores.join("/")} · 总分 ${scores.reduce((a, b) => a + Number(b), 0)}`
                  : "已提交研究计划书新版",
              );
            }}
          >
            {score && (
              <>
                <label>
                  考试日期
                  <input
                    required
                    type="date"
                    max="2026-12-13"
                    value={date}
                    onChange={(e) => A(e.target.value)}
                  />
                </label>
                <p>
                  {sample ? "请核对示例分数" : "请填写各项分数（0–30）"} · 总分{" "}
                  {scores.reduce((a, b) => a + Number(b), 0)}
                </p>
                <div className="scores">
                  {["阅读", "听力", "口语", "写作"].map((v, i) => (
                    <label key={v}>
                      {v}
                      <input
                        required
                        type="number"
                        min={0}
                        max={30}
                        value={scores[i]}
                        onChange={(e) =>
                          V(
                            scores.map((x, j) =>
                              i === j ? e.target.value : x,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
            <p>仅保存在本浏览器，提交后等待老师核对。</p>
            <button className="primary">提交给老师</button>
          </form>
        )}
      </>
    );
  }
  function input(placeholder: string) {
    return (
      <textarea
        rows={3}
        value={text}
        onChange={(e) => T(e.target.value)}
        placeholder={placeholder}
      />
    );
  }
  function details() {
    const k = task.kind;
    return (
      <>
        <p className="info">
          {task.sub} · {fmt(task.due)}前
        </p>
        {task.note && <p>老师留言：{task.note}</p>}
        {task.answer && (
          <p>
            {task.answer} · {task.status || "待处理"}
          </p>
        )}
        {task.file && <Attachment file={task.file} />}
        {task.sample && <p>附件：示例文件</p>}
        {staff ? (
          review ? (
            <>
              {input("需要修改时，请告诉学生具体要改什么")}
              <button
                className="primary"
                onClick={() =>
                  update(
                    { status: k === 4 ? final : done, note: text.trim() },
                    k === 4 ? "已交给学生确认最终稿" : "已核对并完成",
                  )
                }
              >
                {k === 4 ? "通过并请学生确认最终稿" : "核对通过"}
              </button>
              <button
                className="soft"
                disabled={!text.trim()}
                onClick={() =>
                  update(
                    { status: "", note: text.trim(), answer: "" },
                    "已退回并附上修改意见",
                  )
                }
              >
                退回修改（需填写意见）
              </button>
            </>
          ) : active(task) ? (
            <>
              <p>发送给小李的站内消息</p>
              <textarea
                key={index}
                rows={4}
                defaultValue={`小李，请在${fmt(task.due)}前${index < 0 ? tasks[-index - 1].title : task.title}，需要帮忙可以直接回复我。`}
                onChange={(e) => T(e.target.value)}
                id="reminder"
              />
              <button
                className="primary"
                onClick={() => {
                  const msg = (
                    document.getElementById("reminder") as HTMLTextAreaElement
                  ).value.trim();
                  if (!msg) return;
                  finish(
                    {
                      chat: [...chat, "师" + msg],
                      staffDone: [
                        ...data.staffDone,
                        index < 0 ? -index - 1 : index,
                      ],
                    },
                    "提醒已发送",
                    msg,
                  );
                }}
              >
                发送提醒
              </button>
            </>
          ) : (
            <p>当前无需处理</p>
          )
        ) : task.status === final ? (
          <>
            <p>老师已审核通过，请核对文件。确认后将作为最终稿。</p>
            <button
              className="primary"
              onClick={() =>
                update({ status: done, answer: "已确认最终稿" }, "最终稿已确认")
              }
            >
              确认最终稿
            </button>
          </>
        ) : !active(task) ? (
          <>
            {task.status === wait && (
              <button
                className="soft"
                onClick={() =>
                  update({ status: "", answer: "" }, "已撤回，可重新提交")
                }
              >
                撤回并重新提交
              </button>
            )}
            {k === 3 && (
              <button
                className="soft"
                onClick={() =>
                  update({ status: "", answer: "" }, "已重新开放选择")
                }
              >
                修改报考意向
              </button>
            )}
          </>
        ) : k === 0 || k === 4 ? (
          upload()
        ) : k === 1 ? (
          <>
            <p>
              陈老师：推荐信找到教授了吗？原件需要在 1月10日前寄到东京大学。
            </p>
            {["已拿到推荐信", "约定完成日期", "需要老师帮忙"].map((s) => (
              <button
                key={s}
                className={"option " + (choice === s ? "selected" : "")}
                onClick={() => C(s)}
              >
                {s}
                {choice === s && <Check size={18} />}
              </button>
            ))}
            {choice === "约定完成日期" && (
              <input
                type="date"
                min="2026-12-14"
                max="2027-01-09"
                value={date}
                onChange={(e) => A(e.target.value)}
              />
            )}
            {choice === "需要老师帮忙" && input("遇到了什么困难？（选填）")}
            <button
              className="primary"
              disabled={
                !choice ||
                (choice === "约定完成日期" &&
                  !(date >= "2026-12-14" && date <= "2027-01-09"))
              }
              onClick={() =>
                choice === "约定完成日期"
                  ? update(
                      {
                        due: date.slice(5),
                        answer: `预计 ${date} 完成`,
                        note: "",
                      },
                      "已更新日期并告知老师",
                      { chat: [...chat, "生推荐信预计 " + date + " 完成"] },
                    )
                  : submit(choice + (choice === "需要老师帮忙" ? text : ""))
              }
            >
              回复陈老师
            </button>
          </>
        ) : k === 2 ? (
          <>
            <p>{courses[1]} · 线上</p>
            <p>预约只占用课时，不会直接扣课。</p>
            <button
              className="primary"
              onClick={() => submit("已确认上课", done)}
            >
              确认上课时间
            </button>
            <button className="soft" onClick={() => submit("申请改期")}>
              时间不合适，申请改期
            </button>
          </>
        ) : k === 3 ? (
          <>
            <p>京都大学 · 经济学研究科 · 1月24日截止</p>
            <p>
              陈老师：研究方向匹配，可沿用现有研究计划书。这里只记录意向，不会直接报考或扣费。
            </p>
            {["确认报考", "再想想", "暂不报考"].map((s) => (
              <button
                key={s}
                className="option"
                onClick={() => submit(s, done)}
              >
                {s}
                <ChevronRight size={16} />
              </button>
            ))}
          </>
        ) : (
          <>
            {input("向老师说明完成情况")}
            <button
              className="primary"
              disabled={!text.trim()}
              onClick={() => submit(text.trim())}
            >
              提交回复
            </button>
          </>
        )}
        {!staff && (
          <button className="link" onClick={() => open("消息")}>
            有疑问？联系陈老师
          </button>
        )}
      </>
    );
  }
  const title =
    modal === "任务"
      ? task.title
      : modal === "院校"
        ? schools[index]
        : modal === "消息"
          ? staff
            ? "小李"
            : "陈老师 · 班主任"
          : modal;
  return (
    <>
      <header>
        <div className="bar">
          <button className="logo" onClick={() => nav(0)}>
            <svg viewBox="0 0 42 42" width="40">
              <path
                fill="#eb4537"
                d="M2 17 38 3q3-1 2 3L29 38q-1 3-4 1L15 28l17-17L11 25l-9-5q-3-2 0-3"
              />
              <path fill="#b92524" d="m11 25 21-14-17 17-3 8z" />
            </svg>
            屿浠{staff ? "教务" : "留学"}
          </button>
          <nav>
            {tabs.map((s, i) => {
              const Icon = navicons[i];
              return (
                <button
                  key={s}
                  className={page === i ? "on" : ""}
                  onClick={() => nav(i)}
                >
                  <Icon size={19} />
                  {s}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              className="switch"
              onClick={() => {
                S(!staff);
                nav(0);
              }}
            >
              <ArrowLeftRight size={16} />
              {staff ? "学生端" : "教务端"}
            </button>
            <button
              className="bell"
              aria-label="消息"
              onClick={() => open("消息")}
            >
              <Bell size={22} />
              {!!unread && <i />}
            </button>
            <button className="profile" onClick={() => open("个人中心")}>
              <Avatar teacher={staff} />
              <span>{staff ? "陈老师" : "小李"}</span>
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </header>
      <main>{page ? other() : home()}</main>
      {modal && (
        <Dialog key={modal} title={title} close={close}>
          {modal === "任务" && details()}
          {modal === "怎么做" && (
            <>
              <p>{tips[task.kind] || task.sub}</p>
              <button className="primary" onClick={() => show(task)}>
                {actions[task.kind]}
              </button>
            </>
          )}
          {modal === "院校" && (
            <>
              <p>经济学研究科 · {phase(index)}</p>
              <p>
                申请截止：2027年1月{10 + 7 * index}日
                {index === 0 ? "（原件须提前寄达）" : ""}
              </p>
              {schoolTasks(index).map(row)}
            </>
          )}
          {modal === "课程详情" && (
            <>
              <p>{courses[index]} · 线上</p>
              {index === 1 ? (
                row(tasks[2], 2)
              ) : (
                <p>已预约 · 上课链接由老师课前发送</p>
              )}
              <button className="soft" onClick={() => open("消息")}>
                联系老师
              </button>
            </>
          )}
          {modal === "全部任务" && (
            <>
              <div className="filters">
                {["待处理", "待核对", "已完成"].map((x, i) => (
                  <button
                    className={filter === i ? "on" : ""}
                    key={x}
                    onClick={() => H(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {(filter === 0
                ? queue
                : filter === 1
                  ? reviews
                  : tasks.filter((t) => t.status === done)
              ).map(row)}
              {!(
                filter === 0
                  ? queue
                  : filter === 1
                    ? reviews
                    : tasks.filter((t) => t.status === done)
              ).length && <p>暂无相关任务</p>}
            </>
          )}
          {modal === "消息" && (
            <>
              <div
                className="chat"
                ref={(el) => {
                  if (el) el.scrollTop = el.scrollHeight;
                }}
              >
                {chat.map((x, i) => (
                  <p className={x[0] === me ? "mine" : ""} key={i}>
                    {x.slice(1)}
                  </p>
                ))}
              </div>
              {input("输入消息")}
              <button
                className="primary"
                disabled={!text.trim()}
                onClick={() => {
                  D({ ...data, chat: [...chat, me + text.trim()] });
                  T("");
                }}
              >
                <Send size={18} />
                发送
              </button>
              <small>演示消息仅在本浏览器的两端可见。</small>
            </>
          )}
          {modal === "布置任务" && (
            <>
              <p>接收人：小李</p>
              {input("写下学生要做的事")}
              <label>
                完成日期
                <input
                  type="date"
                  min="2026-12-13"
                  max="2026-12-31"
                  value={date}
                  onChange={(e) => A(e.target.value)}
                />
              </label>
              <button
                className="primary"
                disabled={
                  !text.trim() || date < "2026-12-13" || date > "2026-12-31"
                }
                onClick={() =>
                  finish(
                    {
                      tasks: [
                        ...tasks,
                        {
                          title: text.trim(),
                          kind: 6,
                          sub: "陈老师布置",
                          due: date.slice(5),
                        },
                      ],
                    },
                    "已添加到小李的待办",
                    text,
                  )
                }
              >
                布置任务
              </button>
            </>
          )}
          {modal === "个人中心" && (
            <>
              <div className="who">
                <Avatar teacher={staff} />
                {staff ? "陈老师 · 班主任" : "小李 · 日本大学院申请"}
              </div>
              <button className="option" onClick={() => open("处理记录")}>
                处理记录
                <ChevronRight />
              </button>
              <p>
                当前为本地交互原型，院校、日期和任务均为示例。请勿上传敏感资料。
              </p>
              <button className="soft" onClick={() => open("重置演示")}>
                重置演示
              </button>
            </>
          )}
          {modal === "处理记录" &&
            (history.length ? (
              history.map((x, i) => (
                <p className="info" key={i}>
                  {x}
                </p>
              ))
            ) : (
              <p>暂时没有处理记录</p>
            ))}
          {modal === "重置演示" && (
            <>
              <p>将清除本地任务进度、附件和消息，该操作无法撤销。</p>
              <button
                className="primary"
                onClick={() => {
                  D(initial);
                  nav(0);
                  N("已恢复初始数据");
                }}
              >
                确认重置
              </button>
            </>
          )}
        </Dialog>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}
export default App;
