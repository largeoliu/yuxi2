import { useState } from "react";
import {
  Check,
  ArrowRight,
  History,
  CalendarDays,
  MessagesSquare,
  ClipboardCheck,
  ArrowLeftRight,
  RotateCcw,
  CircleHelp,
  Send,
} from "lucide-react";
import { Intake, Meeting, Order } from "./Business";
import { Assign, Config, ImportPeople, Library } from "./Administration";
import { answerInvite, canInvite, followLimits, invite } from "./workflow";
import { Booking, Ledger } from "./Courses";
import { DayAgenda } from "./Calendar";
import { AIChat } from "./AIChat";
import { TaskList } from "./Dashboard";
import { Question, FileCard, SchoolCard } from "./Records";
import { Follow, Transfer, NewTask, TaskDetail } from "./Tasks";
import {
  DateField,
  Dialog,
  jobTitle,
  Primary,
  Row,
  TextField,
  useDesk,
  Avatar,
  type KindView,
} from "./ui";
import {
  actorName,
  addDays,
  canSee,
  dateText,
  has,
  inbox,
  lookup,
  notify,
  roleKeys,
  record,
  signedBy,
  done,
  roles,
  taskBy,
  type Actor,
  type Message,
  type Role,
  type Store,
} from "./model";
export const visibleMessages = (d: Store, r: Role, sid: string) =>
  d.messages.filter(
    (m) =>
      (r !== "student" || m.sid === sid) &&
      (has(r, m.from) || has(r, m.to)) &&
      (!m.job || canSee(taskBy(d, m.job), r, sid, d)),
  );
