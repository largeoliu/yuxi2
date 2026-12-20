import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  CheckCircle2,
  GraduationCap,
  CalendarCheck,
  MessagesSquare,
  FilePenLine,
  Mail,
  ClipboardCheck,
  Landmark,
  UserRoundPlus,
  Users,
  PackageCheck,
  BookOpen,
  AlertCircle,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";
import {
  type Role,
  type Store,
  type Job,
  type Person,
  type Evidence,
  roles,
  actorName,
  signedBy,
  myAction,
  has,
  lookup,
  canFollow,
  waiting,
  dateText,
  slotText,
  done,
  applies,
} from "./model";
import { useDesk } from "./desk";
export * from "./desk";
export const studentName = (d: Store, t: Job) =>
  t.kind === "班课"
    ? "班课"
    : t.kind === "截止变更"
      ? "院校变更"
      : lookup(d, t.sid).name;
export const icons: Record<Job["kind"], LucideIcon> = {
  成绩: UploadCloud,
  推荐信: Mail,
  计划书: FilePenLine,
  报考意向: GraduationCap,
  任务: ClipboardCheck,
  预约: CalendarCheck,
  交接: UserRoundPlus,
  分配: Users,
  答疑: MessagesSquare,
  联系: MessagesSquare,
  委托: PackageCheck,
  截止变更: AlertCircle,
  班课: BookOpen,
  权益变更: PackageCheck,
  收件: FolderOpen,
  结项: ClipboardCheck,
};
export function jobTitle(t: Job, r?: Role) {
  if (t.kind === "答疑") return t.stage === "待补充" && r === "student" ? "补充答疑信息" : "专业答疑";
  if (t.kind === "推荐信" && t.stage !== "待回复" && t.stage !== "已约定") return "推荐信";
  if (t.stage === "草稿") return "签约草稿";
  if (t.kind === "推荐信" && t.stage === "已约定")
    return r === "student" ? "已约 " + dateText(t.promise!) + "，拿到后上传推荐信" : "推荐信 · 已约定";
  if (r === "student" && t.kind === "计划书") return "研究计划书 · 第 " + t.versions.length + " 版";
  if (r === "student" && t.kind === "成绩") return "托福成绩单";
  if (t.course)
    return t.stage === "待确认时间" ? "确认一对一上课时间" : t.course.subject;
  if (t.kind === "交接" && t.stage !== "待补充") return "签约交接";
  if (
    t.kind === "计划书" &&
    ["待教务核对", "待专业反馈", "待确认最终稿", "已完成"].includes(t.stage)
  )
    return "研究计划书 · 第 " + t.versions.length + " 版";
  if (t.kind === "成绩" && t.stage === "待检查") return "核对托福成绩单";
  return t.title;
}
export function verb(t: Job, r: Role) {
  if (done(t)) return "查看记录";
  if (!has(r, t.actor)) return canFollow(r, t) ? "跟进进度" : "查看详情";
  const actions: Partial<Record<Job["stage"], string>> = {
    待检查: "立即核对",
    待修改: "查看修改意见",
    待确认最终稿: "确认最终稿",
    待教务核对: "核对最终稿",
    待专业反馈: "提交意见",
    待核对课时: "核对课时",
    待上课: "查看安排",
    待补资料: "补传资料",
    已约定: "上传或调整进展",
    草稿: "继续编辑",
    申请改期: "重新安排",
    待补充: t.kind === "答疑" ? "补充信息" : "补齐交接",
    待接收: "接收交接",
    待审批: "查看申请",
    待验收: "验收反馈",
    等待帮助: "协助处理",
    待补课件: "补传课件",
    待分配: "分配负责人",
    待确认时间: "确认时间",
  };
  return (
    actions[t.stage] ||
    {
      成绩: "上传成绩单",
      推荐信: "回复老师",
      计划书: "上传新版本",
      报考意向: "查看推荐",
      答疑: "去回复",
      联系: "回复邀约",
      截止变更: "查看影响",
      委托: "回传反馈",
      任务: r === "student" ? "提交回复" : "开始处理",
      交接: "查看交接",
      收件: "登记收件",
      班课: "查看班课",
      预约: "查看课程",
      分配: "开始分配",
      权益变更: "核对变更",
      结项: "核对服务",
    }[t.kind]
  );
}
export function taskLabel(d: Store, t: Job, r: Role) {
  const title = jobTitle(t, r);
  if (r === "student" || t.kind === "截止变更" || t.kind === "班课")
    return title;
  if (t.kind === "联系" && t.source) {
    const task = d.jobs.find((j) => j.id === t.source);
    if (task) return studentName(d, t) + " · " + task.title + " · 邀约";
  }
  if (t.kind === "推荐信" && waiting(t, r))
    return "跟进" + studentName(d, t) + "的推荐信";
  return studentName(d, t) + " · " + title;
}
export function waitingFor(d: Store, t: Job) {
  const action: Partial<Record<Job["stage"], string>> = {
    待专业反馈: "反馈", 待检查: "核验", 待教务核对: "核对", 待验收: "验收",
    待确认最终稿: "确认", 待回复: "回复", 待确认时间: "确认", 待接收: "接收",
    待审批: "审批", 待提交: "提交", 待补充: "补充", 已约定: "上传", 等待帮助: "协助",
  };
  return "等" + actorName(d, t.actor, t.sid) + (action[t.stage] || "处理");
}
export function description(_d: Store, t: Job, r: Role) {
  if (t.suspended) return t.suspended;
  if (!done(t) && t.stage === "等学生回复") return "已发出邀约，等学生回复后继续办理";
  if (r === "student" && t.stage === "已约定") return "已告知老师，可随时调整进展或求助。";
  if (r === "student" && !has(r, t.actor) && !done(t) && !t.course)
    return t.stage === "等待帮助" ? "已向老师求助，暂时无需操作" : "已提交，暂时无需操作";
  if (t.kind === "计划书" && t.stage === "待专业反馈") return t.answer || t.versions.at(-1)?.text || "请核对本次提交。";
  if (t.kind === "答疑" && t.stage === "待补充" && t.answer) return t.answer;
  if (t.kind === "交接" && t.stage === "待补充" && t.note)
    return (t.events.some((e) => e.text.includes("退回")) ? roles[t.checker][1] + "退回 · " : "") + t.note;
  if (t.kind === "答疑" && t.note)
    return t.note.length > 76 ? t.note.slice(0, 76) + "…" : t.note;
  if (t.course)
    return (
      slotText(t.course.slot) + "（日本时间） · " + t.course.teacher + " · " + t.course.room
    );
  if (waiting(t, r))
    return (
      (t.promise
        ? "已约定 " + dateText(t.promise) + " 完成"
        : "上次联系后还没回复") +
      "，" +
      (t.kind === "推荐信"
        ? "请留意原件寄达日期。"
        : dateText(t.follow!.on) + "再跟进。")
    );
  if (t.kind === "截止变更")
    return "先核对受影响的学生和任务，再决定是否调整。";
  if (t.answer && t.actor !== r && r === "student") return t.answer;
  return t.note || t.answer || t.schools?.join("、") || t.stage;
}
export function Heading({
  title,
  action,
  click,
  count,
}: {
  title: ReactNode;
  action?: string;
  click?: () => void;
  count?: number;
}) {
  return (
    <div className="heading">
      <h2>
        {title}
        {count != null && <span className="count">{count}</span>}
      </h2>
      {action && (
        <button className="more" onClick={click}>
          {action}
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
export function Row({
  title,
  sub,
  icon: Icon,
  click,
  tag,
  tone = 0,
  alert = false,
  active = false,
}: {
  title: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  click: () => void;
  tag?: string;
  tone?: number;
  alert?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={"row" + (active ? " chosen" : "")}
      onClick={click}
    >
      {Icon && (
        <span className={"tile t" + tone}>
          <Icon size={21} />
        </span>
      )}
      <span className="grow">
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {tag && (
        <span className={"deadline" + (alert ? " urgent" : "")}>{tag}</span>
      )}
      <ChevronRight />
    </button>
  );
}
export function TaskRow({ t, click }: { t: Job; click?: () => void }) {
  const { d, r, open } = useDesk();
  const isLate = !done(t) && !!t.due && d.day > t.due;
  const handoff = t.stage !== "等学生回复" && !has(r, t.actor) && !done(t) && !t.suspended && !t.course;
  const owner = r !== "dual" || done(t) ? ""
    : myAction(d, t, r)
      ? "以" + roles[has(r, t.actor) ? t.actor : t.follow?.by || t.checker][0] + "身份办理 · "
      : actorName(d, t.actor, t.sid) + "经办 · " + roles[t.checker][1] + "检查 · ";
  const tracking = t.follow && has(r, "supervisor", "head", "senior", "admin")
    ? "上次联系 " + (t.lastContact ? dateText(t.lastContact) : "待核实") +
      " · " + (t.promise ? "承诺 " + dateText(t.promise) : "未约定") +
      " · 下次跟进 " + dateText(t.follow.on)
    : "";
  const tag = t.suspended
    ? "已暂停"
    : done(t)
      ? t.stage
      : waiting(t, r)
        ? t.follow!.on <= d.day
          ? "需跟进"
          : "等回复"
        : handoff
          ? waitingFor(d, t)
        : isLate
          ? "已逾期"
          : !has(r, t.actor)
            ? t.stage
            : ["待提交", "待修改", "待回复", "待决定"].includes(t.stage) &&
                t.due
              ? dateText(t.due) + "前"
              : t.stage;
  return (
    <Row
      title={taskLabel(d, t, r)}
      sub={owner + (tracking || description(d, t, r)) +
        (t.checkOn && !done(t) && r !== "student" ? " · " + dateText(t.checkOn) + "检查" : "")}
      tag={tag}
      alert={isLate || tag === "需跟进" || t.stage === "等待帮助"}
      icon={icons[t.kind]}
      tone={
        t.course
          ? 2
          : t.kind === "计划书" || t.kind === "截止变更"
            ? 4
            : t.kind === "报考意向"
              ? 3
              : 0
      }
      click={click || (() => open("任务", t.id))}
    />
  );
}
export function Tasks({
  list,
  empty = "这里暂时没有事项",
}: {
  list: Job[];
  empty?: string;
}) {
  return list.length ? (
    <>
      {list.map((t) => (
        <TaskRow t={t} key={t.id} />
      ))}
    </>
  ) : (
    <p className="empty">{empty}</p>
  );
}
export function Avatar({ teacher = false }: { teacher?: boolean }) {
  return <span className={"avatar" + (teacher ? " teacher" : "")} />;
}
export function Seal({ i }: { i: number }) {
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
        <span>早</span>
      ) : (
        <Landmark size={23} />
      )}
    </span>
  );
}
type Leave = (finish: () => void) => void;
const LeaveContext = createContext<{ current?: Leave }>({});
export function useBeforeClose(leave?: Leave) {
  const ref = useContext(LeaveContext);
  useEffect(() => {
    ref.current = leave;
    return () => { ref.current = undefined; };
  }, [ref, leave]);
}
export function Dialog({
  title,
  children,
  onBack,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  wide?: boolean;
}) {
  const { close } = useDesk();
  const ref = useRef<HTMLDialogElement>(null);
  const guard = useRef<Leave | undefined>(undefined);
  function leave(finish: () => void) {
    if (guard.current) guard.current(finish);
    else finish();
  }
  useEffect(() => {
    const box = ref.current!;
    box.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      box.close();
    };
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      aria-labelledby="modal-title"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        leave(onBack || close);
      }}
      onClick={(e) => {
        if (e.target === ref.current) leave(close);
      }}
    >
      <section>
        <div className="heading dialog-head">
          {onBack && (
            <button type="button" onClick={() => leave(onBack)} aria-label="返回">
              <ChevronLeft />
            </button>
          )}
          <h2 id="modal-title">{title}</h2>
          <button type="button" aria-label="关闭" onClick={() => leave(close)}>
            <X />
          </button>
        </div>
        <LeaveContext.Provider value={guard}>{children}</LeaveContext.Provider>
      </section>
    </dialog>
  );
}
export function Pick({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
export function DateField({
  label,
  value,
  set,
  min,
  max,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  min?: string;
  max?: string;
}) {
  return (
    <label>
      {label}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function TextField({
  label,
  value,
  set,
  hint = "",
  single = false,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  hint?: string;
  single?: boolean;
}) {
  const attrs = {
    value,
    placeholder: hint,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(e.target.value),
  };
  return (
    <label>
      {label}
      {single ? <input {...attrs} /> : <textarea rows={3} {...attrs} />}
    </label>
  );
}
export function Primary({
  children,
  click,
  disabled = false,
}: {
  children: ReactNode;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="primary"
      disabled={disabled}
      onClick={click}
    >
      {children}
    </button>
  );
}
export function FileField({
  sample,
  value,
  set,
}: {
  sample: string;
  value?: Evidence;
  set: (f: Evidence) => void;
}) {
  const { d, me } = useDesk();
  return (
    <>
      <label className="drop">
        {value ? <CheckCircle2 /> : <UploadCloud />}
        {value ? value.name + " · 更换文件" : "点击上传文件或照片"}
        <input
          type="file"
          aria-label={(value ? "更换" : "上传") + sample + "文件或照片"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) set({ name: f.name, day: d.day, by: me, file: f });
            e.target.value = "";
          }}
        />
      </label>
      <button
        type="button"
        className="link"
        onClick={() => set({ name: "示例" + sample, by: me, day: d.day })}
      >
        使用示例{sample}
      </button>
    </>
  );
}
export function EvidenceRow({
  item,
  index,
  task,
}: {
  item: Evidence;
  index?: number;
  task?: Job;
}) {
  const [url, set] = useState("");
  useEffect(() => {
    if (item.file) {
      const u = URL.createObjectURL(item.file);
      set(u);
      return () => URL.revokeObjectURL(u);
    }
    set("");
  }, [item.file]);
  return (
    <div className="entry">
      <strong>
        {index && !item.name.includes("第 " + index + " 版")
          ? "第 " + index + " 版 · "
          : ""}
        {item.name}
      </strong>
      <small>
        {dateText(item.day)} · {item.by === "student" ? "学生" : roles[item.by][1]} {item.text}
      </small>
      {!item.file && task?.kind === "计划书" && index ? (
        <details className="history">
          <summary>阅读示例稿 · 第 {index} 版</summary>
          <small>模拟正文 · 学生撰写，老师指导修改</small>
          <h3>通勤时间如何影响大学生的兼职选择？</h3>
          <p>同一座城市的学生，住得离学校越远，每周能用来兼职的时间会越少吗？我想了解通勤成本与劳动供给的关系，尤其关注低收入家庭的学生。</p>
          {index >= 2 && <p>研究对象为东京三所高校的本科生。问卷分别记录单程通勤分钟数、每周有偿工作时长和家庭生活费补贴。</p>}
          {index >= 3 && <p>我会按年级、课时和居住方式分组，对比各组的兼职比例，并检查兼职地点是否靠近通勤路线。</p>}
          {index >= 4 && <p>拟用回归模型控制课程负担与生活费差异，另对搬家前后两次答卷做配对比较。居住地可能受兼职选择影响，结果仅解释为相关关系。参考框架采用时间配置理论。</p>}
          <small>本次核对 · {index === 1 ? "研究问题" : index === 2 ? "调查样本" : index === 3 ? "分组依据，待补方法与文献" : "研究方法、因果表述与参考文献"}</small>
        </details>
      ) : !item.file && item.name !== "文字反馈" && <small>仅供演示，无正文</small>}
      {task?.reviews?.filter((v) => v.version === index || v.revision === index).map((v, i) => (
        <p className="info" key={i}>
          {roles[v.by][1]} · {dateText(v.day)} · 对第 {v.version} 版的意见
          {v.revision && "（附第 " + v.revision + " 版修订稿）"}
          <br />{v.text}
        </p>
      ))}
      {url && (
        <a download={item.name} href={url}>
          查看文件
        </a>
      )}
    </div>
  );
}
export function StudentPick({
  id,
  set,
  list,
}: {
  id: string;
  set: (id: string) => void;
  list?: Person[];
}) {
  const { people } = useDesk();
  return (
    <label>
      选择学生
      <select value={id} onChange={(e) => set(e.target.value)}>
        {(list || people).map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.id}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Timeline({ t }: { t: Job }) {
  const { d, r } = useDesk();
  const events = t.events.filter((e) =>
    r === "student"
      ? e.student
      : !e.private || has(r, "senior", "supervisor", "admin"),
  );
  if (!events.length) return null;
  return (
    <details className="history">
      <summary>处理记录 · {events.length}</summary>
      {events.map((e, i) => (
        <div className="entry" key={i}>
          <small>
            {dateText(e.day)} · {signedBy(d, e, t.sid)}
            {r !== "student" && e.owner && e.operator === "dual" && " · 原经办 " + actorName(d, e.owner, t.sid)}
          </small>
          {e.text}
        </div>
      ))}
    </details>
  );
}
export function PersonRow({ p, click }: { p: Person; click?: () => void }) {
  const { jobs, open, queue } = useDesk();
  const t =
    queue.find((x) => applies(x, p.id) && x.kind !== "截止变更") ||
    jobs.find((x) => applies(x, p.id) && !done(x) && x.kind !== "截止变更");
  return (
    <Row
      title={p.name + " · " + p.target}
      sub={
        p.id + " · " + (t ? jobTitle(t) : p.active ? "暂无待办" : "交接准备中")
      }
      tag={t?.stage}
      icon={Users}
      tone={3}
      click={click || (() => open("学生", p.id))}
    />
  );
}