export const unread = (m: Message, r: Role) => !m.seen && has(r, m.to);
function Messages({ contact = false }: { contact?: boolean }) {
  const { d, r, me, sid, save, view, open } = useDesk();
  const id = contact ? view.id : sid;
  const [text, T] = useState("");
  const pending = d.jobs.filter((t) => t.sid === id && !done(t) && t.kind === "联系" && canSee(t, r, sid, d));
  const candidates = r === "student" ? pending :
    d.jobs.filter((t) => t.sid === id && canSee(t, r, sid, d) && has(r, t.actor) && canInvite(t, t.actor));
  const [job, J] = useState(view.arg || (candidates.length === 1 ? candidates[0].id : candidates.length ? "choose" : ""));
  const [reason, explain] = useState("");
  const [date, D] = useState(addDays(d.day, d.interval || 1));
  const source = candidates.find((t) => t.id === job);
  const late = source && r !== "student" ? followLimits(d, source, date).filter((v) => v.late) : [];
  const to: Actor = r === "student"
    ? source?.checker || (lookup(d, id).head ? "head" : "senior") : "student";
  const chat = visibleMessages(d, r, sid).filter(
    (m) => !contact || (m.sid === id && (m.from === to || m.to === to)),
  );
  return (
    <>
      {contact && <strong>与{actorName(d, to, id)}的对话</strong>}
      {r === "student" && !contact && (
        <button className="soft" onClick={() => open("联系", id)}>
          <MessagesSquare size={17} />
          联系老师
        </button>
      )}
      <div className="chat-list">
        {chat
          .slice()
          .reverse()
          .map((m, i) => {
            const mine = has(r, m.from);
            const ts =
              dateText(m.day) +
              " · " +
              (mine
                ? "我发给" + actorName(d, m.to, m.sid)
                : actorName(d, m.operator || m.from, m.sid)) +
              (r !== "student" ? " · " + lookup(d, m.sid).name : "");
            return !contact ? (
              <Row
                key={i}
                title={m.body}
                sub={ts}
                icon={m.job ? ClipboardCheck : MessagesSquare}
                click={() => open(m.job ? "任务" : "联系", m.job || m.sid)}
              />
            ) : (
              <div className="entry" key={i}>
                <small>{ts}</small>
                {m.body}
              </div>
            );
          })}
        {!chat.length && <p>暂无消息。新的提醒会出现在这里。</p>}
      </div>
      {contact && (
        <>
          {!!candidates.length && (
            <label>关联事项
              <select value={job} onChange={(e) => J(e.target.value)}>
                {candidates.length > 1 && <option value="choose" disabled>请选择关联事项或普通消息</option>}
                <option value="">普通消息 · 不生成待办</option>
                {candidates.map((t) => <option key={t.id} value={t.id}>{t.id} · {t.title}</option>)}
              </select>
            </label>
          )}
          {source && (r === "student" ? <p>{source.note}</p> :
            <DateField label="下次跟进日期" value={date} set={D} min={d.day} />)}
          {late.length > 0 && <>
            {late.map((v) => <small className="urgent" key={v.label}>{v.label} {v.day} · 晚 {v.late} 天</small>)}
            <TextField label="仍要延后跟进的原因（必填）" value={reason} set={explain} />
          </>}
          <TextField
            label="发送站内消息"
            value={text}
            set={T}
            hint="输入消息"
          />
          <Primary
            disabled={job === "choose" || !text.trim() || (!!source && r !== "student" && date < d.day) ||
              (!!late.length && !reason.trim())}
            click={() =>
              save(source ? "已发送并记录在关联事项中" : "消息已发送", (s) => {
                if (source) {
                  const j = taskBy(s, source.id);
                  if (late.length) record(s, j.actor, "例外跟进 " + date + " · " + reason, j);
                  const linked = r === "student" ? answerInvite(s, j, text) : invite(s, j, j.actor, text, date);
                  return { role: to, sid: id, job: linked?.id };
                }
                notify(s, me, to, id, text);
                return { role: to, sid: id };
              })
            }
          >
            <Send size={16} />
            发送
          </Primary>
          <small>{job === "choose" ? "请先选择事项，避免漏记联系进展。" :
            source ? r === "student" ? "只确认本次邀约，办理结果由老师登记。" : "只发送本条消息，内部任务和记录对学生保密。" :
            "普通消息仅发到站内信。"}</small>
        </>
      )}
    </>
  );
}
function Personae() {
  const { d, r, sid, next, changeRole, open } = useDesk();
  const [who, S] = useState(sid);
  return (
    <>
      <div className="demo-guide">
        <small>数字表示待办数量</small>
        <button onClick={() => open("帮助")}>
          <CircleHelp size={16} />
          体验指引
        </button>
      </div>
      {next && (
        <button
          className="next-role"
          onClick={() => changeRole(next.role, next.sid, next.job)}
        >
          继续刚才的流程 · {actorName(d, next.role, next.sid)}
          <ArrowRight size={16} />
        </button>
      )}
      <div className="chips">
        {d.people
          .filter((p) => p.active)
          .map((p) => (
            <button
              className={p.id === who ? "picked" : ""}
              key={p.id}
              onClick={() => S(p.id)}
            >
              {p.name} · {p.id}
            </button>
          ))}
      </div>
      <small>选择要体验的学生，再点学生身份。岗位按各自授权查看工作。</small>
      <div className="persona-grid">
        {roleKeys.map((role) => {
          const n = inbox(d, role, who).length,
            active = r === role && (role !== "student" || sid === who);
          return (
            <button
              key={role}
              className={active ? "selected" : ""}
              onClick={() => changeRole(role, who)}
            >
              <strong>
                {role === "student" ? lookup(d, who).name + " · " : ""}
                {roles[role][0]}
                {active ? (
                  <Check size={16} />
                ) : (
                  <span className="count">{n}</span>
                )}
              </strong>
              <small>
                {role !== "student" && roles[role][1] + " · "}
                {roles[role][2]}
              </small>
            </button>
          );
        })}
      </div>
      <div className="under">
        <button onClick={() => open("模拟时间")}>
          演示日期 {dateText(d.day)}
        </button>
        <button onClick={() => open("重置演示")}>重置演示</button>
      </div>
    </>
  );
}
function TimeTravel() {
  const { d, save } = useDesk();
  const [value, V] = useState(addDays(d.day, 1));
  return (
    <>
      <p>
        今天是 {d.day}
        。向后推进演示日期，可体验承诺到期、逾期和再次跟进。不会发送外部通知。
      </p>
      <DateField
        label="新的演示日期"
        min={addDays(d.day, 1)}
        value={value}
        set={V}
      />
      <div className="chips">
        {[1, 3, 7].map((n) => (
          <button key={n} onClick={() => V(addDays(d.day, n))}>
            {n} 天后
          </button>
        ))}
      </div>
      <Primary
        disabled={value <= d.day}
        click={() =>
          save("演示时间已推进到 " + dateText(value), (s) => {
            s.day = value;
          })
        }
      >
        推进到 {dateText(value)}
      </Primary>
    </>
  );
}
function Guide() {
  const { d, view, r, changeRole } = useDesk();
  const t = view.id ? taskBy(d, view.id) : null;
  if (t)
    return (
      <>
        <strong>{jobTitle(t)}</strong>
        <p>
          {(
            {
              成绩: "上传包含姓名和分数的成绩单，再确认日期和各项成绩。演示时点「使用示例成绩单」即可，无需真实文件。",
              推荐信:
                "问问教授能否提供签名原件。暂时拿不到，可以约一个预计日期，或直接向老师求助。",
              计划书:
                "看老师的意见，修改后交新版本。旧版会保留，确认最终稿后仍有教务核对。",
              报考意向: "先告诉老师你的想法，之后还要核对资格和正式申请。",
              预约: "确认时间后只占用课时。如时间不合适，可以直接申请改期。",
            } as Record<string, string>
          )[t.kind] || "按照要求提交完成情况，等待老师核对。"}
        </p>
      </>
    );
  return (
    <>
      <p>
        选择一个场景开始。每次办理后，点「切到…」就能以接手人的身份继续。可在演示身份里重置进度。
      </p>
      {(
        [
          [
            "班主任跟进推荐信",
            "提醒 → 约定日期 → 交证明 → 核对",
            "head",
            "推荐信",
          ],
          [
            "两校共用一份成绩单",
            "上传一次 → 班主任核验 → 看两校",
            "student",
            "成绩",
          ],
          [
            "计划书改到最终版",
            "交新版本 → 老师反馈 → 学生确认 → 教务核对",
            "student",
            "计划书",
          ],
          [
            "一对一课时核对",
            "确认时间 → 模拟下课 → 核对课时",
            "student",
            "预约",
          ],
          ["学校提前截止", "确认影响 → 班主任复核", "supervisor", "截止变更"],
          ["签约后交接", "补齐合同 → 统管接收 → 班主任跟进", "consult", "交接"],
        ] as const
      ).map(([title, sub, role, kind]) => {
        const task = d.jobs.find(
          (j) =>
            j.kind === kind &&
            j.sid === (kind === "交接" ? "S-0004" : "S-0001") &&
            (kind !== "预约" || j.id === "C-0236"),
        );
        return task ? (
          <Row
            key={title}
            title={title}
            sub={sub}
            tag={task.stage}
            click={() =>
              changeRole(
                canSee(task, role, task.sid, d) &&
                  (task.stage === "已完成" ||
                    (kind === "推荐信" &&
                      task.actor === "student" &&
                      !task.reminder))
                  ? role
                  : task.actor,
                task.sid,
                task.id,
              )
            }
          />
        ) : null;
      })}
      <small>
        当前身份 · {roles[r][0]}。仅使用虚构示例，请勿上传真实证件。
      </small>
    </>
  );
}
function HistoryLog() {
  const { d, r, sid, jobs, open } = useDesk();
  const list = d.log.filter((e) => {
    if (!e.job) return has(r, "admin", "supervisor") || has(r, e.by);
    const found = jobs.some((j) => j.id === e.job);
    return (
      found &&
      (r === "student"
        ? e.student
        : !e.private || has(r, "admin", "supervisor", "senior"))
    );
  });
  return (
    <>
      {!list.length && <p>还没有处理记录。</p>}
      {list.map((e, i) => {
        const title = e.text,
          sub =
            dateText(e.day) +
            " · " +
            signedBy(d, e, e.sid || sid) +
            (e.operator === "dual" && e.owner && r !== "student" ? " · 原经办 " + actorName(d, e.owner, e.sid || sid) : "") +
            (e.sid && r !== "student" ? " · " + lookup(d, e.sid).name : "");
        return e.job ? (
          <Row
            key={i}
            title={title}
            sub={sub}
            click={() => open("任务", e.job)}
          />
        ) : (
          <p key={i}>
            {title}
            <small>{sub}</small>
          </p>
        );
      })}
    </>
  );
}
export function Dialogs({ depth }: { depth: number }) {
  const { d, r, people, jobs, view, back, reset, open, name } = useDesk();
  const { id, kind, arg } = view;
  const [followUps, setFollowUps] = useState<string[]>([]);
  const job = jobs.find((t) => t.id === id);
  const p = lookup(d, id);
  const names: Partial<Record<KindView, string>> = {
    "问 AI": "问 AI",
    日程: id ? id + " · 当日安排" : "日期待定",
    角色: "切换演示身份",
    任务: job ? jobTitle(job, r) : "事项详情",
    提醒: "发送提醒",
    登记: "登记电话回复",
    联系: "站内消息",
    消息: "我的消息",
    学生: "学生档案",
    院校: p ? p.name + " · " + p.id + " · " + arg + " " + (p.schools.find((a) => a.name === arg)?.batch.split(" · ").at(-1) || "") : "申请详情",
    预约: "安排一对一",
    课时: "课时明细",
    会议: "会议督办",
    配置: "产品与提醒规则",
    导入: "导入学生档案",
    找人: "分配负责人",
    进度: "安排下次跟进",
    申请: "向小助手提问",
    名单: "跟进名单",
    变更: "选择学生查看订单",
    资源: "机构资料与师资",
    记录: "处理记录",
    班课: "开设班课",
    模拟时间: "调整演示日期",
    帮助: job ? "怎么做？" : "体验指引",
    交接: "咨询交接",
    转派: "调整任务",
    订单: "权益与订单",
    审核: "等待核对",
  };
  function render() {
    switch (kind) {
      case "问 AI":
        return <AIChat questions={[arg, ...followUps]} ask={(q) => setFollowUps((a) => [...a, q])} />;
      case "日程":
        return <DayAgenda day={id} category={arg} />;
      case "角色":
        return <Personae />;
      case "模拟时间":
        return <TimeTravel />;
      case "帮助":
        return <Guide />;
      case "个人中心":
        return (
          <>
            <div className="who">
              <Avatar teacher={r !== "student"} />
              <div>
                <strong>
                  {name} · {roles[r][0]}
                </strong>
                <small>本地交互原型 · 仅使用示例资料</small>
              </div>
            </div>
            <Row
              title="切换演示身份"
              icon={ArrowLeftRight}
              click={() => open("角色")}
            />
            <Row
              title="体验指引"
              icon={CircleHelp}
              click={() => open("帮助")}
            />
            <Row title="处理记录" icon={History} click={() => open("记录")} />
            <Row
              title="调整演示日期"
              icon={CalendarDays}
              click={() => open("模拟时间")}
            />
            <Row
              title="重置演示"
              icon={RotateCcw}
              click={() => open("重置演示")}
            />
          </>
        );
      case "重置演示":
        return (
          <>
            <p>
              清除本版原型在当前浏览器的进度、附件和消息，恢复示例数据。重置后无法撤销。
            </p>
            <Primary click={reset}>确认重置</Primary>
          </>
        );
      case "记录":
        return <HistoryLog />;
      case "全部任务":
      case "名单":
      case "审核":
        return <TaskList filter={kind === "审核" ? "待核对" : arg} />;
      case "消息":
      case "联系":
        return <Messages contact={kind === "联系"} />;
      case "布置任务":
        return <NewTask />;
      case "进度":
      case "提醒":
      case "登记":
        return job && <Follow t={job} />;
      case "转派":
        return job && <Transfer t={job} />;
      case "学生":
        return p && <FileCard p={p} />;
      case "院校":
        return (
          p && <SchoolCard p={p} a={p.schools.find((a) => a.name === arg)!} />
        );
      case "任务":
        return job ? <TaskDetail t={job} /> : <p>当前身份无法查看此事项。</p>;
      case "预约":
      case "班课":
        return <Booking />;
      case "交接":
        return <Intake />;
      case "课时":
        return <Ledger p={p} />;
      case "变更":
        return people
          .filter((p) => p.active)
          .map((a) => (
            <Row
              key={a.id}
              title={a.name}
              sub={a.service}
              click={() => open("订单", a.id)}
            />
          ));
      case "订单":
        return <Order p={p} />;
      case "会议":
        return <Meeting />;
      case "找人":
        return <Assign />;
      case "导入":
        return <ImportPeople />;
      case "配置":
        return <Config />;
      case "资源":
        return <Library />;
      case "申请":
        return <Question />;
      default:
        return null;
    }
  }
  return (
    <Dialog
      key={kind + id + depth}
      title={names[kind] || kind}
      onBack={depth > 1 ? back : undefined}
      wide={[
        "问 AI",
        "角色",
        "学生",
        "全部任务",
        "名单",
        "审核",
        "帮助",
        "任务",
        "课时",
        "会议",
        "我的消息",
      ].includes(kind)}
    >
      {render()}
    </Dialog>
  );
}
